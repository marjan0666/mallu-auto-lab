"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { COD_SETTING_KEY } from "@/lib/settings";

export async function saveCodEnabled(formData: FormData) {
  await requireAdmin();
  const supabase = createClient();

  const enabled = formData.get("cod_enabled") === "on";

  await supabase
    .from("site_content")
    .upsert({ key: COD_SETTING_KEY, value: enabled, updated_at: new Date().toISOString() });

  revalidatePath("/admin/settings");
  revalidatePath("/checkout");
}
