import {NextResponse} from "next/server";
import {z} from "zod";
import {createAdminClient} from "@/lib/supabase/admin";
const schema=z.object({visitorId:z.string().uuid(),event:z.enum(["cart","checkout","purchase"])});
export async function POST(req:Request){
 const ua=req.headers.get("user-agent")??"";
 if(!ua||/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua))return new NextResponse(null,{status:204});
 if(Number(req.headers.get("content-length")??0)>1024)return new NextResponse(null,{status:413});
 const parsed=schema.safeParse(await req.json().catch(()=>null));if(!parsed.success)return new NextResponse(null,{status:400});
 const {visitorId,event}=parsed.data;
 const {error}=await createAdminClient().from("store_funnel_events").insert({visitor_id:visitorId,event});
 return new NextResponse(null,{status:error?503:204});
}
