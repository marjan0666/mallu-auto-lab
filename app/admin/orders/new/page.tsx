import {requireAdmin} from "@/lib/auth";
import {createAdminClient} from "@/lib/supabase/admin";
import { ManualOrderForm } from "@/components/ManualOrderForm";
import type {Product,ProductVariant} from "@/lib/types";
export default async function NewOrderPage(){
 await requireAdmin();
 const {data,error}=await createAdminClient().from("products").select("*, variants:product_variants(*)").eq("is_active",true).eq("cod_enabled",true).order("title");
 return <div><h1 className="text-2xl font-bold">New WhatsApp order</h1><p className="mt-2 mb-5 text-sm text-zinc-500">Record a confirmed customer COD order. Live price, product availability, stock and COD rules are checked before creation. Do not use for unconfirmed enquiries.</p>{error?<p>Unable to load products.</p>:<ManualOrderForm products={(data??[]) as (Product & {variants:ProductVariant[]})[]}/>}</div>
}
