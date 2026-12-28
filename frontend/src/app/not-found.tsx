import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container">
      <div className="empty-state">
        <span className="empty-emoji wobble">🙈</span>
        <h1>Oops! This toy wandered off</h1>
        <p>We looked under the bed and behind the toy box, but couldn&apos;t find that page.</p>
        <div className="hero-actions center">
          <Link href="/" className="btn btn-primary">
            Back home
          </Link>
          <Link href="/shop" className="btn btn-outline">
            Browse toys
          </Link>
        </div>
      </div>
    </div>
  );
}
