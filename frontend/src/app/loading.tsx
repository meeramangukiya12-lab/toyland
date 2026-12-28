export default function Loading() {
  return (
    <div className="container">
      <div className="page-loading" role="status" aria-label="Loading">
        <span className="loader-emoji">🧸</span>
        <span className="loader-dots">
          <span />
          <span />
          <span />
        </span>
      </div>
    </div>
  );
}
