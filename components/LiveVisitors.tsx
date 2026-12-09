"use client";

import { useEffect, useState } from "react";

interface LiveData {
  total: number;
  pages: { path: string; visitors: number }[];
}

const REFRESH_MS = 10_000;

function pageLabel(path: string) {
  if (path === "/") return "Home";
  if (path === "/cart") return "Cart";
  if (path === "/checkout") return "Checkout";
  if (path.startsWith("/checkout/success")) return "Order placed";
  if (path.startsWith("/products/"))
    return `Product: ${decodeURIComponent(path.slice(10))}`;
  if (path.startsWith("/collections/"))
    return `Collection: ${decodeURIComponent(path.slice(13))}`;
  return path;
}

// Admin dashboard box: how many people are on the store right now, by page.
export function LiveVisitors() {
  const [data, setData] = useState<LiveData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/admin/live-visitors", {
          cache: "no-store",
        });
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error ?? "Could not load live visitors");
          return;
        }
        setData(json as LiveData);
        setError(null);
        setUpdatedAt(new Date());
      } catch {
        if (!cancelled) setError("Could not load live visitors");
      }
    }

    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="rounded-lg border border-zinc-200 p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-zinc-900">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500" />
          </span>
          Live visitors
        </h2>
        {updatedAt && (
          <span className="text-xs text-zinc-400">
            Updated{" "}
            {updatedAt.toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </span>
        )}
      </div>

      {error ? (
        <p className="mt-3 text-sm text-zinc-500">{error}</p>
      ) : !data ? (
        <p className="mt-3 text-sm text-zinc-500">Loading…</p>
      ) : (
        <>
          <p className="mt-3">
            <span className="text-4xl font-bold text-zinc-900">
              {data.total}
            </span>{" "}
            <span className="text-sm text-zinc-500">
              {data.total === 1 ? "person" : "people"} on the store right now
            </span>
          </p>
          {data.pages.length > 0 && (
            <ul className="mt-4 divide-y divide-zinc-100 text-sm">
              {data.pages.map((page) => (
                <li
                  key={page.path}
                  className="flex items-center justify-between gap-4 py-2"
                >
                  <span className="truncate text-zinc-700">
                    {pageLabel(page.path)}
                  </span>
                  <span className="shrink-0 font-semibold text-zinc-900">
                    {page.visitors}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p className="mt-3 text-xs text-zinc-400">
        Updates every 10 seconds. Admin pages aren&apos;t counted.
      </p>
    </div>
  );
}
