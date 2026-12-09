"use client";

import { useState } from "react";

export function ReviewForm({ productId }: { productId: string }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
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
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, name, rating, comment, website }),
      });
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
