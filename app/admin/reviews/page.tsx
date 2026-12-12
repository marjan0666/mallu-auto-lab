import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { StarRating } from "@/components/StarRating";
import { approveReview, deleteReview } from "./actions";

interface AdminReviewRow {
  id: string;
  name: string;
  rating: number;
  comment: string | null;
  is_approved: boolean;
  created_at: string;
  verified_purchase?: boolean;
  photo_path?: string | null;
  products: { title: string; slug: string } | null;
}

export default async function AdminReviewsPage() {
  const supabase = createClient();
  const enhanced = await supabase
    .from("product_reviews")
    .select(
      "id, name, rating, comment, is_approved, created_at, verified_purchase, photo_path, products(title, slug)",
    )
    .order("is_approved", { ascending: true })
    .order("created_at", { ascending: false })
    .limit(200);

  const fallback = enhanced.error ? await supabase.from("product_reviews").select("id, name, rating, comment, is_approved, created_at, products(title, slug)").order("is_approved", { ascending: true }).order("created_at", { ascending: false }).limit(200) : enhanced;
  const reviews = (fallback.data ?? []) as unknown as AdminReviewRow[];
  const pendingCount = reviews.filter((r) => !r.is_approved).length;

  return (
    <div>
      <h1 className="text-2xl font-bold text-zinc-900">Product reviews</h1>
      <p className="mt-1 text-sm text-zinc-500">
        {pendingCount} waiting for approval. Only approved reviews show on the
        product page.
      </p>

      <div className="mt-6 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
        {reviews.map((review) => (
          <div
            key={review.id}
            className="flex flex-wrap items-start justify-between gap-4 p-4"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span
                  className={`rounded px-2 py-0.5 text-xs font-semibold ${
                    review.is_approved
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {review.is_approved ? "Approved" : "Pending"}
                </span>
                <StarRating rating={review.rating} />
                {review.verified_purchase && <span className="rounded bg-green-50 px-2 py-1 text-xs font-semibold text-green-800">Verified purchase</span>}
                <span className="font-semibold text-zinc-900">
                  {review.name}
                </span>
                <span className="text-zinc-400">·</span>
                {review.products ? (
                  <Link
                    href={`/products/${review.products.slug}`}
                    className="text-zinc-600 hover:underline"
                  >
                    {review.products.title}
                  </Link>
                ) : (
                  <span className="text-zinc-400">Deleted product</span>
                )}
                <span className="text-xs text-zinc-400">
                  {new Date(review.created_at).toLocaleDateString("en-IN")}
                </span>
              </div>
              {review.photo_path && <a href={`/api/review-photo/${review.id}`} target="_blank" rel="noopener noreferrer" className="relative mt-3 block h-32 w-32 overflow-hidden rounded-lg border"><Image unoptimized src={`/api/review-photo/${review.id}`} alt="Review photo for moderation" fill sizes="128px" className="object-cover" /></a>}
              {review.comment && (
                <p className="mt-2 whitespace-pre-line text-sm text-zinc-600">
                  {review.comment}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <form action={approveReview}>
                <input type="hidden" name="id" value={review.id} />
                <input
                  type="hidden"
                  name="approved"
                  value={review.is_approved ? "false" : "true"}
                />
                <button
                  type="submit"
                  className={
                    review.is_approved ? "btn-secondary" : "btn-primary"
                  }
                >
                  {review.is_approved ? "Hide" : "Approve"}
                </button>
              </form>
              <form action={deleteReview}>
                <input type="hidden" name="id" value={review.id} />
                <button type="submit" className="btn-secondary text-red-600">
                  Delete
                </button>
              </form>
            </div>
          </div>
        ))}
        {reviews.length === 0 && (
          <p className="p-4 text-sm text-zinc-500">No reviews yet.</p>
        )}
      </div>
    </div>
  );
}
