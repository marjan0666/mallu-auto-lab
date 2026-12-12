"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

type Wishlist = { slugs: string[]; toggle: (slug: string) => void; remove: (slug: string) => void };
export const useWishlist = create<Wishlist>()(persist((set) => ({
  slugs: [],
  toggle: (slug) => set((state) => ({ slugs: state.slugs.includes(slug) ? state.slugs.filter((item) => item !== slug) : [slug, ...state.slugs].slice(0, 100) })),
  remove: (slug) => set((state) => ({ slugs: state.slugs.filter((item) => item !== slug) })),
}), { name: "mallu-wishlist-v1" }));
