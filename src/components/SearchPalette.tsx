"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Instant book search in the shadcn Command palette style: press
 * Ctrl+K (or tap Search) and type to jump straight to a book.
 */

type BookHit = {
  slug: string;
  title: string;
  author: string;
  classLabel: string;
  language: string;
  subject: string;
};

export default function SearchPalette({
  variant = "header",
}: {
  variant?: "header" | "topbar";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<BookHit[]>([]);
  const [highlight, setHighlight] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestId = useRef(0);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setHits([]);
      setHighlight(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (requestId.current === id) {
          setHits(data.books ?? []);
          setHighlight(0);
        }
      } catch {
        if (requestId.current === id) setHits([]);
      } finally {
        if (requestId.current === id) setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  function go(slug: string) {
    setOpen(false);
    router.push(`/library/${slug}`);
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(hits.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter" && hits[highlight]) {
      e.preventDefault();
      go(hits[highlight].slug);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`search-palette-btn ${variant}`}
        onClick={() => setOpen(true)}
        aria-label="Search books"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.5" y2="16.5" />
        </svg>
        <span className="search-palette-label">Search books</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open && (
        <div
          className="dialog-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="command-box" role="dialog" aria-modal="true" aria-label="Search books">
            <input
              ref={inputRef}
              className="command-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              placeholder="Type a book title, author or subject…"
              aria-label="Search books"
            />
            <div className="command-results">
              {query.trim().length < 2 ? (
                <p className="command-empty">Start typing to search the library.</p>
              ) : loading ? (
                <p className="command-empty">Searching…</p>
              ) : hits.length === 0 ? (
                <p className="command-empty">No books match “{query.trim()}”.</p>
              ) : (
                hits.map((hit, i) => (
                  <button
                    key={hit.slug}
                    type="button"
                    className={`command-item${i === highlight ? " highlighted" : ""}`}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => go(hit.slug)}
                  >
                    <span className="command-item-title">{hit.title}</span>
                    <span className="command-item-meta">
                      {hit.author} · {hit.classLabel} · {hit.subject} · {hit.language}
                    </span>
                  </button>
                ))
              )}
            </div>
            <p className="command-hint">↑↓ to move · Enter to open · Esc to close</p>
          </div>
        </div>
      )}
    </>
  );
}
