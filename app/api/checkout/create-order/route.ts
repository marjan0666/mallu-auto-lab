import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { validEmail, validPhone, validPin, normalizePhone } from "@/lib/checkout-validation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRazorpayClient } from "@/lib/razorpay";
import { orderPurchase } from "@/lib/meta-pixel-data";
import { validateDiscountCode } from "@/lib/discount";
import { getCodBlockedProducts, isCodEnabled } from "@/lib/settings";
import {
  sendOrderConfirmationEmail,
  sendAdminOrderNotificationEmail,
} from "@/lib/resend";
import type { CartLine, Order, OrderItem } from "@/lib/types";

const lineSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  title: z.string(),
  variantName: z.string().nullable(),
  price: z.number().positive(),
  image: z.string().nullable(),
  quantity: z.number().int().positive(),
  stock: z.number().int(),
});

const bodySchema = z.object({
  lines: z.array(lineSchema).min(1),
  manualOrder: z.boolean().optional(),
  contactEmail: z.string().trim(),
  contactPhone: z.string().refine(validPhone).transform(normalizePhone),
  discountCode: z.string().nullable().optional(),
  paymentMethod: z.enum(["razorpay", "cod"]).default("razorpay"),
  shippingAddress: z.object({
    full_name: z.string().trim().min(1),
    phone: z.string().refine(validPhone).transform(normalizePhone),
    line1: z.string().trim().min(1),
    line2: z.string().optional(),
    city: z.string().trim().min(1),
    state: z.string().trim().min(1),
    postal_code: z.string().trim().refine(validPin),
    country: z.literal("India"),
  }),
}).refine((body) => (body.paymentMethod === "cod" && !body.contactEmail) || validEmail(body.contactEmail), { path: ["contactEmail"] });

export async function POST(request: Request) {
  const json = await request.json();
  const parsed = bodySchema.safeParse(json);

  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your delivery address, mobile number, PIN code and email." }, { status: 400 });
  }

  const {
    lines,
    contactEmail,
    contactPhone,
    shippingAddress,
    discountCode,
    paymentMethod,
  } = parsed.data;
  const isCod = paymentMethod === "cod";
  const manualOrder = parsed.data.manualOrder === true;
  if (manualOrder) {
    try { await requireAdmin(); } catch { return NextResponse.json({error:"Not authorized"},{status:403}); }
    if (!isCod) return NextResponse.json({error:"Manual orders require COD."},{status:400});
  }

  const admin = createAdminClient();

  if (isCod && !(await isCodEnabled(admin))) {
    return NextResponse.json(
      {
        error: "Cash on Delivery is currently unavailable. Please pay online.",
      },
      { status: 400 },
    );
  }

  // Re-check live prices/stock server-side rather than trusting the client cart.
  const productIds = [...new Set(lines.map((l) => l.productId))];

  if (isCod) {
    const blocked = await getCodBlockedProducts(admin, productIds);
    if (blocked.length > 0) {
      return NextResponse.json(
        {
          error: `Cash on Delivery isn't available for: ${blocked.join(", ")}. Please pay online.`,
        },
        { status: 400 },
      );
    }
  }
  const { data: products, error: productsError } = await admin
    .from("products")
    .select("id, price, stock, title, is_active")
    .in("id", productIds);

  if (productsError || !products) {
    return NextResponse.json(
      { error: "Could not load products" },
      { status: 500 },
    );
  }

  const variantIds = lines
    .map((l) => l.variantId)
    .filter((id): id is string => !!id);
  const { data: variants } = variantIds.length
    ? await admin
        .from("product_variants")
        .select("id, product_id, price_override, stock, is_available, name")
        .in("id", variantIds)
    : {
        data: [] as {
          id: string;
          product_id: string;
          price_override: number | null;
          stock: number;
          is_available: boolean;
          name: string;
        }[],
      };

  let subtotal = 0;
  const orderItems: {
    product_id: string;
    variant_id: string | null;
    title: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number;
    image_url: string | null;
  }[] = [];

  for (const line of lines as (CartLine & { quantity: number })[]) {
    const product = products.find((p) => p.id === line.productId);
    if (!product || !product.is_active) {
      return NextResponse.json(
        { error: `Product unavailable: ${line.title}` },
        { status: 400 },
      );
    }

    const variant = line.variantId
      ? variants?.find((v) => v.id === line.variantId)
      : null;

    if (line.variantId && (!variant || variant.product_id !== line.productId)) {
      return NextResponse.json({ error: "Product option has changed. Please remove it from your cart and select it again." }, { status: 400 });
    }
    const unitPrice = variant?.price_override ?? product.price;
    const availableStock = variant ? variant.stock : product.stock;

    if (variant && !variant.is_available) {
      return NextResponse.json(
        { error: `Option unavailable: ${line.title}` },
        { status: 400 },
      );
    }

    if (line.quantity > availableStock) {
      return NextResponse.json(
        { error: `Insufficient stock for ${line.title}` },
        { status: 400 },
      );
    }

    subtotal += unitPrice * line.quantity;
    orderItems.push({
      product_id: line.productId,
      variant_id: line.variantId,
      title: product.title,
      variant_name: variant?.name ?? null,
      quantity: line.quantity,
      unit_price: unitPrice,
      image_url: line.image,
    });
  }

  let discountAmount = 0;
  let appliedDiscountCode: string | null = null;

  if (discountCode) {
    const result = await validateDiscountCode(admin, discountCode, subtotal);
    if (!result.valid) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }
    discountAmount = result.amount;
    appliedDiscountCode = result.code ?? null;
  }

  const total = Math.max(subtotal - discountAmount, 0); // extend here if shipping/tax rules are added later

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      user_id: manualOrder ? null : user?.id ?? null,
      ...(manualOrder ? {notes:"Source: WhatsApp / Admin"} : {}),
      status: isCod ? "confirmed" : "pending",
      payment_method: paymentMethod,
      subtotal,
      total,
      currency: "INR",
      contact_email: contactEmail,
      contact_phone: contactPhone,
      shipping_address: shippingAddress,
      discount_code: appliedDiscountCode,
      discount_amount: discountAmount,
    })
    .select("*")
    .single();

  if (orderError || !order) {
    return NextResponse.json(
      { error: "Could not create order" },
      { status: 500 },
    );
  }

  const { data: insertedItems, error: itemsError } = await admin
    .from("order_items")
    .insert(orderItems.map((item) => ({ ...item, order_id: order.id })))
    .select("*");

  if (itemsError || !insertedItems?.length) {
    await admin.from("orders").update({status:"failed"}).eq("id",order.id);
    return NextResponse.json({error:"Could not save order items. No payment was initiated."},{status:500});
  }

  if (isCod) {
    // No online payment step: the order is placed now, so reserve stock and
    // send the confirmation emails immediately. Cash is collected on delivery.
    for (const item of orderItems) {
      if (item.variant_id) {
        await admin.rpc("decrement_variant_stock", {
          p_variant_id: item.variant_id,
          p_quantity: item.quantity,
        });
      } else {
        await admin.rpc("decrement_product_stock", {
          p_product_id: item.product_id,
          p_quantity: item.quantity,
        });
      }
    }

    try {
      await sendOrderConfirmationEmail(
        order as Order,
        (insertedItems ?? []) as OrderItem[],
      );
      await sendAdminOrderNotificationEmail(
        order as Order,
        (insertedItems ?? []) as OrderItem[],
      );
    } catch (err) {
      console.error("Failed to send order emails", err);
    }

    return NextResponse.json({
      orderId: order.id,
      paymentMethod: "cod",
      purchase: orderPurchase(order, insertedItems),
    });
  }

  const razorpay = getRazorpayClient();
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(total * 100),
    currency: "INR",
    receipt: order.id,
  });

  await admin
    .from("orders")
    .update({ razorpay_order_id: razorpayOrder.id })
    .eq("id", order.id);

  return NextResponse.json({
    orderId: order.id,
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  });
}
