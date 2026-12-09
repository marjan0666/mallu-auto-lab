// Server-only: reads GOOGLE_PLACES_API_KEY. Import only from Server Components.
// Fetches the shop's rating and latest reviews from the Google Places API (New).
// Google returns at most 5 reviews, chosen by Google ("most relevant").
// Results are cached for 6 hours so product pages don't call Google on every visit.

export interface GoogleReview {
  authorName: string;
  authorUrl: string | null;
  authorPhoto: string | null;
  rating: number;
  text: string;
  relativeTime: string;
  reviewUrl: string | null;
}

export interface GoogleReviewsData {
  rating: number;
  totalReviews: number;
  mapsUrl: string | null;
  writeReviewUrl: string;
  reviews: GoogleReview[];
}

interface PlacesReview {
  rating?: number;
  text?: { text?: string };
  originalText?: { text?: string };
  relativePublishTimeDescription?: string;
  googleMapsUri?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
}

interface PlacesResponse {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: PlacesReview[];
}

export async function getGoogleReviews(): Promise<GoogleReviewsData | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!apiKey || !placeId) return null;

  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
        },
        next: { revalidate: 60 * 60 * 6 },
      },
    );

    if (!res.ok) {
      console.error(
        "Google reviews fetch failed:",
        res.status,
        await res.text(),
      );
      return null;
    }

    const data = (await res.json()) as PlacesResponse;

    return {
      rating: data.rating ?? 0,
      totalReviews: data.userRatingCount ?? 0,
      mapsUrl: data.googleMapsUri ?? null,
      writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
      reviews: (data.reviews ?? []).map((r) => ({
        authorName: r.authorAttribution?.displayName ?? "Google user",
        authorUrl: r.authorAttribution?.uri ?? null,
        authorPhoto: r.authorAttribution?.photoUri ?? null,
        rating: r.rating ?? 0,
        text: r.text?.text ?? r.originalText?.text ?? "",
        relativeTime: r.relativePublishTimeDescription ?? "",
        reviewUrl: r.googleMapsUri ?? null,
      })),
    };
  } catch (error) {
    console.error("Google reviews fetch error:", error);
    return null;
  }
}
