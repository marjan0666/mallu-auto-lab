// Only non-personal product and order data is sent to the browser Pixel.
export type PixelItem = { id: string; quantity: number; item_price: number };

export type PurchaseData = {
  orderId: string;
  value: number;
  currency: string;
  items: PixelItem[];
};

export function orderPurchase(
  order: { id: string; total: number; currency: string },
  items: { product_id: string | null; quantity: number; unit_price: number }[] | null | undefined,
): PurchaseData | null {
  if (!items?.length) return null;
  const value = Number(order.total);
  if (!Number.isFinite(value) || value < 0) return null;
  return {
    orderId: order.id,
    value,
    currency: order.currency,
    items: items.flatMap((item) =>
      item.product_id
        ? [{ id: item.product_id, quantity: item.quantity, item_price: Number(item.unit_price) }]
        : [],
    ),
  };
}
