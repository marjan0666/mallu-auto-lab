"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useWishlist } from "@/lib/wishlist-store";
import { createClient } from "@/lib/supabase/client";
import { ProductGrid } from "@/components/ProductGrid";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const slugs = useWishlist((state) => state.slugs);
  const [ready, setReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setLoaded(false); setError(false);
    if (!slugs.length) { setProducts([]); setLoaded(true); return; }
    createClient().from("products").select("*").eq("is_active", true).in("slug", slugs).then(({ data, error }) => {
      if (!active) return;
      setError(!!error); setProducts((data ?? []) as Product[]); setLoaded(true);
    });
    return () => { active = false; };
  }, [ready, slugs]);
  const visible = slugs.flatMap((slug) => products.filter((product) => product.slug === slug));
  return <div className="container-page min-h-[50vh] py-10">
    <h1 className="text-2xl font-bold">Your wishlist</h1>
    <p className="mt-2 text-sm text-zinc-600">Save favourites and come back anytime on this device.</p>
    {!ready || !loaded ? <p className="py-10 text-sm text-zinc-500">Loading your favourites…</p> : error ? <p className="py-10 text-sm text-red-700">Could not load products. Refresh the page to try again.</p> : visible.length ? <div className="mt-6"><ProductGrid products={visible} /></div> : <div className="py-16 text-center"><p className="text-zinc-600">No available products saved yet.</p><Link href="/shop" className="btn-primary mt-4">Explore products</Link></div>}
  </div>;
}
