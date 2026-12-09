import type { SupabaseClient } from "@supabase/supabase-js";

export const RETURNS_ENABLED_KEY = "returns_enabled";
export const RETURN_WINDOW_KEY = "return_window_days";
export const DEFAULT_RETURN_WINDOW_DAYS = 5;

export const RETURN_REASONS = [
  "Damaged or broken",
  "Wrong item received",
  "Not as described",
  "Missing parts",
  "Changed my mind",
  "Other",
] as const;

export type ReturnStatus = "requested" | "approved" | "rejected" | "completed";

export interface ReturnRequest {
  id: string;
  order_id: string;
  order_item_id: string;
  user_id: string | null;
  reason: string;
  details: string | null;
  status: ReturnStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReturnSettings {
  enabled: boolean;
  windowDays: number;
}

// Store-wide return switch and window. Missing rows mean "on, 5 days".
export async function getReturnSettings(
  supabase: SupabaseClient,
): Promise<ReturnSettings> {
  const { data } = await supabase
    .from("site_content")
    .select("key, value")
    .in("key", [RETURNS_ENABLED_KEY, RETURN_WINDOW_KEY]);
  const byKey = new Map(
    (data ?? []).map((row) => [row.key as string, row.value]),
  );
  const days = Number(byKey.get(RETURN_WINDOW_KEY));
  return {
    enabled: byKey.get(RETURNS_ENABLED_KEY) !== false,
    windowDays:
      Number.isInteger(days) && days > 0 ? days : DEFAULT_RETURN_WINDOW_DAYS,
  };
}

// Last moment a return can be requested, or null if the order isn't delivered.
export function returnDeadline(
  order: { status: string; delivered_at?: string | null; updated_at: string },
  windowDays: number,
): Date | null {
  if (order.status !== "delivered") return null;
  const deliveredAt = new Date(order.delivered_at ?? order.updated_at);
  return new Date(deliveredAt.getTime() + windowDays * 24 * 60 * 60 * 1000);
}

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  requested: "Return requested",
  approved: "Return approved",
  rejected: "Return rejected",
  completed: "Return completed",
};

export const RETURN_STATUS_BADGE: Record<ReturnStatus, string> = {
  requested: "bg-amber-100 text-amber-700",
  approved: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  completed: "bg-green-100 text-green-700",
};
