import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/customer-orders";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  productId: z.string().uuid(),
  name: z.string().trim().min(1).max(60),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
  // Honeypot: real visitors never see or fill this field.
  website: z.string().optional(),
});

export async function POST(request: Request) {
  let json: unknown;
  let photo: File | null = null;
  let verified = false;
  try {
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      json = { productId: form.get("productId"), name: form.get("name"), rating: Number(form.get("rating")), comment: form.get("comment"), website: form.get("website") };
      verified = form.get("verified") === "true";
      const file = form.get("photo");
      if (file && typeof file !== "string" && file.size) photo = file;
    } else json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please add your name and a star rating." },
      { status: 400 },
    );
  }

  const { productId, name, rating, comment, website } = parsed.data;

  // Bots that fill the hidden field get a fake success and nothing is saved.
  if (website) return NextResponse.json({ ok: true });

  const admin = createAdminClient();

  const { data: product } = await admin
    .from("products")
    .select("id")
    .eq("id", productId)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  if (photo && !verified) return NextResponse.json({ error: "Photo reviews require a verified purchase." }, { status: 400 });
  if (verified) {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Sign in with your order account to verify your purchase." }, { status: 401 });
    const orders = await getCustomerOrders(user);
    const candidates = orders.filter((order) => order.status === "delivered").flatMap((order) => order.order_items.filter((item) => item.product_id === productId).map((item) => item.id));
    if (!candidates.length) return NextResponse.json({ error: "We could not find a delivered purchase of this product in your account." }, { status: 403 });
    const { data: claimed, error: claimError } = await admin.from("review_purchase_claims").select("order_item_id").in("order_item_id", candidates);
    if (claimError) return NextResponse.json({ error: "Verified reviews are temporarily unavailable." }, { status: 503 });
    const itemId = candidates.find((id) => !claimed?.some((row) => row.order_item_id === id));
    if (!itemId) return NextResponse.json({ error: "You have already reviewed your delivered purchase." }, { status: 409 });
    const id = crypto.randomUUID();
    let path: string | null = null;
    if (photo) {
      if (photo.size > 2097152 || !["image/jpeg", "image/png", "image/webp"].includes(photo.type)) return NextResponse.json({ error: "Choose a JPG, PNG or WebP image up to 2 MB." }, { status: 400 });
      const bytes = new Uint8Array(await photo.arrayBuffer());
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      const isPng = [137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b);
      const isWebp = String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
      if (!(photo.type === "image/jpeg" && isJpeg || photo.type === "image/png" && isPng || photo.type === "image/webp" && isWebp)) return NextResponse.json({ error: "The file is not a supported photo." }, { status: 400 });
      path = id + "." + (photo.type === "image/jpeg" ? "jpg" : photo.type === "image/png" ? "png" : "webp");
      const { error: uploadError } = await admin.storage.from("review-photos").upload(path, bytes, { contentType: photo.type, upsert: false });
      if (uploadError) return NextResponse.json({ error: "Could not upload the photo. Please try again." }, { status: 500 });
    }
    const { error: reviewError } = await admin.rpc("insert_verified_review", { review_id: id, item_id: itemId, product: productId, reviewer: name, stars: rating, message: comment || null, photo: path });
    if (reviewError) {
      if (path) await admin.storage.from("review-photos").remove([path]);
      return NextResponse.json({ error: "Could not save your verified review. Please try again." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const { error } = await admin.from("product_reviews").insert({
    product_id: productId,
    name,
    rating,
    comment: comment || null,
    is_approved: false,
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not save your review. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
