"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {formatPrice} from "@/lib/format";
import type {Product,ProductVariant} from "@/lib/types";
export function ManualOrderForm({products}:{products:(Product & {variants:ProductVariant[]})[]}){
 const router=useRouter();const [id,setId]=useState("");const [variantId,setVariantId]=useState("");const [qty,setQty]=useState(1);const [busy,setBusy]=useState(false);const [error,setError]=useState("");
 const p=products.find(p=>p.id===id);const v=p?.variants?.find(v=>v.id===variantId);const stock=v?.stock??p?.stock??0;const price=v?.price_override??p?.price??0;const options=p?.variants??[];
 async function submit(e:React.FormEvent<HTMLFormElement>){
 e.preventDefault();if(!p||busy)return;const form=new FormData(e.currentTarget);const get=(k:string)=>String(form.get(k)??"").trim();setBusy(true);setError("");
 try{const res=await fetch("/api/checkout/create-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({manualOrder:true,paymentMethod:"cod",contactEmail:get("email"),contactPhone:get("phone"),shippingAddress:{full_name:get("name"),phone:get("phone"),line1:get("address"),line2:get("address2"),city:get("city"),state:get("state"),postal_code:get("pin"),country:"India"},lines:[{productId:p.id,variantId:v?.id??null,title:p.title,variantName:v?.name??null,price,image:p.images?.[0]??null,quantity:qty,stock}]})});const result=await res.json();if(!res.ok||!result.orderId)throw new Error(result.error||"Could not create order");router.push("/admin/orders/"+result.orderId);router.refresh();}catch(e){setError(e instanceof Error?e.message:"Could not create order");setBusy(false);}
 }
 const fields=[["name","Customer name"],["phone","Mobile number"],["address","Address line 1"],["address2","Address line 2 (optional)"],["city","City"],["state","State"],["pin","PIN code"],["email","Email (optional)"]];
 return <form onSubmit={submit} className="max-w-xl space-y-4 rounded-lg border p-4">
 <label className="block text-sm">Product<select className="input" required value={id} onChange={e=>{setId(e.target.value);setVariantId("");setQty(1);}}><option value="">Choose product</option>{products.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
 {options.length>0&&<label className="block text-sm">Variant<select required className="input" value={variantId} onChange={e=>{setVariantId(e.target.value);setQty(1);}}><option value="">Choose variant</option>{options.map(v=><option key={v.id} disabled={!v.is_available||v.stock<1} value={v.id}>{v.name} ({v.stock} available)</option>)}</select></label>}
 <label className="block text-sm">Quantity<input className="input" type="number" min={1} max={Math.max(stock,1)} value={qty} onChange={e=>setQty(Number(e.target.value))} required/></label>
 <p className="font-semibold">Total: {formatPrice(price*qty)} · COD only</p>
 <div className="grid gap-3 sm:grid-cols-2">{fields.map(([name,label])=><label key={name} className="text-sm">{label}<input className="input" name={name} type={name==="email"?"email":name==="phone"?"tel":"text"} required={!["email","address2"].includes(name)} /></label>)}</div>
 <label className="flex gap-2 text-sm"><input type="checkbox" required/>Customer confirmed the order and delivery details.</label>
 {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
 <button className="btn-primary" disabled={busy||!p||(options.length>0&&!v)||qty<1||qty>stock}>{busy?"Creating…":"Create COD order"}</button>
 </form>
}
