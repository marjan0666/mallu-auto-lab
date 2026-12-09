"use server";

import { revalidatePath } from "next/cache";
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
  await createClient().from("product_reviews").delete().eq("id", id);
  await revalidateReviewPages();
}
