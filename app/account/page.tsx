import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerOrders } from "@/lib/customer-orders";
import { formatPrice } from "@/lib/format";
import { SignOutButton } from "@/components/SignOutButton";
import { OrderStatusBadge } from "@/components/OrderStatus";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const orders = await getCustomerOrders(user);
  const recent = orders.slice(0, 3);

  return (
    <div className="container-page py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">My account</h1>
          <p className="mt-1 text-sm text-zinc-600">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/account/orders"
          className="rounded-lg border border-zinc-200 p-5 hover:border-zinc-400"
        >
          <p className="text-2xl" aria-hidden>
            📦
          </p>
          <p className="mt-2 font-semibold text-zinc-900">My orders</p>
          <p className="text-sm text-zinc-500">
            {orders.length} {orders.length === 1 ? "order" : "orders"} · track
            and view products
          </p>
        </Link>
        <Link
          href="/cart"
          className="rounded-lg border border-zinc-200 p-5 hover:border-zinc-400"
        >
          <p className="text-2xl" aria-hidden>
            🛒
          </p>
          <p className="mt-2 font-semibold text-zinc-900">My cart</p>
          <p className="text-sm text-zinc-500">
            See items you&apos;ve added and check out
          </p>
        </Link>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900">Recent orders</h2>
        {orders.length > 0 && (
          <Link
            href="/account/orders"
            className="text-sm font-medium text-brand-600"
          >
            View all →
          </Link>
        )}
      </div>

      {recent.length === 0 ? (
        <p className="mt-4 text-sm text-zinc-500">
          No orders yet.{" "}
          <Link href="/shop" className="text-brand-600">
            Start shopping →
          </Link>
        </p>
      ) : (
        <div className="mt-4 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {recent.map((order) => (
            <Link
              key={order.id}
              href={`/account/orders/${order.id}`}
              className="flex items-center justify-between gap-4 p-4 hover:bg-zinc-50"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  #{order.id.slice(0, 8).toUpperCase()}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {order.order_items.map((i) => i.title).join(", ")}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold">
                  {formatPrice(order.total, order.currency)}
                </p>
                <OrderStatusBadge status={order.status} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
