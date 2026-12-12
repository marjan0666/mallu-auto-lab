import { AdminOrderTools } from "@/components/AdminOrderTools";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import { saveOrderTracking, updateOrderStatus } from "../actions";

const COURIERS = [
  "India Post",
  "DTDC",
  "Delhivery",
  "Blue Dart",
  "Ekart",
  "Xpressbees",
  "Shadowfax",
  "Professional Couriers",
  "Shiprocket",
];
import type { Order, OrderItem, OrderStatus } from "@/lib/types";

const statuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "paid",
  "failed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export default async function AdminOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();

  const [{ data: order }, { data: items }] = await Promise.all([
    supabase.from("orders").select("*").eq("id", params.id).single(),
    supabase.from("order_items").select("*").eq("order_id", params.id),
  ]);

  if (!order) notFound();

  const typedOrder = order as Order;
  const address = typedOrder.shipping_address;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-zinc-900">
        Order #{typedOrder.id.slice(0, 8).toUpperCase()}
      </h1>

      {typedOrder.notes && <p className="mt-2 text-sm text-zinc-500">{typedOrder.notes}</p>}
      <AdminOrderTools order={{id:typedOrder.id,shipping_address:typedOrder.shipping_address,contact_phone:typedOrder.contact_phone,status:typedOrder.status,tracking_id:typedOrder.tracking_id,tracking_url:typedOrder.tracking_url,payment_method:typedOrder.payment_method,total:typedOrder.total}}/>
      <div className="mt-6 flex items-center gap-3">
        <form action={updateOrderStatus} className="flex items-center gap-2">
          <input type="hidden" name="id" value={typedOrder.id} />
          <select
            name="status"
            defaultValue={typedOrder.status}
            className="input w-40"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">
            Update status
          </button>
        </form>
      </div>

      <form
        action={saveOrderTracking}
        className="mt-8 space-y-4 rounded-lg border border-zinc-200 p-5"
      >
        <input type="hidden" name="id" value={typedOrder.id} />
        <h2 className="text-sm font-semibold text-zinc-900">
          Delivery & tracking
        </h2>
        <p className="text-xs text-zinc-500">
          The customer sees these in My Orders.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="expected_delivery_date">
              Expected delivery date
            </label>
            <input
              id="expected_delivery_date"
              name="expected_delivery_date"
              type="date"
              defaultValue={typedOrder.expected_delivery_date ?? ""}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="courier_name">
              Courier
            </label>
            <input
              id="courier_name"
              name="courier_name"
              list="courier-options"
              maxLength={60}
              placeholder="e.g. DTDC"
              defaultValue={typedOrder.courier_name ?? ""}
              className="input"
            />
            <datalist id="courier-options">
              {COURIERS.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="tracking_id">
              Tracking ID
            </label>
            <input
              id="tracking_id"
              name="tracking_id"
              maxLength={100}
              placeholder="e.g. D12345678"
              defaultValue={typedOrder.tracking_id ?? ""}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="tracking_url">
              Tracking link (optional)
            </label>
            <input
              id="tracking_url"
              name="tracking_url"
              type="url"
              maxLength={500}
              placeholder="https://…"
              defaultValue={typedOrder.tracking_url ?? ""}
              className="input"
            />
          </div>
        </div>
        {(typedOrder.status === "confirmed" ||
          typedOrder.status === "paid") && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="mark_shipped" defaultChecked />
            Also mark the order as Shipped (when a tracking ID is filled in)
          </label>
        )}
        <button type="submit" className="btn-primary">
          Save delivery details
        </button>
      </form>

      <div className="mt-8 rounded-lg border border-zinc-200">
        <div className="divide-y divide-zinc-200">
          {((items ?? []) as OrderItem[]).map((item) => (
            <div key={item.id} className="flex justify-between p-4 text-sm">
              <span>
                {item.title}
                {item.variant_name ? ` (${item.variant_name})` : ""} ×{" "}
                {item.quantity}
              </span>
              <span>
                {formatPrice(
                  item.unit_price * item.quantity,
                  typedOrder.currency,
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t border-zinc-200 p-4 text-sm font-semibold">
          <span>Total</span>
          <span>{formatPrice(typedOrder.total, typedOrder.currency)}</span>
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Contact</h2>
          <p className="mt-1 text-sm text-zinc-600">
            {typedOrder.contact_email}
          </p>
          <p className="text-sm text-zinc-600">{typedOrder.contact_phone}</p>
          <h2 className="mt-4 text-sm font-semibold text-zinc-900">Payment</h2>
          <p className="mt-1 text-sm text-zinc-600">
            {typedOrder.payment_method === "cod"
              ? "Cash on Delivery — collect cash on delivery"
              : typedOrder.razorpay_payment_id ? "Online payment recorded (Razorpay)" : "Online payment not confirmed (Razorpay)"}
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Shipping address
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            {address.full_name}
            <br />
            {address.line1}
            {address.line2 ? `, ${address.line2}` : ""}
            <br />
            {address.city}, {address.state} {address.postal_code}
            <br />
            {address.country}
          </p>
        </div>
      </div>
    </div>
  );
}
