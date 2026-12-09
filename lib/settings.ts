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

// Titles of the given products whose own COD switch is off.
// On a query error (e.g. migration 0009 not yet run) it returns [] so
// checkout keeps working with only the store-wide switch.
export async function getCodBlockedProducts(
  supabase: SupabaseClient,
  productIds: string[],
): Promise<string[]> {
  if (productIds.length === 0) return [];
  const { data, error } = await supabase
    .from("products")
    .select("title, cod_enabled")
    .in("id", productIds);
  if (error || !data) return [];
  return data
    .filter((p) => p.cod_enabled === false)
    .map((p) => p.title as string);
}
