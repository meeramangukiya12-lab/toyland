export function Stars({ rating, size = 16 }: { rating: number; size?: number }) {
  const percent = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span className="stars" style={{ fontSize: size }} role="img" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      <span className="stars-empty" aria-hidden>
        ★★★★★
      </span>
      <span className="stars-full" style={{ width: `${percent}%` }} aria-hidden>
        ★★★★★
      </span>
    </span>
  );
}
