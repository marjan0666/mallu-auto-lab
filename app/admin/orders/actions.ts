"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { OrderStatus } from "@/lib/types";

const validStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "paid",
  "failed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

function cleanText(value: FormDataEntryValue | null, max: number) {
  const text = String(value ?? "")
    .trim()
    .slice(0, max);
  return text || null;
}

export async function saveOrderTracking(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const id = String(formData.get("id") ?? "");
  const dateRaw = String(formData.get("expected_delivery_date") ?? "");
  const expectedDeliveryDate = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw)
    ? dateRaw
    : null;
  const trackingUrlRaw = cleanText(formData.get("tracking_url"), 500);
  const trackingUrl =
    trackingUrlRaw && /^https?:\/\//i.test(trackingUrlRaw)
      ? trackingUrlRaw
      : null;
  const trackingId = cleanText(formData.get("tracking_id"), 100);

  const update: Record<string, unknown> = {
    expected_delivery_date: expectedDeliveryDate,
    courier_name: cleanText(formData.get("courier_name"), 60),
    tracking_id: trackingId,
    tracking_url: trackingUrl,
  };
  if (formData.get("mark_shipped") === "on" && trackingId) {
    update.status = "shipped";
  }

  const { error } = await supabase.from("orders").update(update).eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders", "layout");
}

export async function updateOrderStatus(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const id = formData.get("id") as string;
  const status = formData.get("status") as OrderStatus;

  if (!validStatuses.includes(status)) {
    throw new Error("Invalid status");
  }

  await supabase.from("orders").update({ status }).eq("id", id);

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
}
