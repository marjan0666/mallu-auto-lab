import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/auth";
import { getCustomerOrder } from "@/lib/customer-orders";
import { formatPrice } from "@/lib/format";
import { OrderProgress, OrderStatusBadge } from "@/components/OrderStatus";
import { OrderTracking } from "@/components/OrderTracking";
import { ReturnRequestButton } from "@/components/ReturnRequestButton";
import { getOrderReturnInfo } from "@/lib/customer-returns";
import { RETURN_STATUS_BADGE, RETURN_STATUS_LABELS } from "@/lib/returns";

export const dynamic = "force-dynamic";

export default async function MyOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/account/orders/${params.id}`);

  const order = await getCustomerOrder(user, params.id);
  if (!order) notFound();

  const address = order.shipping_address;
  const subtotal = Number(order.subtotal);
  const discount = Number(order.discount_amount ?? 0);
  const returnInfo = await getOrderReturnInfo(order);
  const formatDeadline = (d: Date) =>
    d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    });

  return (
    <div className="container-page max-w-3xl py-12">
      <Link
        href="/account/orders"
        className="text-sm text-zinc-500 hover:underline"
      >
        ← My orders
      </Link>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-zinc-900">
          Order #{order.id.slice(0, 8).toUpperCase()}
        </h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="mt-1 text-sm text-zinc-500">
        Placed on{" "}
        {new Date(order.created_at).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </p>

      <div className="mt-6">
        <OrderProgress status={order.status} />
      </div>

      <div className="mt-4">
        <OrderTracking order={order} />
      </div>

      {order.status === "delivered" && returnInfo.deadline && (
        <p className="mt-4 rounded-md bg-zinc-50 px-4 py-3 text-sm text-zinc-600">
          {returnInfo.windowOpen
            ? `Need to return something? You can request a return until ${formatDeadline(returnInfo.deadline)}.`
            : `The return window for this order closed on ${formatDeadline(returnInfo.deadline)}.`}
        </p>
      )}

      <section className="mt-8 rounded-lg border border-zinc-200">
        <h2 className="border-b border-zinc-200 px-5 py-3 text-sm font-semibold text-zinc-900">
          Items
        </h2>
        <ul className="divide-y divide-zinc-100 px-5">
          {order.order_items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-4 py-4"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                {item.image_url && (
                  <Image
                    src={item.image_url}
                    alt={item.title}
                    fill
                    className="object-cover"
                    sizes="80px"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-zinc-900">
                  {item.title}
                </p>
                {item.variant_name && (
                  <p className="text-xs text-zinc-500">{item.variant_name}</p>
                )}
                <p className="text-xs text-zinc-500">
                  {formatPrice(item.unit_price, order.currency)} ×{" "}
                  {item.quantity}
                </p>
              </div>
              <p className="text-sm font-medium">
                {formatPrice(item.unit_price * item.quantity, order.currency)}
              </p>
              {(() => {
                const state = returnInfo.items[item.id];
                if (state?.kind === "requested") {
                  return (
                    <div className="w-full text-right">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${RETURN_STATUS_BADGE[state.request.status]}`}
                      >
                        {RETURN_STATUS_LABELS[state.request.status]}
                      </span>
                      {state.request.admin_note && (
                        <p className="mt-1 text-xs text-zinc-500">
                          Note from us: {state.request.admin_note}
                        </p>
                      )}
                    </div>
                  );
                }
                if (state?.kind === "eligible") {
                  return (
                    <div className="flex w-full justify-end">
                      <ReturnRequestButton
                        orderItemId={item.id}
                        deadlineLabel={formatDeadline(state.deadline)}
                      />
                    </div>
                  );
                }
                return null;
              })()}
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-zinc-200 px-5 py-4 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal, order.currency)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>
                Discount{order.discount_code ? ` (${order.discount_code})` : ""}
              </span>
              <span>−{formatPrice(discount, order.currency)}</span>
            </div>
          )}
          <div className="flex justify-between pt-1 text-base font-semibold">
            <span>Total</span>
            <span>{formatPrice(order.total, order.currency)}</span>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 p-5 text-sm">
          <h2 className="font-semibold text-zinc-900">Delivery address</h2>
          <p className="mt-2 text-zinc-600">
            {address.full_name}
            <br />
            {address.line1}
            {address.line2 ? (
              <>
                <br />
                {address.line2}
              </>
            ) : null}
            <br />
            {address.city}, {address.state} {address.postal_code}
            <br />
            {address.country}
            <br />
            Phone: {address.phone}
          </p>
        </section>
        <section className="rounded-lg border border-zinc-200 p-5 text-sm">
          <h2 className="font-semibold text-zinc-900">Payment</h2>
          <p className="mt-2 text-zinc-600">
            {order.payment_method === "cod"
              ? `Cash on Delivery — please keep ${formatPrice(order.total, order.currency)} ready.`
              : "Paid online (Razorpay)"}
          </p>
        </section>
      </div>

      <p className="mt-8 text-sm text-zinc-500">
        Questions about this order? Message us on WhatsApp with your order
        number.
      </p>
    </div>
  );
}
