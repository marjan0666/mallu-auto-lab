import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/format";
import {
  RETURN_STATUS_BADGE,
  RETURN_STATUS_LABELS,
  type ReturnRequest,
  type ReturnStatus,
} from "@/lib/returns";
import { updateReturnRequest } from "./actions";

type AdminReturnRow = ReturnRequest & {
  order_items: {
    title: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number;
    image_url: string | null;
  } | null;
  orders: {
    id: string;
    contact_email: string;
    contact_phone: string | null;
    payment_method: string;
    currency: string;
    delivered_at: string | null;
    shipping_address: { full_name?: string } | null;
  } | null;
};

const FILTERS: { value: ReturnStatus | "all"; label: string }[] = [
  { value: "requested", label: "New" },
  { value: "approved", label: "Approved" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

export default async function AdminReturnsPage({
  searchParams,
}: {
  searchParams: { status?: string };
}) {
  const filter = (FILTERS.find((f) => f.value === searchParams.status)?.value ??
    "requested") as ReturnStatus | "all";

  const supabase = createClient();
  let query = supabase
    .from("return_requests")
    .select(
      "*, order_items(title, variant_name, quantity, unit_price, image_url), orders(id, contact_email, contact_phone, payment_method, currency, delivered_at, shipping_address)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter !== "all") query = query.eq("status", filter);

  const { data } = await query;
  const rows = (data ?? []) as unknown as AdminReturnRow[];

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Returns</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Return requests from customers. Turn returns on/off and set the number
        of days in{" "}
        <Link href="/admin/settings" className="text-brand-600 hover:underline">
          Store settings
        </Link>
        , or per product in{" "}
        <Link href="/admin/products" className="text-brand-600 hover:underline">
          Products
        </Link>
        .
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/admin/returns?status=${f.value}`}
            className={`rounded-full px-3 py-1 text-sm ${
              filter === f.value
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {rows.map((row) => {
          const item = row.order_items;
          const order = row.orders;
          return (
            <article
              key={row.id}
              className="rounded-lg border border-zinc-200 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-zinc-100">
                    {item?.image_url && (
                      <Image
                        src={item.image_url}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">
                      {item?.title ?? "Item"}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {item?.variant_name ? `${item.variant_name} · ` : ""}Qty{" "}
                      {item?.quantity ?? "?"}
                      {item && order
                        ? ` · ${formatPrice(item.unit_price * item.quantity, order.currency)}`
                        : ""}
                    </p>
                    {order && (
                      <p className="mt-1 text-xs text-zinc-500">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-brand-600 hover:underline"
                        >
                          Order #{order.id.slice(0, 8).toUpperCase()}
                        </Link>{" "}
                        · {order.shipping_address?.full_name ?? ""} ·{" "}
                        {order.contact_email}
                        {order.contact_phone
                          ? ` · ${order.contact_phone}`
                          : ""}{" "}
                        ·{" "}
                        {order.payment_method === "cod" ? "COD" : "Paid online"}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-semibold ${RETURN_STATUS_BADGE[row.status]}`}
                  >
                    {RETURN_STATUS_LABELS[row.status]}
                  </span>
                  <p className="mt-1 text-xs text-zinc-400">
                    Requested{" "}
                    {new Date(row.created_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-md bg-zinc-50 p-3 text-sm">
                <p>
                  <span className="font-medium">Reason:</span> {row.reason}
                </p>
                {row.details && (
                  <p className="mt-1 whitespace-pre-line text-zinc-600">
                    {row.details}
                  </p>
                )}
              </div>

              <form
                action={updateReturnRequest}
                className="mt-4 flex flex-wrap items-end gap-3"
              >
                <input type="hidden" name="id" value={row.id} />
                <div className="min-w-[14rem] flex-1">
                  <label className="label" htmlFor={`note-${row.id}`}>
                    Note to customer (optional)
                  </label>
                  <input
                    id={`note-${row.id}`}
                    name="admin_note"
                    defaultValue={row.admin_note ?? ""}
                    maxLength={500}
                    placeholder="e.g. Our courier will pick it up on Monday"
                    className="input"
                  />
                </div>
                {row.status !== "approved" && (
                  <button
                    type="submit"
                    name="status"
                    value="approved"
                    className="btn-primary"
                  >
                    Approve
                  </button>
                )}
                {row.status !== "completed" && (
                  <button
                    type="submit"
                    name="status"
                    value="completed"
                    className="btn-secondary"
                  >
                    Mark completed
                  </button>
                )}
                {row.status !== "rejected" && (
                  <button
                    type="submit"
                    name="status"
                    value="rejected"
                    className="btn-secondary text-red-600"
                  >
                    Reject
                  </button>
                )}
              </form>
            </article>
          );
        })}
        {rows.length === 0 && (
          <p className="rounded-lg border border-zinc-200 p-5 text-sm text-zinc-500">
            No return requests here.
          </p>
        )}
      </div>
    </div>
  );
}
