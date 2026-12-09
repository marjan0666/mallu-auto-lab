// Server-only: uses the service-role client. Import only from Server Components / route handlers.
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getReturnSettings,
  returnDeadline,
  type ReturnRequest,
} from "@/lib/returns";
import type { CustomerOrder } from "@/lib/customer-orders";

export type ItemReturnState =
  | { kind: "eligible"; deadline: Date }
  | { kind: "requested"; request: ReturnRequest }
  | { kind: "none" };

export interface OrderReturnInfo {
  deadline: Date | null;
  windowOpen: boolean;
  items: Record<string, ItemReturnState>;
}

// Works out, for each item in a customer's order, whether it can be returned now.
// Rules: store returns on, order delivered, today within the window from the
// delivery date, product's own returns switch on, and no request yet.
export async function getOrderReturnInfo(
  order: CustomerOrder,
): Promise<OrderReturnInfo> {
  const admin = createAdminClient();
  const settings = await getReturnSettings(admin);
  const deadline = returnDeadline(order, settings.windowDays);
  const windowOpen =
    settings.enabled && !!deadline && Date.now() <= deadline.getTime();

  const productIds = order.order_items
    .map((i) => i.product_id)
    .filter((id): id is string => !!id);

  const [{ data: requests }, { data: products }] = await Promise.all([
    admin.from("return_requests").select("*").eq("order_id", order.id),
    productIds.length
      ? admin
          .from("products")
          .select("id, returns_enabled")
          .in("id", productIds)
      : Promise.resolve({
          data: [] as { id: string; returns_enabled: boolean }[],
        }),
  ]);

  const requestByItem = new Map(
    ((requests ?? []) as ReturnRequest[]).map((r) => [r.order_item_id, r]),
  );
  const returnsAllowed = new Map(
    (products ?? []).map((p) => [p.id as string, p.returns_enabled !== false]),
  );

  const items: Record<string, ItemReturnState> = {};
  for (const item of order.order_items) {
    const request = requestByItem.get(item.id);
    if (request) {
      items[item.id] = { kind: "requested", request };
    } else if (
      windowOpen &&
      deadline &&
      item.product_id &&
      returnsAllowed.get(item.product_id) !== false
    ) {
      items[item.id] = { kind: "eligible", deadline };
    } else {
      items[item.id] = { kind: "none" };
    }
  }

  return { deadline, windowOpen, items };
}
