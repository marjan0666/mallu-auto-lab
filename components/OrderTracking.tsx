import type { Order } from "@/lib/types";

function formatDate(date: string) {
  // expected_delivery_date is a plain date (YYYY-MM-DD); show it without timezone shifts.
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Expected delivery date + courier/tracking for a customer's order.
// Hidden for delivered/cancelled/refunded/failed orders except the tracking ID.
export function OrderTracking({
  order,
  compact = false,
}: {
  order: Pick<
    Order,
    | "status"
    | "expected_delivery_date"
    | "courier_name"
    | "tracking_id"
    | "tracking_url"
  >;
  compact?: boolean;
}) {
  const showDate =
    !!order.expected_delivery_date &&
    !["delivered", "cancelled", "refunded", "failed"].includes(order.status);
  const hasTracking = !!order.tracking_id;
  if (!showDate && !hasTracking) return null;

  return (
    <div
      className={`flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md bg-blue-50 text-sm text-blue-900 ${
        compact ? "px-3 py-2" : "px-4 py-3"
      }`}
    >
      {showDate && (
        <p>
          <span aria-hidden>📅 </span>
          Expected delivery:{" "}
          <span className="font-semibold">
            {formatDate(order.expected_delivery_date!)}
          </span>
        </p>
      )}
      {hasTracking && (
        <p className="flex flex-wrap items-center gap-2">
          <span aria-hidden>🚚</span>
          <span>
            {order.courier_name ? `${order.courier_name} · ` : ""}Tracking ID:{" "}
            <span className="font-mono font-semibold">{order.tracking_id}</span>
          </span>
          {order.tracking_url && (
            <a
              href={order.tracking_url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Track package
            </a>
          )}
        </p>
      )}
    </div>
  );
}
