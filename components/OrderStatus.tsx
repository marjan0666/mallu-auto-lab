import type { OrderStatus } from "@/lib/types";

const LABELS: Record<OrderStatus, string> = {
  pending: "Awaiting payment",
  confirmed: "Order placed",
  paid: "Order placed",
  shipped: "Shipped",
  delivered: "Delivered",
  failed: "Payment failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

const BADGE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-700",
  confirmed: "bg-blue-100 text-blue-700",
  paid: "bg-blue-100 text-blue-700",
  shipped: "bg-indigo-100 text-indigo-700",
  delivered: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  cancelled: "bg-zinc-100 text-zinc-600",
  refunded: "bg-zinc-100 text-zinc-600",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`rounded px-2 py-0.5 text-xs font-semibold ${BADGE[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}

const STEPS = ["Order placed", "Shipped", "Delivered"];

// Placed → Shipped → Delivered tracker. Not shown for cancelled/failed/refunded orders.
export function OrderProgress({ status }: { status: OrderStatus }) {
  const reached =
    status === "delivered"
      ? 3
      : status === "shipped"
        ? 2
        : status === "confirmed" || status === "paid"
          ? 1
          : 0;
  if (reached === 0) return null;

  return (
    <ol className="flex items-center gap-2 text-xs">
      {STEPS.map((step, i) => {
        const done = i < reached;
        return (
          <li key={step} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                done ? "bg-brand-600 text-white" : "bg-zinc-200 text-zinc-500"
              }`}
            >
              {done ? "✓" : i + 1}
            </span>
            <span
              className={done ? "font-medium text-zinc-900" : "text-zinc-400"}
            >
              {step}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={`h-0.5 flex-1 ${i + 1 < reached ? "bg-brand-600" : "bg-zinc-200"}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
