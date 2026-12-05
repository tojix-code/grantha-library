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
  const [message, setMessage] = useState("");

  async function toggle() {
    if (busy) return;
    const previous = bookmarked;
    setBookmarked(!previous);
    setMessage("");
    setBusy(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookSlug }),
      });
      const data: { bookmarked?: unknown; error?: unknown } = await res.json();
      if (!res.ok || typeof data.bookmarked !== "boolean") {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not update this saved book."
        );
      }
      setBookmarked(data.bookmarked);
    } catch (error) {
      setBookmarked(previous);
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not update this saved book. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="btn ghost"
        type="button"
        aria-pressed={bookmarked}
        disabled={busy}
        onClick={toggle}
      >
        {bookmarked ? "★ Saved" : "☆ Save this book"}
      </button>
      {message && <span className="error small" role="alert">{message}</span>}
    </>
  );
}
