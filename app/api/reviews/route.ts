import { NextResponse } from "next/server";
import { z } from "zod";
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
  try {
    json = await request.json();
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
