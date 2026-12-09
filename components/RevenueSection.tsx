import { formatPrice } from "@/lib/format";

export interface RevenueDay {
  day: string;
  online_revenue: number;
  cod_revenue: number;
  cod_collected: number;
  online_orders: number;
  cod_orders: number;
}

function dayLabel(day: string, opts: Intl.DateTimeFormatOptions) {
  // `day` is a plain date (YYYY-MM-DD); format it without timezone shifts.
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    ...opts,
    timeZone: "UTC",
  });
}

// Admin dashboard revenue: totals split into online and Cash on Delivery,
// a stacked daily chart, and a per-day table for the last 30 days.
export function RevenueSection({ days }: { days: RevenueDay[] }) {
  const rows = days.map((d) => ({
    day: d.day,
    online: Number(d.online_revenue),
    cod: Number(d.cod_revenue),
    codCollected: Number(d.cod_collected),
    orders: Number(d.online_orders) + Number(d.cod_orders),
    codOrders: Number(d.cod_orders),
  }));

  const sum = (pick: (r: (typeof rows)[number]) => number) =>
    rows.reduce((s, r) => s + pick(r), 0);
  const online30 = sum((r) => r.online);
  const cod30 = sum((r) => r.cod);
  const codCollected30 = sum((r) => r.codCollected);
  const total30 = online30 + cod30;
  const orders30 = sum((r) => r.orders);
  const today = rows[rows.length - 1];
  const todayTotal = today ? today.online + today.cod : 0;
  const max = Math.max(...rows.map((r) => r.online + r.cod), 1);

  const cards = [
    {
      label: "Revenue today",
      value: formatPrice(todayTotal),
      sub: today
        ? `${today.orders} orders · Online ${formatPrice(today.online)} · COD ${formatPrice(today.cod)}`
        : "",
    },
    {
      label: "Total revenue (30 days)",
      value: formatPrice(total30),
      sub: `${orders30} orders`,
    },
    {
      label: "Online revenue (30 days)",
      value: formatPrice(online30),
      sub: "Paid by Razorpay",
    },
    {
      label: "COD revenue (30 days)",
      value: formatPrice(cod30),
      sub: `Collected ${formatPrice(codCollected30)} · To collect ${formatPrice(cod30 - codCollected30)}`,
    },
  ];

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold text-zinc-900">Revenue</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Placed orders only: paid online orders and Cash on Delivery orders (not
        cancelled, failed or refunded). &quot;Collected&quot; = COD orders
        marked delivered.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-zinc-200 p-5"
          >
            <p className="text-sm text-zinc-500">{card.label}</p>
            <p className="mt-1 text-2xl font-bold">{card.value}</p>
            {card.sub && (
              <p className="mt-1 text-xs text-zinc-500">{card.sub}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-900">
          Revenue per day, last 30 days
        </h3>
        <div className="flex items-center gap-4 text-xs text-zinc-600">
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-brand-500" /> Online
          </span>
          <span className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-amber-400" /> COD
          </span>
        </div>
      </div>
      {total30 === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">
          No orders in the last 30 days.
        </p>
      ) : (
        <div className="mt-3 flex h-40 items-end gap-1 rounded-lg border border-zinc-200 p-4">
          {rows.map((r) => {
            const total = r.online + r.cod;
            return (
              <div
                key={r.day}
                className="flex h-full flex-1 flex-col justify-end"
                title={`${dayLabel(r.day, { day: "numeric", month: "short" })}: ${formatPrice(total)} (Online ${formatPrice(r.online)}, COD ${formatPrice(r.cod)}, ${r.orders} orders)`}
              >
                {r.cod > 0 && (
                  <div
                    className="w-full rounded-t bg-amber-400"
                    style={{ height: `${(r.cod / max) * 100}%` }}
                  />
                )}
                {r.online > 0 && (
                  <div
                    className={`w-full bg-brand-500 ${r.cod > 0 ? "" : "rounded-t"}`}
                    style={{ height: `${(r.online / max) * 100}%` }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 text-right font-medium">Orders</th>
              <th className="px-4 py-2 text-right font-medium">Online</th>
              <th className="px-4 py-2 text-right font-medium">COD</th>
              <th className="px-4 py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {[...rows].reverse().map((r) => {
              const total = r.online + r.cod;
              return (
                <tr
                  key={r.day}
                  className={total === 0 ? "text-zinc-400" : "text-zinc-800"}
                >
                  <td className="px-4 py-2">
                    {dayLabel(r.day, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="px-4 py-2 text-right">{r.orders}</td>
                  <td className="px-4 py-2 text-right">
                    {formatPrice(r.online)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    {formatPrice(r.cod)}
                    {r.codOrders > 0 && (
                      <span className="ml-1 text-xs text-zinc-400">
                        ({r.codOrders})
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold">
                    {formatPrice(total)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-zinc-200 bg-zinc-50 font-semibold">
            <tr>
              <td className="px-4 py-2">30-day total</td>
              <td className="px-4 py-2 text-right">{orders30}</td>
              <td className="px-4 py-2 text-right">{formatPrice(online30)}</td>
              <td className="px-4 py-2 text-right">{formatPrice(cod30)}</td>
              <td className="px-4 py-2 text-right">{formatPrice(total30)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
