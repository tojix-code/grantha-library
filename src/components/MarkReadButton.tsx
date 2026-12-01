"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MarkReadButton({
  bookSlug,
  chapterIndex,
  alreadyRead,
}: {
  bookSlug: string;
  chapterIndex: number;
  alreadyRead: boolean;
}) {
  const router = useRouter();
  const [done, setDone] = useState(alreadyRead);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function markRead() {
    if (busy || done) return;
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookSlug, chapterIndex }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Could not save. Please try again.");
        return;
      }
      setDone(true);
      setMessage("Saved — this chapter is marked as read.");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        className="btn amber"
        type="button"
        disabled={busy || done}
        onClick={markRead}
      >
        {busy ? "Saving…" : done ? "✓ Chapter read" : "Mark this chapter as read"}
      </button>
      {message && <p className="success small">{message}</p>}
    </div>
  );
}
