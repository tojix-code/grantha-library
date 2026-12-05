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
    setDone(true);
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
        setDone(false);
        setMessage(data.error ?? "Could not save. Please try again.");
        return;
      }
      setMessage("Saved. This chapter is marked as read.");
      router.refresh();
    } catch {
      setDone(false);
      setMessage("Could not save this chapter. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button
        className="btn amber"
        type="button"
        aria-pressed={done}
        disabled={busy || done}
        onClick={markRead}
      >
        {busy ? "Saving…" : done ? "✓ Chapter read" : "Mark this chapter as read"}
      </button>
      {message && <p className="success small">{message}</p>}
    </div>
  );
}
