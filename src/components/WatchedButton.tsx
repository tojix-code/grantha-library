"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function WatchedButton({
  videoId,
  initialWatched,
}: {
  videoId: string;
  initialWatched: boolean;
}) {
  const router = useRouter();
  const [watched, setWatched] = useState(initialWatched);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function markWatched() {
    if (busy || watched) return;
    setWatched(true);
    setMessage("");
    setBusy(true);
    try {
      const res = await fetch("/api/videos/watched", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId }),
      });
      const data: { error?: unknown } = await res.json();
      if (!res.ok) {
        setWatched(false);
        setMessage(
          typeof data.error === "string"
            ? data.error
            : "Could not save this video. Please try again."
        );
        return;
      }
      router.refresh();
    } catch {
      setWatched(false);
      setMessage("Could not save this video. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="btn small ghost"
        type="button"
        aria-pressed={watched}
        disabled={busy || watched}
        onClick={markWatched}
      >
        {watched ? "✓ Watched" : "Mark as watched"}
      </button>
      {message && <span className="error small" role="alert">{message}</span>}
    </>
  );
}
