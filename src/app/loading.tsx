/* Simple skeleton shown while a page loads, so navigation never shows
   a blank page. The library has its own card-shaped skeleton in
   app/library/loading.tsx. */

export default function Loading() {
  return (
    <div>
      <div className="skeleton" style={{ width: 200, height: 32 }} />
      <div className="skeleton" style={{ width: 300, height: 16, marginTop: 12 }} />
      <div className="skeleton-card" style={{ marginTop: 20 }}>
        <div className="skeleton" style={{ width: "60%", height: 18 }} />
        <div className="skeleton" style={{ width: "90%", height: 14, marginTop: 12 }} />
        <div className="skeleton" style={{ width: "80%", height: 14, marginTop: 8 }} />
        <div className="skeleton" style={{ width: 130, height: 36, marginTop: 18 }} />
      </div>
      <div className="skeleton-card" style={{ marginTop: 16 }}>
        <div className="skeleton" style={{ width: "45%", height: 18 }} />
        <div className="skeleton" style={{ width: "85%", height: 14, marginTop: 12 }} />
        <div className="skeleton" style={{ width: "70%", height: 14, marginTop: 8 }} />
      </div>
    </div>
  );
}
