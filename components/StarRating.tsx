export function StarRating({
  rating,
  className = "text-base",
}: {
  rating: number;
  className?: string;
}) {
  const rounded = Math.round(rating);
  return (
    <span
      className={`${className} leading-none tracking-tight`}
      aria-label={`${rating.toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          aria-hidden
          className={i <= rounded ? "text-amber-400" : "text-zinc-300"}
        >
          ★
        </span>
      ))}
    </span>
  );
}
