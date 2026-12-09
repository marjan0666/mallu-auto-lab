import { createClient } from "@/lib/supabase/server";
import { StarRating } from "@/components/StarRating";
import { ReviewForm } from "@/components/ReviewForm";

interface ReviewRow {
  id: string;
  name: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

// Approved customer reviews for one product, plus the "write a review" form.
export async function ProductReviews({ productId }: { productId: string }) {
  const supabase = createClient();
  const { data } = await supabase
    .from("product_reviews")
    .select("id, name, rating, comment, created_at")
    .eq("product_id", productId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .limit(50);

  const reviews = (data ?? []) as ReviewRow[];
  const average = reviews.length
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  return (
    <section className="container-page border-t border-zinc-200 py-12">
      <h2 className="text-xl font-bold text-zinc-900">Customer reviews</h2>
      {reviews.length > 0 ? (
        <div className="mt-2 flex items-center gap-2 text-sm text-zinc-600">
          <span className="text-2xl font-bold text-zinc-900">
            {average.toFixed(1)}
          </span>
          <StarRating rating={average} className="text-xl" />
          <span>
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </span>
        </div>
      ) : (
        <p className="mt-2 text-sm text-zinc-500">
          No reviews yet. Be the first to review this product.
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded-lg border border-zinc-200 p-5"
            >
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm font-semibold text-zinc-900">
                  {review.name}
                </p>
                <p className="text-xs text-zinc-500">
                  {new Date(review.created_at).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="mt-2">
                <StarRating rating={review.rating} />
              </div>
              {review.comment && (
                <p className="mt-2 whitespace-pre-line text-sm text-zinc-600">
                  {review.comment}
                </p>
              )}
            </article>
          ))}
        </div>

        <ReviewForm productId={productId} />
      </div>
    </section>
  );
}
