import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {createAdminClient} from "@/lib/supabase/admin";
import {formatPrice} from "@/lib/format";
import type {Order} from "@/lib/types";
export default async function RecoveryPage(){
 await requireAdmin();
 const db=createAdminClient();
 const {data,error}=await db.from("orders").select("*").in("status",["pending","failed"]).eq("payment_method","razorpay").is("razorpay_payment_id",null).lt("created_at",new Date(Date.now()-30*60000).toISOString()).order("created_at",{ascending:false}).limit(100);
 const orders=(data??[]) as Order[];
 return <div><h1 className="text-2xl font-bold">Checkout recovery</h1><p className="mt-2 text-sm text-zinc-500">Unpaid online checkout attempts older than 30 minutes. These are not completed orders. Check whether the customer placed a later order before contacting them. Only follow up with customers who agreed to receive messages.</p>{error&&<p className="mt-4 text-red-700">Could not load checkout attempts.</p>}<div className="mt-5 space-y-3">{orders.map(o=>{const phone=(o.contact_phone??"").replace(/\D/g,"");const wa=phone.length===10?"91"+phone:phone;const message="Hi! This is Mallu Auto Lab. Do you need any help completing your order? You can visit https://www.malluautolab.com/ or reply here.";return <div key={o.id} className="rounded-lg border p-4 text-sm"><div className="flex flex-wrap justify-between gap-3"><Link className="font-semibold text-brand-600" href={"/admin/orders/"+o.id}>#{o.id.slice(0,8).toUpperCase()}</Link><span>{formatPrice(o.total)} · {o.status}</span></div><p className="mt-1">{o.shipping_address?.full_name} · {o.contact_phone||o.contact_email}</p><p className="text-xs text-zinc-500">{new Date(o.created_at).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})}</p>{/^91[6-9]\d{9}$/.test(wa)&&<a className="btn-secondary mt-2 inline-flex" href={"https://wa.me/"+wa+"?text="+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">Draft WhatsApp follow-up</a>}</div>})}{!orders.length&&!error&&<p className="rounded-lg border p-4 text-sm text-zinc-500">No unpaid checkout attempts found.</p>}</div></div>
}
