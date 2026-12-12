import type { Metadata } from "next";
import { cache } from "react";
import { DeliveryPinChecker } from "@/components/DeliveryPinChecker";
import { DELIVERY_PIN_KEY } from "@/lib/delivery-pins";
import { ProductGrid } from "@/components/ProductGrid";
import { notFound } from "next/navigation";
import { ProductImageGallery } from "@/components/ProductImageGallery";
import { createClient } from "@/lib/supabase/server";
import { AddToCartButton } from "@/components/AddToCartButton";
import { ProductReviews } from "@/components/ProductReviews";
import { isCodEnabled } from "@/lib/settings";
import Link from "next/link";
import type { Product, ProductVariant } from "@/lib/types";

export const revalidate = 60;

const fetchProduct = cache(async (slug: string) => {
  const { data } = await createClient().from("products").select("*").eq("slug", slug).eq("is_active", true).single();
  return data as Product | null;
});

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await fetchProduct(params.slug);
  if (!product) return { title: "Product | Mallu Auto Lab" };
  const title = `${product.title} | Mallu Auto Lab`;
  const description = (product.description ?? "").replace(/\s+/g, " ").trim().slice(0, 160) || "Shop at Mallu Auto Lab.";
  const image = (product.images as string[] | null)?.[0];
  return { title, description, openGraph: { title, description, ...(image ? { images: [image] } : {}) }, twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) } };
}

export default async function ProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createClient();

  const product = await fetchProduct(params.slug);

  if (!product) notFound();

  const [{ data: variants }, codEnabled, { data: pins }] = await Promise.all([
    supabase.from("product_variants").select("*").eq("product_id", product.id).order("sort_order"),
    isCodEnabled(supabase),
    supabase.from("site_content").select("value").eq("key", DELIVERY_PIN_KEY).maybeSingle(),
  ]);

  const typedProduct = product;
  const codAvailable = typedProduct.cod_enabled !== false && codEnabled;
  const typedVariants = (variants ?? []) as ProductVariant[];
  let relatedQuery = supabase.from("products").select("*").eq("is_active", true).neq("id", typedProduct.id);
  if (typedProduct.collection_id) relatedQuery = relatedQuery.eq("collection_id", typedProduct.collection_id);
  const { data: related } = await relatedQuery.order("created_at", { ascending: false }).limit(4);
  let recommendations = (related ?? []) as Product[];
  if (!recommendations.length && typedProduct.collection_id) {
    const { data: other } = await supabase.from("products").select("*").eq("is_active", true).neq("id", typedProduct.id).order("created_at", { ascending: false }).limit(4);
    recommendations = (other ?? []) as Product[];
  }

  return (
    <>
      <div className="container-page pt-5 text-xs font-medium text-zinc-500"><Link href="/" className="hover:underline">Home</Link> / <Link href="/shop" className="hover:underline">Shop</Link> / <span className="text-zinc-700">{typedProduct.title}</span></div>
      <div className="container-page grid gap-6 py-6 sm:gap-10 sm:py-10 lg:grid-cols-2">
        <ProductImageGallery
          key={typedProduct.id}
          images={typedProduct.images}
          title={typedProduct.title}
        />

        <div>
          <h1 className="text-2xl font-bold text-zinc-900">
            {typedProduct.title}
          </h1>
          <div className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
            <span className="rounded-full bg-green-50 px-3 py-1 text-green-800">Free delivery</span>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700">{codAvailable ? "Cash on Delivery available" : "Online payment only"}</span>
          </div>
          <div className="mt-5">
            <AddToCartButton key={typedProduct.id} product={typedProduct} variants={typedVariants} />
          </div>
          <div className="mt-5"><DeliveryPinChecker title={typedProduct.title} slug={typedProduct.slug} confirmedPins={Array.isArray(pins?.value) ? pins.value.filter((v: unknown): v is string => typeof v === "string") : []} codAvailable={codAvailable} /></div>
          {typedProduct.description && (
            <section className="mt-6 border-t border-zinc-200 pt-5">
              <h2 className="font-semibold text-zinc-900">Product details</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-600">{typedProduct.description}</p>
            </section>
          )}
          <div className="mt-5 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600 space-y-2">
            <p>Secure online checkout with Razorpay. Guest checkout available.</p>
            <p><Link href="/policies/shipping-policy" className="underline">Shipping information</Link> · <Link href="/policies/refund-policy" className="underline">Return policy</Link> · <Link href="/policies/contact-us" className="underline">Need help?</Link></p>
          </div>
        </div>
      </div>
      <ProductReviews productId={typedProduct.id} />
      {recommendations.length > 0 && <section className="container-page py-10">
        <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">You may also like</h2><Link href="/shop" className="text-sm font-medium text-brand-600">View all</Link></div>
        <ProductGrid products={recommendations} />
      </section>}
    </>
  );
}
