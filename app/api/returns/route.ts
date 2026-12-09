import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCustomerOrder } from "@/lib/customer-orders";
import { getOrderReturnInfo } from "@/lib/customer-returns";
import { RETURN_REASONS } from "@/lib/returns";

const bodySchema = z.object({
  orderItemId: z.string().uuid(),
  reason: z.enum(RETURN_REASONS),
  details: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to request a return." },
      { status: 401 },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please choose a reason for the return." },
      { status: 400 },
    );
  }
  const { orderItemId, reason, details } = parsed.data;

  const admin = createAdminClient();
  const { data: item } = await admin
    .from("order_items")
    .select("id, order_id")
    .eq("id", orderItemId)
    .maybeSingle();
  if (!item) {
    return NextResponse.json(
      { error: "Order item not found." },
      { status: 404 },
    );
  }

  // Ownership is checked inside getCustomerOrder.
  const order = await getCustomerOrder(user, item.order_id);
  if (!order) {
    return NextResponse.json(
      { error: "Order item not found." },
      { status: 404 },
    );
  }

  const info = await getOrderReturnInfo(order);
  const state = info.items[orderItemId];
  if (state?.kind === "requested") {
    return NextResponse.json(
      { error: "A return has already been requested for this item." },
      { status: 409 },
    );
  }
  if (state?.kind !== "eligible") {
    return NextResponse.json(
      { error: "This item can't be returned." },
      { status: 400 },
    );
  }

  const { error } = await admin.from("return_requests").insert({
    order_id: order.id,
    order_item_id: orderItemId,
    user_id: user.id,
    reason,
    details: details || null,
  });
  if (error) {
    return NextResponse.json(
      { error: "Could not send your request. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
