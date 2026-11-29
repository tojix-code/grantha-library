"use client";

import { useState } from "react";

export default function BookmarkButton({
  bookSlug,
  initialBookmarked,
}: {
  bookSlug: string;
  initialBookmarked: boolean;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookSlug }),
      });
      const data = await res.json();
      if (res.ok) setBookmarked(Boolean(data.bookmarked));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className="btn ghost" type="button" disabled={busy} onClick={toggle}>
      {bookmarked ? "★ Saved" : "☆ Save this book"}
    </button>
  );
}
