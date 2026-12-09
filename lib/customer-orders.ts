// Server-only: uses the service-role client. Import only from Server Components.
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Order, OrderItem } from "@/lib/types";

export type CustomerOrder = Order & { order_items: OrderItem[] };

const ORDER_SELECT = "*, order_items(*)";

// Exact, case-insensitive email for an ILIKE match: escape the LIKE wildcards.
function exactEmailPattern(email: string) {
  return email.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// Guest orders count as the customer's only once their email is verified.
function verifiedEmail(user: User): string | null {
  return user.email && user.email_confirmed_at ? user.email : null;
}

// Orders that belong to this customer: placed while signed in (user_id), plus
// guest orders placed with the same verified email. Abandoned unpaid online
// checkouts ("pending") are left out.
export async function getCustomerOrders(user: User): Promise<CustomerOrder[]> {
  const admin = createAdminClient();
  const email = verifiedEmail(user);

  const [own, guest] = await Promise.all([
    admin
      .from("orders")
      .select(ORDER_SELECT)
      .eq("user_id", user.id)
      .neq("status", "pending"),
    email
      ? admin
          .from("orders")
          .select(ORDER_SELECT)
          .is("user_id", null)
          .ilike("contact_email", exactEmailPattern(email))
          .neq("status", "pending")
      : Promise.resolve({ data: [] as CustomerOrder[] }),
  ]);

  const orders = [
    ...((own.data ?? []) as CustomerOrder[]),
    ...((guest.data ?? []) as CustomerOrder[]),
  ];
  return orders.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getCustomerOrder(
  user: User,
  orderId: string,
): Promise<CustomerOrder | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;

  const { data } = await createAdminClient()
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .maybeSingle();
  const order = data as CustomerOrder | null;
  if (!order) return null;

  const email = verifiedEmail(user);
  const isOwner =
    order.user_id === user.id ||
    (order.user_id === null &&
      !!email &&
      order.contact_email.toLowerCase() === email.toLowerCase());

  return isOwner ? order : null;
}
