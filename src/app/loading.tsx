/* Skeleton shown while a page loads, so navigation never shows a
   blank page. It mirrors the library layout: a title, a search bar,
   and a grid of book cards. */

export default function Loading() {
  return (
    <div>
      <div className="skeleton" style={{ width: 160, height: 32 }} />
      <div className="skeleton" style={{ width: 260, height: 16, marginTop: 10 }} />
      <div
        className="skeleton"
        style={{ width: "100%", height: 84, marginTop: 18 }}
      />
      <div className="grid grid-2" style={{ marginTop: 18 }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton-card">
            <div style={{ display: "flex", gap: 16 }}>
              <div
                className="skeleton"
                style={{ width: 128, height: 192, flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="skeleton"
                  style={{ width: "70%", height: 16 }}
                />
                <div
                  className="skeleton"
                  style={{ width: "45%", height: 14, marginTop: 10 }}
                />
                <div
                  className="skeleton"
                  style={{ width: "90%", height: 14, marginTop: 10 }}
                />
                <div
                  className="skeleton"
                  style={{ width: 110, height: 34, marginTop: 18 }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
