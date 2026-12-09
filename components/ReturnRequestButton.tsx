"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RETURN_REASONS } from "@/lib/returns";

export function ReturnRequestButton({
  orderItemId,
  deadlineLabel,
}: {
  orderItemId: string;
  deadlineLabel: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) {
      setError("Please choose a reason.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, reason, details }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error ?? "Could not send your request.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send your request.",
      );
      setSending(false);
    }
  }

  if (!open) {
    return (
      <div className="text-right">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-secondary text-xs"
        >
          Return item
        </button>
        <p className="mt-1 text-[11px] text-zinc-500">Until {deadlineLabel}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="mt-3 w-full space-y-3 rounded-md border border-zinc-200 bg-zinc-50 p-4"
    >
      <div>
        <label className="label" htmlFor={`reason-${orderItemId}`}>
          Why are you returning this?
        </label>
        <select
          id={`reason-${orderItemId}`}
          className="input"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        >
          <option value="">Choose a reason</option>
          {RETURN_REASONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`details-${orderItemId}`}>
          More details (optional)
        </label>
        <textarea
          id={`details-${orderItemId}`}
          rows={3}
          maxLength={1000}
          className="input"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          className="btn-primary text-sm"
          disabled={sending}
        >
          {sending ? "Sending…" : "Send return request"}
        </button>
        <button
          type="button"
          className="btn-secondary text-sm"
          onClick={() => setOpen(false)}
          disabled={sending}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
