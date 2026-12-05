"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export type PickRow = {
  id: string;
  note: string | null;
  book: { title: string; slug: string; language: string; classNum: number };
};

export type PickableBook = { slug: string; title: string; language: string; classNum: number };

export default function PicksManager({
  picks,
  books,
}: {
  picks: PickRow[];
  books: PickableBook[];
}) {
  const router = useRouter();
  const [bookSlug, setBookSlug] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function addPick(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const res = await fetch("/api/teacher/picks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookSlug, note }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not add the pick.");
      return;
    }
    setMessage("Book added to your picks.");
    setBookSlug("");
    setNote("");
    router.refresh();
  }

  async function removePick(pickId: string) {
    if (!confirm("Remove this book from your picks?")) return;
    const res = await fetch("/api/teacher/picks", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pickId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Could not remove the pick.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}

      <div className="card">
        <h2>My picks</h2>
        {picks.length === 0 ? (
          <p className="muted">No picks yet. Add a book below to recommend it to students.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Note</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {picks.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/library/${p.book.slug}`}>{p.book.title}</Link>
                    <div className="small muted">
                      {p.book.language} · Class {p.book.classNum}
                    </div>
                  </td>
                  <td>{p.note ?? "Not set"}</td>
                  <td>
                    <button className="btn small danger" type="button" onClick={() => removePick(p.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Add a pick</h2>
        <form onSubmit={addPick}>
          <label htmlFor="pick-book">Book</label>
          <select id="pick-book" className="input" value={bookSlug} onChange={(e) => setBookSlug(e.target.value)} required>
            <option value="">Choose an approved book…</option>
            {books.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.title} ({b.language}, Class {b.classNum})
              </option>
            ))}
          </select>
          <label htmlFor="pick-note">Why this book? (optional)</label>
          <input
            id="pick-note"
            className="input"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Best for the Class 8 Science exam"
          />
          <p style={{ marginTop: 16 }}>
            <button className="btn" type="submit" disabled={busy || books.length === 0}>
              {busy ? "Adding…" : "Add to my picks"}
            </button>
          </p>
          {books.length === 0 && (
            <p className="small muted">No approved books to pick yet.</p>
          )}
        </form>
      </div>
    </div>
  );
}
