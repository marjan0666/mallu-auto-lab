import type { PixelItem, PurchaseData } from "@/lib/meta-pixel-data";

const PIXEL_ID = "29484151224589199";
type PixelFunction = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: (...args: unknown[]) => void;
  loaded: boolean;
  version: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: PixelFunction;
    _fbq?: PixelFunction;
  }
}

let initialized = false;
let lastPagePath: string | null = null;
const purchases = new Set<string>();

// Do not explicitly track admin, authentication or private order/account pages.
function isStorefront(path: string) {
  return !["/admin", "/account", "/auth", "/login", "/signup",
    "/forgot-password", "/reset-password", "/checkout/success"].some(
    (prefix) => path === prefix || path.startsWith(prefix + "/"),
  );
}

function isProduction() {
  return typeof window !== "undefined" &&
    ["malluautolab.com", "www.malluautolab.com"].includes(window.location.hostname);
}

function initPixel() {
  if (!window.fbq) {
    const fbq = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
      else fbq.queue.push(args);
    } as PixelFunction;
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.push = fbq;
    // Next.js navigation is tracked explicitly rather than by the Pixel history hook.
    fbq.disablePushState = true;
    window.fbq = fbq;
    window._fbq = fbq;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  if (!initialized) {
    // Disable automatic click/metadata collection: use explicit commerce events.
    window.fbq("set", "autoConfig", false, PIXEL_ID);
    window.fbq("init", PIXEL_ID);
    initialized = true;
  }
  return window.fbq;
}

export function trackMetaPageView(path: string) {
  if (!isStorefront(path)) {
    lastPagePath = null;
    return;
  }
  if (lastPagePath === path || !isProduction()) return;
  try {
    initPixel()("track", "PageView");
    lastPagePath = path;
  } catch {
    // Tracking must never interrupt the storefront.
  }
}

export function pixelItems(items: PixelItem[], value?: number, currency = "INR") {
  return {
    content_type: "product",
    content_ids: [...new Set(items.map((item) => item.id))],
    contents: items,
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    value: value ?? items.reduce((sum, item) => sum + item.item_price * item.quantity, 0),
    currency,
  };
}

export function trackMetaEvent(
  event: "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase",
  data: ReturnType<typeof pixelItems>,
  eventID?: string,
): boolean {
  if (!isProduction() || !isStorefront(window.location.pathname)) return false;
  try {
    trackMetaPageView(window.location.pathname);
    const fbq = initPixel();
    if (eventID) fbq("track", event, data, { eventID });
    else fbq("track", event, data);
    return true;
  } catch {
    return false;
  }
}

export function trackPurchase(purchase: PurchaseData | null | undefined) {
  if (!purchase || !isProduction() || !purchase.orderId ||
      !Array.isArray(purchase.items) || !Number.isFinite(purchase.value) ||
      purchase.value < 0 || purchase.currency !== "INR") return;
  const eventID = "purchase:" + purchase.orderId;
  const key = "mal_meta_" + eventID;
  if (purchases.has(eventID)) return;
  try {
    if (window.localStorage.getItem(key)) return;
  } catch {
    // Keep in-memory deduplication if browser storage is unavailable.
  }
  if (trackMetaEvent("Purchase", pixelItems(purchase.items, purchase.value, purchase.currency), eventID)) {
    purchases.add(eventID);
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // The event has already been queued.
    }
  }
}
