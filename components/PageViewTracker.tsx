
"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const VISITOR_KEY = "mal_visitor_id";
const PIXEL_ID = "29484151224589199";

type MetaPixelFunction = {
  (...args: (string | number)[]): void;
  callMethod?: (...args: (string | number)[]) => void;
  queue: (string | number)[][];
  push: (...args: (string | number)[]) => void;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: MetaPixelFunction;
    _fbq?: MetaPixelFunction;
    __malluMetaPixelInitialized?: boolean;
  }
}

function initMetaPixel() {
  if (!window.fbq) {
    const fbq = function (...args: (string | number)[]) {
      if (fbq.callMethod) {
        fbq.callMethod(...args);
      } else {
        fbq.queue.push(args);
      }
    } as MetaPixelFunction;

    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;

    window.fbq = fbq;
    window._fbq = fbq;

    const script = document.createElement("script");
    script.async = true;
    script.src =
      "https://connect.facebook.net/en_US/fbevents.js";

    document.head.appendChild(script);
  }

  if (!window.__malluMetaPixelInitialized) {
    window.fbq?.("init", PIXEL_ID);
    window.__malluMetaPixelInitialized = true;
  }
}

function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }

    return id;
  } catch {
    return crypto.randomUUID();
  }
}

const PING_MS = 30_000;

function send(body: Record<string, unknown>) {
  const json = JSON.stringify(body);

  if (navigator.sendBeacon) {
    navigator.sendBeacon(
      "/api/track",
      new Blob([json], { type: "application/json" })
    );
  } else {
    fetch("/api/track", {
      method: "POST",
      body: json,
      keepalive: true,
    }).catch(() => {});
  }
}

export function PageViewTracker() {
  const pathname = usePathname();
  const lastPixelPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    // Initialize Meta Pixel
    initMetaPixel();

    // Track one PageView per storefront navigation
    if (lastPixelPath.current !== pathname) {
      window.fbq?.("track", "PageView");
      lastPixelPath.current = pathname;
    }

    // Existing visitor tracking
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
      if (document.visibilityState === "visible") {
        ping();
      } else {
        send({ type: "leave", path: pathname, visitorId });
      }
    };

    const onLeave = () =>
      send({ type: "leave", path: pathname, visitorId });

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

