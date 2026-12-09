import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// People on the storefront right now (seen in the last 75 seconds), by page.
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile?.is_admin) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const { data, error } = await createAdminClient().rpc("get_live_visitors", {
    window_seconds: 75,
  });
  if (error) {
    return NextResponse.json(
      { error: "Live visitors not set up yet" },
      { status: 503 },
    );
  }

  const pages = ((data ?? []) as { path: string; visitors: number }[]).map(
    (row) => ({
      path: row.path,
      visitors: Number(row.visitors),
    }),
  );
  const total = pages.reduce((sum, p) => sum + p.visitors, 0);

  return NextResponse.json(
    { total, pages },
    { headers: { "Cache-Control": "no-store" } },
  );
}
