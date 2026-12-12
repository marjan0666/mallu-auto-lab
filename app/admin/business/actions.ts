"use server";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { z } from "zod";
function money(x: FormDataEntryValue | null) {
  if (x === null || String(x).trim() === "") return null;
  return z.coerce.number().finite().min(0).max(9999999999).parse(x);
}
export async function saveSupplier(form: FormData) {
  await requireAdmin();
  const id = z.string().uuid().parse(form.get("product_id"));
  const { error } = await createAdminClient().from("admin_product_costs").upsert({
    product_id:id, supplier_name:String(form.get("supplier_name") ?? "").trim().slice(0,200),
    supplier_contact:String(form.get("supplier_contact") ?? "").trim().slice(0,200),
    supplier_reference:String(form.get("supplier_reference") ?? "").trim().slice(0,500),
    unit_cost:money(form.get("unit_cost")), shipping_cost:money(form.get("shipping_cost")),
    updated_at:new Date().toISOString()
  });
  if(error) throw new Error("Could not save supplier details.");
  revalidatePath("/admin/business");
}
export async function saveExpense(form: FormData) {
  await requireAdmin();
  const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(form.get("day"));
  const {error}=await createAdminClient().from("admin_daily_expenses").upsert({
    day, ad_spend:money(form.get("ad_spend")) ?? 0, other_expenses:money(form.get("other_expenses")) ?? 0
  });
  if(error) throw new Error("Could not save daily expenses.");
  revalidatePath("/admin/business");
}
