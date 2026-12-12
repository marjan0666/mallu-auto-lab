import { notFound } from "next/navigation";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { createClient } from "@/lib/supabase/server";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductReviews } from "@/components/ProductReviews";
import { formatPrice } from "@/lib/format";
import { isCodEnabled } from "@/lib/settings";
import Link from "next/link";
import type { Product, ProductVariant } from "@/lib/types";

export const revalidate = 60;

export default async function ProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("slug", params.slug)
    .eq("is_active", true)
    .single();

  if (!product) notFound();

  const { data: variants } = await supabase
    .from("product_variants")
    .select("*")
    .eq("product_id", product.id)
    .order("sort_order");

  const typedProduct = product as Product;
  const codAvailable = typedProduct.cod_enabled !== false && await isCodEnabled(supabase);
  const typedVariants = (variants ?? []) as ProductVariant[];
  const onSale =
    typedProduct.compare_at_price &&
    typedProduct.compare_at_price > typedProduct.price;

  return (
    <>
      <div className="container-page grid gap-10 py-12 lg:grid-cols-2">
        <ProductImageGallery
          key={typedProduct.id}
          images={typedProduct.images}
          title={typedProduct.title}
        />

        <div>
          <h1 className="text-2xl font-bold text-zinc-900">
            {typedProduct.title}
          </h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-xl font-semibold text-zinc-900">
              {formatPrice(typedProduct.price)}
            </span>
            {onSale && (
              <span className="text-sm text-zinc-400 line-through">
                {formatPrice(typedProduct.compare_at_price!)}
              </span>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
            <span className="rounded-full bg-green-50 px-3 py-1 text-green-800">Free delivery</span>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700">{codAvailable ? "Cash on Delivery available" : "Online payment only"}</span>
          </div>
          {typedProduct.description && (
            <p className="mt-4 whitespace-pre-line text-sm text-zinc-600">
              {typedProduct.description}
            </p>
          )}

          <div className="mt-6">
            <AddToCartButton product={typedProduct} variants={typedVariants} />
          </div>
          <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600 space-y-2">
            <p>Secure online checkout with Razorpay. Guest checkout available.</p>
            <p><Link href="/policies/shipping-policy" className="underline">Shipping information</Link> · <Link href="/policies/refund-policy" className="underline">Return policy</Link> · <Link href="/policies/contact-us" className="underline">Need help?</Link></p>
          </div>
        </div>
      </div>
      <ProductReviews productId={typedProduct.id} />
    </>
  );
}
