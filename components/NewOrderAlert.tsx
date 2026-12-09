"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/format";

interface RecentOrder {
  id: string;
  total: number;
  currency: string;
  paymentMethod: string;
  createdAt: string;
  customerName: string | null;
}

const POLL_MS = 20_000;
const SEEN_KEY = "mal_admin_seen_orders";
const SOUND_KEY = "mal_admin_order_sound";

function loadSeen(): Set<string> | null {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : null;
  } catch {
    return null;
  }
}

function saveSeen(ids: Set<string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...ids].slice(-300)));
  } catch {
    // storage full or blocked: alerts still work for this tab
  }
}

// A short "ding-ding" made with the Web Audio API (no sound file needed).
function playChime(ctx: AudioContext) {
  const notes = [
    { freq: 880, at: 0 },
    { freq: 1320, at: 0.18 },
    { freq: 880, at: 0.6 },
    { freq: 1320, at: 0.78 },
  ];
  for (const { freq, at } of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const start = ctx.currentTime + at;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.4);
  }
}

// Shown on every admin page: checks for new orders every 20 seconds and
// plays a sound + shows a pop-up when one arrives.
export function NewOrderAlert() {
  const router = useRouter();
  const [soundOn, setSoundOn] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [alerts, setAlerts] = useState<RecentOrder[]>([]);
  const audioRef = useRef<AudioContext | null>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const soundOnRef = useRef(true);
  const baseTitleRef = useRef<string>("");

  // Load the saved sound preference.
  useEffect(() => {
    const saved = localStorage.getItem(SOUND_KEY);
    const on = saved !== "off";
    setSoundOn(on);
    soundOnRef.current = on;
  }, []);

  // Browsers only allow sound after the user interacts with the page,
  // so unlock audio on the first click/key press anywhere.
  useEffect(() => {
    function unlock() {
      if (!audioRef.current) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return;
        audioRef.current = new Ctor();
      }
      audioRef.current.resume().then(() => setUnlocked(true));
    }
    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, []);

  // Show the number of unseen new orders in the browser tab title.
  useEffect(() => {
    if (!baseTitleRef.current)
      baseTitleRef.current = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = alerts.length
      ? `(${alerts.length}) New order! · ${baseTitleRef.current}`
      : baseTitleRef.current;
  }, [alerts.length]);

  const check = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/recent-orders", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const { orders } = (await res.json()) as { orders: RecentOrder[] };

      // First run in this browser: remember what's already there, no alert.
      if (!seenRef.current) {
        seenRef.current = loadSeen() ?? new Set(orders.map((o) => o.id));
        saveSeen(seenRef.current);
      }

      const fresh = orders.filter((o) => !seenRef.current!.has(o.id));
      if (fresh.length === 0) return;

      fresh.forEach((o) => seenRef.current!.add(o.id));
      saveSeen(seenRef.current);
      setAlerts((prev) => [...fresh, ...prev].slice(0, 5));

      if (soundOnRef.current && audioRef.current?.state === "running") {
        playChime(audioRef.current);
      }
      router.refresh();
    } catch {
      // network hiccup: try again next round
    }
  }, [router]);

  useEffect(() => {
    check();
    const timer = setInterval(check, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && check();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    soundOnRef.current = next;
    localStorage.setItem(SOUND_KEY, next ? "on" : "off");
  }

  function testSound() {
    if (audioRef.current) playChime(audioRef.current);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      {alerts.map((order) => (
        <div
          key={order.id}
          role="alert"
          className="w-full rounded-lg border border-green-200 bg-white p-4 shadow-lg ring-1 ring-green-100"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-green-700">🛍️ New order!</p>
              <p className="mt-1 text-sm text-zinc-900">
                #{order.id.slice(0, 8).toUpperCase()}
                {order.customerName ? ` · ${order.customerName}` : ""}
              </p>
              <p className="text-sm text-zinc-600">
                {formatPrice(order.total, order.currency)} ·{" "}
                {order.paymentMethod === "cod"
                  ? "Cash on Delivery"
                  : "Paid online"}
              </p>
            </div>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() =>
                setAlerts((prev) => prev.filter((a) => a.id !== order.id))
              }
              className="text-zinc-400 hover:text-zinc-700"
            >
              ✕
            </button>
          </div>
          <Link
            href={`/admin/orders/${order.id}`}
            onClick={() =>
              setAlerts((prev) => prev.filter((a) => a.id !== order.id))
            }
            className="btn-primary mt-3 w-full justify-center text-sm"
          >
            Open order
          </Link>
        </div>
      ))}

      <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs shadow">
        {soundOn && !unlocked ? (
          <span className="text-amber-700">
            🔇 Click anywhere to enable order sound
          </span>
        ) : (
          <button
            type="button"
            onClick={toggleSound}
            className="font-medium text-zinc-700"
          >
            {soundOn ? "🔔 Order sound ON" : "🔕 Order sound OFF"}
          </button>
        )}
        {soundOn && unlocked && (
          <button
            type="button"
            onClick={testSound}
            className="text-brand-600 hover:underline"
          >
            Test
          </button>
        )}
      </div>
    </div>
  );
}
