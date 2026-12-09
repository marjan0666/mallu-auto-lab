"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { ReturnStatus } from "@/lib/returns";

const STATUSES: ReturnStatus[] = [
  "requested",
  "approved",
  "rejected",
  "completed",
];

export async function updateReturnRequest(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ReturnStatus;
  const note = String(formData.get("admin_note") ?? "")
    .trim()
    .slice(0, 500);

  if (!STATUSES.includes(status)) throw new Error("Invalid status");

  await createClient()
    .from("return_requests")
    .update({ status, admin_note: note || null })
    .eq("id", id);

  revalidatePath("/admin/returns");
  revalidatePath("/account/orders", "layout");
}
