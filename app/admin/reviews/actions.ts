"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

async function revalidateReviewPages() {
  revalidatePath("/admin/reviews");
  revalidatePath("/products/[slug]", "page");
}

export async function approveReview(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const approved = formData.get("approved") === "true";
  await createClient()
    .from("product_reviews")
    .update({ is_approved: approved })
    .eq("id", id);
  await revalidateReviewPages();
}

export async function deleteReview(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const admin = createAdminClient();
  const { data: existing } = await admin.from("product_reviews").select("photo_path").eq("id", id).maybeSingle();
  const { error } = await createClient().from("product_reviews").delete().eq("id", id);
  if (!error && existing?.photo_path) await admin.storage.from("review-photos").remove([existing.photo_path]);
  await revalidateReviewPages();
}
