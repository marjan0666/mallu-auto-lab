"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { COD_SETTING_KEY } from "@/lib/settings";
import { RETURN_WINDOW_KEY, RETURNS_ENABLED_KEY } from "@/lib/returns";

export async function saveCodEnabled(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const enabled = formData.get("cod_enabled") === "on";

  await supabase
    .from("site_content")
    .upsert({
      key: COD_SETTING_KEY,
      value: enabled,
      updated_at: new Date().toISOString(),
    });

  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
}

export async function saveReturnSettings(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const enabled = formData.get("returns_enabled") === "on";
  const days = Math.round(Number(formData.get("return_window_days")));
  const windowDays = Number.isFinite(days)
    ? Math.min(Math.max(days, 1), 60)
    : 5;
  const now = new Date().toISOString();

  await supabase.from("site_content").upsert([
    { key: RETURNS_ENABLED_KEY, value: enabled, updated_at: now },
    { key: RETURN_WINDOW_KEY, value: windowDays, updated_at: now },
  ]);

  revalidatePath("/admin/settings");
  revalidatePath("/account/orders", "layout");
}
