import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatPrice } from "@/lib/format";
import { saveExpense, saveSupplier } from "./actions";
import type { Order, OrderItem } from "@/lib/types";
type Cost = {product_id:string; supplier_name:string; supplier_contact:string; supplier_reference:string; unit_cost:number|null; shipping_cost:number|null};
type Expense = { day:string; ad_spend:number; other_expenses:number };
type Funnel = {visitors:number;cart:number;checkout:number;purchase:number};
export default async function BusinessPage() {
 await requireAdmin();
 const db=createAdminClient();
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
 const start=new Date(Date.now()+19800000-29*86400000).toISOString().slice(0,10);
 const from=start+"T00:00:00+05:30";
 const [products,costs,expenses,orders,funnel]=await Promise.all([
  db.from("products").select("id,title,price").order("title"),
  db.from("admin_product_costs").select("*"),
  db.from("admin_daily_expenses").select("*").gte("day",start).lte("day",today).order("day",{ascending:false}),
  db.from("orders").select("*, order_items(*)").gte("created_at",from).eq("status","delivered").order("created_at",{ascending:false}),
  db.rpc("get_store_funnel_stats")
 ]);
 if([products,costs,expenses,orders,funnel].some(x=>x.error)) return <p className="rounded-lg bg-amber-50 p-4 text-amber-900">Business data could not be loaded. Check the database setup and try again.</p>;
 const costMap=new Map<string,Cost>(((costs.data??[]) as Cost[]).map(c=>[c.product_id,c]));
 let revenue=0, costTotal=0, knownRevenue=0, missing=0;
 for(const o of (orders.data??[]) as (Order & {order_items:OrderItem[]})[]) {
  if(o.payment_method==="razorpay"&&!o.razorpay_payment_id) continue;
  revenue+=Number(o.total);
  const items=o.order_items??[];
  const complete=items.length>0&&items.every(i=>{const c=i.product_id?costMap.get(i.product_id):undefined;return c?.unit_cost!=null&&c.shipping_cost!=null;});
  if(!complete){missing++;continue;}
  knownRevenue+=Number(o.total);
  for(const i of items){const c=costMap.get(i.product_id!)!;costTotal+=(Number(c.unit_cost)+Number(c.shipping_cost))*i.quantity;}
 }
 const spend=(expenses.data??[]) as Expense[];
 const adSpend=spend.reduce((n,e)=>n+Number(e.ad_spend),0);
 const other=spend.reduce((n,e)=>n+Number(e.other_expenses),0);
 const todayExpense=spend.find(e=>e.day===today);
 const stats=(funnel.data??[])[0] as Funnel|undefined;
 const stages=[["Visitors",Number(stats?.visitors??0)],["Added to cart",Number(stats?.cart??0)],["Started checkout",Number(stats?.checkout??0)],["Purchase",Number(stats?.purchase??0)]] as const;
 const cards=[["Delivered order revenue",formatPrice(revenue)],["Product + shipping cost (known orders)",formatPrice(costTotal)],["Ad spend",formatPrice(adSpend)],["Estimated profit (known orders)",formatPrice(knownRevenue-costTotal-adSpend-other)]];
 return <div className="space-y-8">
 <header><h1 className="text-2xl font-bold">Business center</h1><p className="text-sm text-zinc-500">Last 30 days · Private admin tools</p></header>
 <div className="flex flex-wrap gap-2"><Link className="btn-primary" href="/admin/orders/new">+ WhatsApp order</Link><Link className="btn-secondary" href="/admin/recovery">Checkout recovery</Link><Link className="btn-secondary" href="/admin/customers">Customers</Link></div>
 <section><h2 className="text-lg font-semibold">Profit & ad expenses</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{cards.map(([label,value])=><div key={label} className="rounded-lg border p-4"><p className="text-sm text-zinc-500">{label}</p><p className="text-2xl font-bold">{value}</p></div>)}</div>
 <p className="mt-2 text-xs text-zinc-500">Estimate for up to 1,000 delivered orders created in this period, using current supplier costs. {missing} order(s) missing cost data are excluded from estimated profit. All recorded period expenses are deducted; enter fees, returns and other expenses manually. Shipping cost is per unit.</p>
 <p className="mt-2 text-sm">Blended revenue / ad spend: <strong>{adSpend>0?(revenue/adSpend).toFixed(2)+"×":"—"}</strong> (not Meta-attributed ROAS)</p>
 <form action={saveExpense} className="mt-4 grid gap-3 rounded-lg border p-4 sm:grid-cols-3"><label className="text-sm">Date<input className="input" type="date" name="day" defaultValue={today} required /></label><label className="text-sm">Ad spend (₹)<input className="input" name="ad_spend" type="number" min="0" step="0.01" defaultValue={todayExpense?.ad_spend??0} required/></label><label className="text-sm">Other expense (₹)<input className="input" name="other_expenses" type="number" min="0" step="0.01" defaultValue={todayExpense?.other_expenses??0} required/></label><button className="btn-primary">Save daily total</button><p className="self-center text-xs text-zinc-500 sm:col-span-2">Saving replaces the totals for that date.</p></form>
 <div className="mt-3 divide-y rounded-lg border">{spend.map(e=><div key={e.day} className="flex justify-between gap-2 p-3 text-sm"><span>{e.day}</span><span>Ads {formatPrice(e.ad_spend)} · Other {formatPrice(e.other_expenses)}</span></div>)}</div></section>
 <section><h2 className="text-lg font-semibold">Sales funnel</h2><p className="text-xs text-zinc-500">Unique browsers per stage, not a linked customer journey. Commerce events accumulate from activation; existing visitor data includes earlier visits.</p><div className="mt-4 space-y-3">{stages.map(([name,count])=><div key={name}><div className="flex justify-between text-sm"><span>{name}</span><b>{count}</b></div><div className="mt-1 h-3 rounded bg-zinc-100"><div className="h-3 rounded bg-brand-600" style={{width:Math.min(100,count/Math.max(...stages.map(s=>s[1]),1)*100)+"%"}}/></div></div>)}</div></section>
 <section><h2 className="text-lg font-semibold">Suppliers & product costs</h2><p className="text-sm text-zinc-500">Only administrators can access this information. Enter actual cost and shipping (0 if included).</p><div className="mt-4 space-y-3">{(products.data??[]).map(p=>{const c=costMap.get(p.id);return <details key={p.id} className="rounded-lg border p-4"><summary className="cursor-pointer text-sm font-semibold">{p.title} · {formatPrice(p.price)} · {c?.unit_cost==null?"Cost not set":formatPrice(c.unit_cost)+" cost"}</summary><form action={saveSupplier} className="mt-4 grid gap-3 sm:grid-cols-2"><input name="product_id" type="hidden" value={p.id}/><label className="text-sm">Supplier / platform<input className="input" name="supplier_name" defaultValue={c?.supplier_name}/></label><label className="text-sm">Supplier contact<input className="input" name="supplier_contact" defaultValue={c?.supplier_contact}/></label><label className="text-sm sm:col-span-2">Supplier link / reference<input className="input" name="supplier_reference" defaultValue={c?.supplier_reference}/></label><label className="text-sm">Unit cost (₹)<input className="input" name="unit_cost" type="number" min="0" step="0.01" defaultValue={c?.unit_cost??""}/></label><label className="text-sm">Shipping cost per unit (₹)<input className="input" name="shipping_cost" type="number" min="0" step="0.01" defaultValue={c?.shipping_cost??""}/></label><button className="btn-primary">Save cost & supplier</button></form></details>})}</div></section>
 </div>;
}
