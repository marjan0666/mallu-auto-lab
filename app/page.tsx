import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { Hero } from "@/components/Hero";
import { CollectionCard } from "@/components/CollectionCard";
import { ProductGrid } from "@/components/ProductGrid";
import { GoogleReviews } from "@/components/GoogleReviews";
import type { Collection, HeroContent, Product } from "@/lib/types";

export const revalidate = 60;

async function getHomeData() {
  const supabase = createClient();

  const [
    { data: heroRow },
    { data: featuredSlugsRow },
    { data: featuredProducts },
  ] = await Promise.all([
    supabase.from("site_content").select("value").eq("key", "hero").single(),
    supabase
      .from("site_content")
      .select("value")
      .eq("key", "featured_collection_slugs")
      .single(),
    supabase
      .from("products")
      .select("*")
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const featuredSlugs = Array.isArray(featuredSlugsRow?.value) ? featuredSlugsRow.value as string[] : [];

  const { data: activeCollections } = await supabase
    .from("collections")
    .select("*")
    .eq("is_active", true)
    .order("sort_order");
  const preferredCollections = ((activeCollections ?? []) as Collection[]).filter((collection) =>
    featuredSlugs.includes(collection.slug));
  const collections = preferredCollections.length ? preferredCollections : (activeCollections ?? []);
  let products = featuredProducts ?? [];
  if (!products.length) {
    const { data: latest } = await supabase.from("products").select("*")
      .eq("is_active", true).order("created_at", { ascending: false }).limit(8);
    products = latest ?? [];
  }

  return {
    hero: heroRow?.value as HeroContent | undefined,
    collections: (collections ?? []) as Collection[],
    featuredProducts: products as Product[],
  };
}

export default async function HomePage() {
  const { hero, collections, featuredProducts } = await getHomeData();

  return (
    <div>
      {hero && <Hero hero={hero} />}
      <section aria-label="Shopping benefits" className="border-b border-zinc-200 bg-zinc-50">
        <div className="container-page grid grid-cols-2 gap-3 py-5 text-sm sm:grid-cols-4">
          {[["🚚", "Free delivery", "No extra shipping charge"], ["🔒", "Secure checkout", "Pay online with Razorpay"], ["📦", "Cash on Delivery", "On eligible products"], ["💬", "Here to help", "WhatsApp customer support"]].map(([icon, title, subtitle]) => (
            <div key={title} className="flex gap-2 rounded-lg bg-white p-3 sm:rounded-none sm:bg-transparent">
              <span aria-hidden className="text-xl">{icon}</span><div><p className="font-semibold">{title}</p><p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p></div>
            </div>
          ))}
        </div>
      </section>

      {collections.length > 0 && (
        <section className="container-page py-12">
          <h2 className="text-xl font-bold text-zinc-900">Shop by category</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </div>
        </section>
      )}

      <section className="container-page py-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-900">Featured products</h2>
          <Link href="/shop" className="text-sm font-medium text-brand-600">
            View all →
          </Link>
        </div>
        <div className="mt-6">
          <ProductGrid products={featuredProducts} />
        </div>
      </section>

      <GoogleReviews />
      <section className="container-page max-w-3xl py-12">
        <h2 className="text-2xl font-bold">Frequently asked questions</h2>
        <p className="mt-2 text-sm text-zinc-600">Everything you need to know before ordering.</p>
        <div className="mt-6 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {[
            ["Can I pay on delivery?", "Cash on Delivery is available on eligible products. You can see the available payment methods at checkout."],
            ["How much does shipping cost?", "Shipping is free. For estimated delivery times, see our shipping policy."],
            ["Do I need an account to order?", "No. You can checkout as a guest using your delivery details."],
            ["How can I get help with size, colour or an order?", "Contact us on WhatsApp using the chat button. If you have already ordered, include your order number."],
          ].map(([question, answer]) => (
            <details key={question} className="group p-4"><summary className="cursor-pointer font-medium text-zinc-900">{question}</summary><p className="mt-3 text-sm leading-relaxed text-zinc-600">{answer}</p></details>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-brand-600"><Link href="/policies/shipping-policy">Shipping policy</Link><Link href="/policies/refund-policy">Refund policy</Link><Link href="/policies/contact-us">Contact us</Link></div>
      </section>
    </div>
  );
}
