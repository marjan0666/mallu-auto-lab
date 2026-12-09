import { NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Placed orders from the last 24 hours, for the admin new-order alert.
// "Placed" = COD orders (confirmed) and paid online orders; abandoned
// online checkouts (pending) don't count.
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile?.is_admin) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await createClient()
    .from("orders")
    .select("id, total, currency, payment_method, created_at, shipping_address")
    .in("status", ["confirmed", "paid"])
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json(
      { error: "Could not load orders" },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      orders: (data ?? []).map((o) => ({
        id: o.id,
        total: Number(o.total),
        currency: o.currency,
        paymentMethod: o.payment_method,
        createdAt: o.created_at,
        customerName:
          (o.shipping_address as { full_name?: string } | null)?.full_name ??
          null,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
