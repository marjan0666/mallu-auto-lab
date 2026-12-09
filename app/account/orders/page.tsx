import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/customer-orders";
import { formatPrice } from "@/lib/format";
import { OrderProgress, OrderStatusBadge } from "@/components/OrderStatus";
import { OrderTracking } from "@/components/OrderTracking";
import { createAdminClient } from "@/lib/supabase/admin";
import { getReturnSettings, returnDeadline } from "@/lib/returns";

export const dynamic = "force-dynamic";

export default async function MyOrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account/orders");

  const [orders, returnSettings] = await Promise.all([
    getCustomerOrders(user),
    getReturnSettings(createAdminClient()),
  ]);

  return (
    <div className="container-page py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/account"
            className="text-sm text-zinc-500 hover:underline"
          >
            ← My account
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-zinc-900">My orders</h1>
        </div>
        <Link href="/cart" className="btn-secondary">
          🛒 My cart
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-lg border border-zinc-200 p-10 text-center">
          <p className="font-medium text-zinc-900">
            You haven&apos;t placed any orders yet.
          </p>
          <Link href="/shop" className="btn-primary mt-4 inline-flex">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {orders.map((order) => (
            <article
              key={order.id}
              className="rounded-lg border border-zinc-200"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-5 py-3 text-sm">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                  <span className="font-semibold text-zinc-900">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </span>
                  <span className="text-zinc-500">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </span>
                  <span className="text-zinc-500">
                    {order.payment_method === "cod"
                      ? "Cash on Delivery"
                      : "Paid online"}
                  </span>
                </div>
                <OrderStatusBadge status={order.status} />
              </div>

              <div className="space-y-4 p-5">
                <OrderProgress status={order.status} />
                <OrderTracking order={order} compact />

                <ul className="divide-y divide-zinc-100">
                  {order.order_items.map((item) => (
                    <li key={item.id} className="flex items-center gap-4 py-3">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                        {item.image_url && (
                          <Image
                            src={item.image_url}
                            alt={item.title}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-900">
                          {item.title}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {item.variant_name ? `${item.variant_name} · ` : ""}
                          Qty {item.quantity}
                        </p>
                      </div>
                      <p className="text-sm text-zinc-700">
                        {formatPrice(
                          item.unit_price * item.quantity,
                          order.currency,
                        )}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
                  <p className="text-sm">
                    Total:{" "}
                    <span className="font-semibold">
                      {formatPrice(order.total, order.currency)}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-4">
                    {(() => {
                      const deadline = returnDeadline(
                        order,
                        returnSettings.windowDays,
                      );
                      if (
                        !returnSettings.enabled ||
                        !deadline ||
                        Date.now() > deadline.getTime()
                      )
                        return null;
                      return (
                        <Link
                          href={`/account/orders/${order.id}`}
                          className="text-xs font-medium text-zinc-600 hover:underline"
                        >
                          ↩ Return available until{" "}
                          {deadline.toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            timeZone: "Asia/Kolkata",
                          })}
                        </Link>
                      );
                    })()}
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="text-sm font-medium text-brand-600 hover:underline"
                    >
                      View order details →
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
