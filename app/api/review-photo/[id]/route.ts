import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/auth";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  if (!/^[0-9a-f-]{36}$/i.test(params.id)) return new NextResponse(null, { status: 404 });
  const admin = createAdminClient();
  const { data: review } = await admin.from("product_reviews").select("is_approved,photo_path").eq("id",params.id).maybeSingle();
  if (!review?.photo_path) return new NextResponse(null, { status: 404 });
  if (!review.is_approved && !(await getCurrentProfile())?.is_admin) return new NextResponse(null, { status: 404 });
  const { data } = await admin.storage.from("review-photos").download(review.photo_path);
  if (!data || !["image/jpeg","image/png","image/webp"].includes(data.type)) return new NextResponse(null, { status: 404 });
  return new NextResponse(await data.arrayBuffer(), { headers: { "Content-Type": data.type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
