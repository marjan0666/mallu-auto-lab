import Image from "next/image";
import { getGoogleReviews } from "@/lib/google-reviews";
import { StarRating } from "@/components/StarRating";

// Shop-wide Google reviews, shown under every product.
// Renders nothing if the API key / Place ID aren't set or Google is unreachable.
export async function GoogleReviews() {
  const data = await getGoogleReviews();
  if (!data) return null;

  return (
    <section className="container-page border-t border-zinc-200 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-900">
            What our customers say on Google
          </h2>
          <div className="mt-2 flex items-center gap-2 text-sm text-zinc-600">
            <span className="text-2xl font-bold text-zinc-900">
              {data.rating.toFixed(1)}
            </span>
            <StarRating rating={data.rating} className="text-xl" />
            {data.mapsUrl ? (
              <a
                href={data.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline"
              >
                {data.totalReviews} Google reviews
              </a>
            ) : (
              <span>{data.totalReviews} Google reviews</span>
            )}
          </div>
        </div>
        <a
          href={data.writeReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary"
        >
          Write a review on Google
        </a>
      </div>

      {data.reviews.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.reviews.map((review, index) => (
            <article
              key={`${review.authorName}-${index}`}
              className="rounded-lg border border-zinc-200 p-5"
            >
              <div className="flex items-center gap-3">
                {review.authorPhoto ? (
                  <Image
                    src={review.authorPhoto}
                    alt=""
                    width={36}
                    height={36}
                    className="h-9 w-9 rounded-full"
                  />
                ) : (
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-200 text-sm font-semibold text-zinc-600">
                    {review.authorName.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  {review.authorUrl ? (
                    <a
                      href={review.authorUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate text-sm font-semibold text-zinc-900 hover:underline"
                    >
                      {review.authorName}
                    </a>
                  ) : (
                    <p className="truncate text-sm font-semibold text-zinc-900">
                      {review.authorName}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500">{review.relativeTime}</p>
                </div>
              </div>
              <div className="mt-3">
                <StarRating rating={review.rating} />
              </div>
              {review.text && (
                <p className="mt-2 line-clamp-6 whitespace-pre-line text-sm text-zinc-600">
                  {review.text}
                </p>
              )}
              {review.reviewUrl && (
                <a
                  href={review.reviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs text-zinc-500 hover:underline"
                >
                  Read on Google
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      <p className="mt-4 text-xs text-zinc-400">Reviews from Google</p>
    </section>
  );
}
