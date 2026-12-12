"use client";

import { useState } from "react";

export function ReviewForm({ productId, verifiedEnabled = false }: { productId: string; verifiedEnabled?: boolean }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [verified, setVerified] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || rating === 0) {
      setError("Please add your name and a star rating.");
      return;
    }
    setStatus("sending");
    setError(null);
    try {
      const form = new FormData();
      form.set("productId", productId); form.set("name", name); form.set("rating", String(rating)); form.set("comment", comment); form.set("website", website); form.set("verified", String(verified));
      if (photo && verified) form.set("photo", photo);
      const res = await fetch("/api/reviews", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not save your review.");
      setStatus("done");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof Error ? err.message : "Could not save your review.",
      );
    }
  }

  if (status === "done") {
    return (
      <div className="h-fit rounded-lg border border-zinc-200 p-6 text-sm">
        <p className="font-semibold text-zinc-900">
          Thank you for your review!
        </p>
        <p className="mt-1 text-zinc-500">
          It will appear here after we check it.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="h-fit space-y-4 rounded-lg border border-zinc-200 p-6"
    >
      <h3 className="text-base font-semibold text-zinc-900">Write a review</h3>

      <div>
        <span className="label">Your rating</span>
        <div className="flex gap-1 text-2xl" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              aria-label={`${star} star${star > 1 ? "s" : ""}`}
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              className={
                (hover || rating) >= star ? "text-amber-400" : "text-zinc-300"
              }
            >
              ★
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="review-name">
          Your name
        </label>
        <input
          id="review-name"
          className="input"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div>
        <label className="label" htmlFor="review-comment">
          Your review (optional)
        </label>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={1000}
          className="input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      {verifiedEnabled && <div className="space-y-3 rounded-md border border-zinc-200 p-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={verified} onChange={(e) => { setVerified(e.target.checked); if (!e.target.checked) setPhoto(null); }} /> Verify my purchase</label>
        <p className="text-xs text-zinc-600">Sign in with the account linked to a delivered order. Verified buyers can add one product photo; all reviews are moderated.</p>
        {verified && <div><label htmlFor="review-photo" className="label">Product photo (optional)</label><input id="review-photo" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-xs" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /><p className="mt-1 text-xs text-zinc-500">JPG, PNG or WebP, max 2 MB. Upload only photos you own and are willing to publish.</p></div>}
      </div>}
      {/* Honeypot field, hidden from people */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden
      />

      {error && <p className="text-xs text-red-600">{error}</p>}

      <button
        type="submit"
        className="btn-primary w-full"
        disabled={status === "sending"}
      >
        {status === "sending" ? "Sending…" : "Submit review"}
      </button>
    </form>
  );
}
