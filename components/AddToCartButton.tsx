"use client";

import { useEffect, useRef, useState } from "react";
import { WishlistButton } from "@/components/WishlistButton";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/lib/cart-store";
import { pixelItems, trackMetaEvent } from "@/lib/meta-pixel";
import { formatPrice } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import type { Product, ProductVariant } from "@/lib/types";

export function AddToCartButton({
  product,
  variants,
}: {
  product: Product;
  variants: ProductVariant[];
}) {
  const [variantId, setVariantId] = useState<string | null>(
    variants.find((v) => v.is_available && v.stock > 0)?.id ?? variants[0]?.id ?? null
  );
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const addLine = useCartStore((s) => s.addLine);
  const router = useRouter();

  const selectedVariant = variants.find((v) => v.id === variantId) ?? null;
  const price = selectedVariant?.price_override ?? product.price;
  const stock = selectedVariant ? selectedVariant.stock : product.stock;
  const outOfStock = stock <= 0 || (selectedVariant && !selectedVariant.is_available);
  const lowStock = !outOfStock && stock <= LOW_STOCK_THRESHOLD;
  const comparePrice = product.compare_at_price;
  const saving = comparePrice != null && comparePrice > price ? comparePrice - price : 0;
  const supportNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const enquiry = `Hi Mallu Auto Lab! I am interested in ${product.title}${selectedVariant ? ` (Option: ${selectedVariant.name})` : ""}. Price: ${formatPrice(price)}. Quantity: ${quantity}. Please share more details. https://www.malluautolab.com/products/${product.slug}`;
  const [shared, setShared] = useState(false);
  async function shareProduct() {
    try {
      if (navigator.share) await navigator.share({ title: product.title, url: window.location.href });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(window.location.href); setShared(true); setTimeout(() => setShared(false), 2000); }
    } catch { /* Sharing can be cancelled without interrupting shopping. */ }
  }

  const viewedProduct = useRef<string | null>(null);
  useEffect(() => {
    if (viewedProduct.current === product.id) return;
    if (trackMetaEvent("ViewContent", pixelItems([
      { id: product.id, quantity: 1, item_price: product.price },
    ]))) viewedProduct.current = product.id;
  }, [product.id, product.price]);

  function handleAdd() {
    addLine({
      productId: product.id,
      variantId: selectedVariant?.id ?? null,
      title: product.title,
      variantName: selectedVariant?.name ?? null,
      price,
      image: product.images[0] ?? null,
      quantity,
      stock,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1500);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight text-zinc-900">{formatPrice(price)}</span>
        {saving > 0 && <><span className="text-sm text-zinc-500 line-through">{formatPrice(comparePrice!)}</span><span className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-800">Save {formatPrice(saving)}</span></>}
      </div>
      {variants.length > 0 && (
        <div>
          <label className="label">{variants.every((v) => /^\d+$/.test(v.name.trim())) ? "Size (IND)" : variants.every((v) => /^(black|white)$/i.test(v.name)) ? "Colour" : "Option"}</label>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={!v.is_available || v.stock <= 0}
                aria-pressed={variantId === v.id}
                onClick={() => { setVariantId(v.id); setQuantity(1); }}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                  variantId === v.id
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                }`}
              >
                {v.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        <label className="label mb-0">Qty</label>
        <div className="flex items-center rounded-md border border-zinc-300">
          <button
            type="button"
            className="px-3 py-1.5 text-sm"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span className="w-8 text-center text-sm">{quantity}</span>
          <button
            type="button"
            className="px-3 py-1.5 text-sm"
            onClick={() => setQuantity((q) => Math.min(stock || 1, q + 1))}
          >
            +
          </button>
        </div>
        {lowStock && (
          <span className="text-xs font-medium text-amber-600">
            Only {stock} left
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={!!outOfStock}
          onClick={handleAdd}
          className="btn-secondary order-2 min-h-12 flex-1 sm:order-1"
        >
          {outOfStock ? "Out of stock" : justAdded ? "Added ✓" : "Add to cart"}
        </button>
        <button
          type="button"
          disabled={!!outOfStock}
          onClick={() => {
            handleAdd();
            router.push("/cart");
          }}
          className="btn-primary order-1 min-h-12 flex-1 sm:order-2"
        >
          Buy now
        </button>
      </div>
      <div className="flex flex-wrap gap-3 text-sm">
        {supportNumber && <a href={`https://wa.me/${supportNumber}?text=${encodeURIComponent(enquiry)}`} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg border border-green-200 px-3 py-3 text-center font-semibold text-green-800 hover:bg-green-50">Ask on WhatsApp</a>}
        <WishlistButton slug={product.slug} />
        <button type="button" onClick={shareProduct} className="rounded-lg border border-zinc-200 px-4 py-3 font-medium text-zinc-700 hover:bg-zinc-50">{shared ? "Link copied" : "Share product"}</button>
      </div>
      <div data-mobile-buy className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-zinc-200 bg-white px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] sm:hidden" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
        <div className="min-w-0 flex-1"><p className="font-bold text-zinc-900">{formatPrice(price)}</p><p className="truncate text-xs text-zinc-500">{selectedVariant ? selectedVariant.name + " · " : ""}Qty {quantity}</p></div>
        <button type="button" disabled={!!outOfStock} onClick={() => { handleAdd(); router.push("/cart"); }} className="btn-primary min-w-[45%]">{outOfStock ? "Out of stock" : "Buy now"}</button>
      </div>
    </div>
  );
}
