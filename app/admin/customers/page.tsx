import Link from "next/link";
import {requireAdmin} from "@/lib/auth";
import {createAdminClient} from "@/lib/supabase/admin";
import {formatPrice} from "@/lib/format";
import type {Order} from "@/lib/types";
export default async function CustomersPage({searchParams}:{searchParams:{q?:string}}){
 await requireAdmin();const {data,error}=await createAdminClient().from("orders").select("*").in("status",["confirmed","paid","shipped","delivered"]).order("created_at",{ascending:false}).limit(1000);
 const grouped=new Map<string,Order[]>();for(const o of (data??[]) as Order[]){const k=o.contact_phone||o.contact_email||o.id;grouped.set(k,[...(grouped.get(k)??[]),o]);}
 const q=(searchParams.q??"").toLowerCase();return <div><h1 className="text-2xl font-bold">Customers</h1><p className="mt-1 text-sm text-zinc-500">Grouped by phone (or email) across up to 1,000 recent placed orders.</p><form className="mt-3 flex gap-2"><input className="input" name="q" placeholder="Search customer" defaultValue={searchParams.q}/><button className="btn-secondary">Search</button></form>{error&&<p>Could not load customers.</p>}<div className="mt-4 space-y-3">{[...grouped.entries()].filter(([key,os])=>(key+" "+os[0].shipping_address?.full_name+" "+os[0].contact_email).toLowerCase().includes(q)).map(([key,os])=><details className="rounded-lg border p-4" key={key}><summary className="cursor-pointer text-sm"><strong>{os[0].shipping_address?.full_name||"Customer"}</strong> · {key} · {os.length} order(s)</summary><div className="mt-2 text-sm">Delivered order value: {formatPrice(os.filter(o=>o.status==="delivered").reduce((n,o)=>n+Number(o.total),0))}</div>{os.map(o=><Link key={o.id} className="mt-2 block text-sm text-brand-600" href={"/admin/orders/"+o.id}>#{o.id.slice(0,8).toUpperCase()} · {o.status} · {formatPrice(o.total)}</Link>)}</details>)}</div></div>
}
