export default function Loading() {
  return (
    <div aria-label="Loading page" aria-busy="true">
      <div className="card page-loading-hero" />
      <div className="stat-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="stat page-loading-block" key={item} />
        ))}
      </div>
    </div>
  );
}
