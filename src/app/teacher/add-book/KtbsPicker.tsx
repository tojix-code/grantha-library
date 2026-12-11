"use client";

import { useEffect, useMemo, useState } from "react";

export type KtbsBook = {
  external_id: string;
  title: string;
  author: string;
  class_level: number;
  subject: string;
  category: string;
  language: string;
  language_code: string;
  source: string;
  source_url: string;
  pdf_url: string;
  academic_year: string;
};

/** Search the KTBS Kannada catalogue (57 books, Classes 6-10) and pick
 * one to import. The service filters by class only, so subject and
 * title are filtered here in the browser. A KTBS book is one whole PDF,
 * not chapters, so it imports as a single-chapter book. */
export default function KtbsPicker({
  onSelect,
  selectedId,
}: {
  onSelect: (book: KtbsBook) => void;
  selectedId?: string | null;
}) {
  const [classNum, setClassNum] = useState(8);
  const [subject, setSubject] = useState("");
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<KtbsBook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetch(`/api/ktbs/books?class=${classNum}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Could not load KTBS books.");
        return data.books as KtbsBook[];
      })
      .then((list) => {
        if (!cancelled) setBooks(list);
      })
      .catch((e: Error) => {
        if (!cancelled) {
          setBooks([]);
          setError(e.message || "Could not load KTBS books.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [classNum]);

  const subjects = useMemo(
    () => [...new Set(books.map((b) => b.subject))].sort(),
    [books]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter(
      (b) =>
        (!subject || b.subject === subject) &&
        (!q || b.title.toLowerCase().includes(q))
    );
  }, [books, subject, query]);

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div>
          <label htmlFor="ktbs-class">Class</label>
          <select
            id="ktbs-class"
            className="input"
            value={classNum}
            onChange={(e) => {
              setClassNum(Number(e.target.value));
              setSubject("");
            }}
          >
            {[6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                Class {n}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ktbs-subject">Subject</label>
          <select
            id="ktbs-subject"
            className="input"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label htmlFor="ktbs-search">Search by title</label>
      <input
        id="ktbs-search"
        className="input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. Mathematics, Science, Kannada"
      />
      {error && <div className="error">{error}</div>}
      {loading ? (
        <p className="muted">Loading KTBS books…</p>
      ) : filtered.length === 0 ? (
        <p className="muted">No KTBS books match that search.</p>
      ) : (
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          {filtered.map((b) => {
            const selected = selectedId === b.external_id;
            return (
              <div
                key={b.external_id}
                className="card"
                style={{
                  margin: 0,
                  padding: 12,
                  borderColor: selected ? "var(--gold)" : undefined,
                }}
              >
                <p style={{ margin: "0 0 4px" }}>
                  <strong>{b.title}</strong>
                </p>
                <p className="small muted" style={{ margin: "0 0 8px" }}>
                  {b.subject} · {b.language} · Class {b.class_level} ·{" "}
                  {b.category === "language"
                    ? "Kannada language"
                    : "Kannada medium"}{" "}
                  · 1 PDF
                </p>
                <button
                  type="button"
                  className="btn small"
                  disabled={selected}
                  onClick={() => onSelect(b)}
                >
                  {selected ? "Selected" : "Use this book"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
