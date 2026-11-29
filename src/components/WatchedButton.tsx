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

  async function markWatched() {
    if (busy || watched) return;
    setBusy(true);
    try {
      const res = await fetch("/api/videos/watched", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId }),
      });
      if (res.ok) {
        setWatched(true);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className="btn small ghost"
      type="button"
      disabled={busy || watched}
      onClick={markWatched}
    >
      {watched ? "✓ Watched" : "Mark as watched"}
    </button>
  );
}
