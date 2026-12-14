"use client";

import { useState } from "react";
import { toast } from "./Toaster";

export type ReaderNoteItem = {
  id: string;
  text: string;
  chapterIndex: number;
  createdAt: string;
};

export default function ReaderNotes({
  bookSlug,
  chapterIndex,
  initialNotes,
}: {
  bookSlug: string;
  chapterIndex: number;
  initialNotes: ReaderNoteItem[];
}) {
  const [notes, setNotes] = useState<ReaderNoteItem[]>(initialNotes);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookSlug, chapterIndex, text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save your note.");
        return;
      }
      setNotes((prev) => [data.note, ...prev]);
      setText("");
      toast("Note saved");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={submit}>
        <label htmlFor="margin-note">Add a margin note</label>
        <textarea
          id="margin-note"
          className="input"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a short note about this chapter…"
        />
        <p style={{ marginTop: 10 }}>
          <button className="btn small" type="submit" disabled={busy || !text.trim()}>
            {busy ? "Saving…" : "Save note"}
          </button>
        </p>
      </form>
      {error && <div className="error">{error}</div>}
      {notes.length === 0 ? (
        <p className="small muted">No notes for this chapter yet.</p>
      ) : (
        <ul style={{ paddingLeft: 18 }}>
          {notes.map((n) => (
            <li key={n.id} style={{ marginBottom: 8 }}>
              {n.text}
              <br />
              <span className="small muted">
                Chapter {n.chapterIndex + 1} ·{" "}
                {new Date(n.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
