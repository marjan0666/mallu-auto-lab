"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VISITOR_KEY = "mal_visitor_id";

function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    // Storage blocked (private mode etc.): count the view without a stable ID.
    return crypto.randomUUID();
  }
}

const PING_MS = 30_000;

function send(body: Record<string, unknown>) {
  const json = JSON.stringify(body);
  if (navigator.sendBeacon) {
    navigator.sendBeacon(
      "/api/track",
      new Blob([json], { type: "application/json" }),
    );
  } else {
    fetch("/api/track", { method: "POST", body: json, keepalive: true }).catch(
      () => {},
    );
  }
}

// Records one page view per storefront navigation, and while the tab is
// visible sends a small "still here" ping every 30 seconds so the admin
// can see live visitors. Admin pages are skipped.
export function PageViewTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const visitorId = getVisitorId();
    send({
      type: "view",
      path: pathname,
      visitorId,
      referrer: document.referrer || null,
    });

    const ping = () => {
      if (document.visibilityState === "visible") {
        send({ type: "ping", path: pathname, visitorId });
      }
    };
    const timer = setInterval(ping, PING_MS);

    const onVisibility = () => {
      if (document.visibilityState === "visible") ping();
      else send({ type: "leave", path: pathname, visitorId });
    };
    const onLeave = () => send({ type: "leave", path: pathname, visitorId });

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onLeave);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onLeave);
    };
  }, [pathname]);

  return null;
}
