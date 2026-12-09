import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const bodySchema = z.object({
  path: z.string().startsWith("/").max(500),
  visitorId: z.string().min(8).max(64),
  referrer: z.string().max(500).nullable().optional(),
  // "view" = a page was opened (counted in page views + live)
  // "ping" = still on the page (live only), "leave" = tab closed/hidden
  type: z.enum(["view", "ping", "leave"]).default("view"),
});

const BOT_PATTERN =
  /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse/i;

export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_PATTERN.test(userAgent)) {
    return new NextResponse(null, { status: 204 });
  }

  let json: unknown;
  try {
    json = JSON.parse(await request.text());
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return new NextResponse(null, { status: 400 });
  }

  const { path, visitorId, referrer, type } = parsed.data;

  // Admin pages aren't storefront traffic.
  if (path.startsWith("/admin")) {
    return new NextResponse(null, { status: 204 });
  }

  const admin = createAdminClient();

  if (type === "leave") {
    await admin.from("live_visitors").delete().eq("visitor_id", visitorId);
    return new NextResponse(null, { status: 204 });
  }

  await admin
    .from("live_visitors")
    .upsert({
      visitor_id: visitorId,
      path,
      last_seen: new Date().toISOString(),
    });

  // Occasionally clear out browsers that left without saying goodbye.
  if (Math.random() < 0.02) {
    await admin
      .from("live_visitors")
      .delete()
      .lt("last_seen", new Date(Date.now() - 60 * 60 * 1000).toISOString());
  }

  if (type === "ping") {
    return new NextResponse(null, { status: 204 });
  }

  // Keep only the referring site, not the full URL.
  let referrerHost: string | null = null;
  if (referrer) {
    try {
      const host = new URL(referrer).hostname;
      const ownHost = new URL(request.url).hostname;
      referrerHost = host && host !== ownHost ? host : null;
    } catch {
      referrerHost = null;
    }
  }

  await admin
    .from("page_views")
    .insert({ path, visitor_id: visitorId, referrer: referrerHost });

  return new NextResponse(null, { status: 204 });
}
