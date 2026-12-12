"use client";
import { useEffect, useState } from "react";
import { useWishlist } from "@/lib/wishlist-store";

export function WishlistButton({ slug, compact = false }: { slug: string; compact?: boolean }) {
  const [ready, setReady] = useState(false);
  const saved = useWishlist((state) => state.slugs.includes(slug));
  const toggle = useWishlist((state) => state.toggle);
  useEffect(() => setReady(true), []);
  return <button type="button" aria-pressed={ready && saved} aria-label={ready && saved ? "Remove from wishlist" : "Save to wishlist"} onClick={() => toggle(slug)}
    className={compact ? "absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-xl shadow-sm" : "rounded-lg border border-zinc-200 px-4 py-3 text-sm font-medium hover:bg-zinc-50"}>
    <span aria-hidden className={ready && saved ? "text-red-600" : "text-zinc-700"}>{ready && saved ? "♥" : "♡"}</span>{!compact && (ready && saved ? " Saved" : " Wishlist")}
  </button>;
}
