import type { SupabaseClient } from "@supabase/supabase-js";

export const COD_SETTING_KEY = "cod_enabled";

// Reads the admin's Cash on Delivery switch. A missing row counts as "on",
// so stores that haven't run the 0006 migration keep their current behaviour.
export async function isCodEnabled(supabase: SupabaseClient): Promise<boolean> {
  const { data } = await supabase
    .from("site_content")
    .select("value")
    .eq("key", COD_SETTING_KEY)
    .maybeSingle();
  return data?.value !== false;
}
