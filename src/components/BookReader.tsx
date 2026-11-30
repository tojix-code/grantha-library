"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

type Word = { word: string; paraStart: boolean };
type Chunk = { text: string; paraStart: boolean };
type Page = Chunk[];

const MAX_WORDS_PER_PAGE = 95;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function wordsOf(paragraphs: string[]): Word[] {
  const words: Word[] = [];
  paragraphs.forEach((para) => {
    para
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word, i) => words.push({ word, paraStart: i === 0 }));
  });
  return words;
}

function chunksToHtml(chunks: Chunk[]): string {
  const paras: string[][] = [];
  let cur: string[] = [];
  for (const c of chunks) {
    if (c.paraStart && cur.length > 0) {
      paras.push(cur);
      cur = [];
    }
    cur.push(esc(c.text));
  }
  if (cur.length > 0) paras.push(cur);
  return paras.map((w) => `<p>${w.join(" ")}</p>`).join("");
}

function renderChunks(chunks: Chunk[]) {
  const paras: string[][] = [];
  let cur: string[] = [];
  for (const c of chunks) {
    if (c.paraStart && cur.length > 0) {
      paras.push(cur);
      cur = [];
    }
    cur.push(c.text);
  }
  if (cur.length > 0) paras.push(cur);
  return (
    <div className="book3d-text">
      {paras.map((words, i) => (
        <p key={i}>{words.join(" ")}</p>
      ))}
    </div>
  );
}

function fixedSplit(paragraphs: string[], perPage: number): Page[] {
  return evenSplit(wordsOf(paragraphs), perPage);
}

/** Split words into pages as evenly as possible, so no page ends up nearly empty. */
function evenSplit(words: Word[], target: number): Page[] {
  if (words.length === 0) return [[]];
  const total = words.length;
  const n = total <= 60 ? 1 : Math.max(2, Math.round(total / target));
  const base = Math.floor(total / n);
  const extra = total % n;
  const pages: Page[] = [];
  let idx = 0;
  for (let i = 0; i < n; i++) {
    const count = base + (i < extra ? 1 : 0);
    pages.push(
      words
        .slice(idx, idx + count)
        .map((w) => ({ text: w.word, paraStart: w.paraStart }))
    );
    idx += count;
  }
  return pages;
}

/** If a page is too tall for the book, move words forward until it fits. */
function fixOverflow(
  pages: Page[],
  measure: (chunks: Chunk[]) => number,
  maxHeight: number
): Page[] {
  const out = pages.map((p) => [...p]);
  for (let i = 0; i < out.length; i++) {
    let guard = 0;
    while (out[i].length > 1 && measure(out[i]) > maxHeight && guard < 60) {
      const moved = out[i].pop()!;
      if (i + 1 < out.length) out[i + 1].unshift(moved);
      else out.push([moved]);
      guard++;
    }
  }
  return out.filter((p) => p.length > 0);
}

/** If the last page ended up tiny, even out the last two pages. */
function rebalanceTail(pages: Page[]): Page[] {
  if (pages.length < 2) return pages;
  const last = pages[pages.length - 1];
  if (last.length >= 40) return pages;
  const prev = pages[pages.length - 2];
  const combined = [...prev, ...last];
  const half = Math.ceil(combined.length / 2);
  const out = pages.slice(0, -2);
  out.push(combined.slice(0, half), combined.slice(half));
  return out.filter((p) => p.length > 0);
}

/**
 * A single-page 3D book: the chapter text is split into pages and each page
 * turns with a fold (rotateY around the left spine). The turning page has two
 * faces — the page leaving and the page arriving — over a static page beneath.
 */
export default function BookReader({
  paragraphs,
  endCard,
}: {
  paragraphs: string[];
  endCard: ReactNode;
}) {
  const bookRef = useRef<HTMLDivElement>(null);
  const measurerRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<Page[]>(() => fixedSplit(paragraphs, 80));
  const [page, setPage] = useState(0);
  const [flip, setFlip] = useState<null | "fwd" | "back">(null);
  const [rotation, setRotation] = useState(0);
  const [instant, setInstant] = useState(false);
  const touchX = useRef<number | null>(null);

  const pageRef = useRef(page);
  pageRef.current = page;
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const flipRef = useRef(flip);
  flipRef.current = flip;
  const lastKeyRef = useRef("");

  const paginate = useCallback(
    (mode: "content" | "resize") => {
      if (flipRef.current) return;
      const key = paragraphs.join("\n");
      if (mode === "content" && key === lastKeyRef.current) return;
      const book = bookRef.current;
      const measurer = measurerRef.current;
      if (!book || !measurer) return;
      const contentWidth = Math.max(200, book.clientWidth - 60);
      const contentHeight = Math.max(200, book.clientHeight - 56);
      measurer.style.width = `${contentWidth}px`;
      const measure = (chunks: Chunk[]) => {
        measurer.innerHTML = chunksToHtml(chunks);
        return measurer.scrollHeight;
      };
      const target = window.innerWidth < 640 ? 65 : MAX_WORDS_PER_PAGE;
      let next = evenSplit(wordsOf(paragraphs), target);
      next = fixOverflow(next, measure, contentHeight);
      next = rebalanceTail(next);
      const isNewChapter = key !== lastKeyRef.current;
      lastKeyRef.current = key;
      if (mode === "content" && isNewChapter) {
        setPages(next);
        setPage(0);
      } else {
        const frac =
          pagesRef.current.length > 1
            ? pageRef.current / (pagesRef.current.length - 1)
            : 0;
        setPages(next);
        setPage(Math.min(next.length - 1, Math.round(frac * (next.length - 1))));
      }
    },
    [paragraphs]
  );

  useLayoutEffect(() => {
    paginate("content");
  }, [paginate]);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => paginate("resize"), 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
    };
  }, [paginate]);

  const goNext = useCallback(() => {
    if (flipRef.current || pageRef.current >= pagesRef.current.length) return;
    setFlip("fwd");
    requestAnimationFrame(() => setRotation(-180));
  }, []);

  const goPrev = useCallback(() => {
    if (flipRef.current || pageRef.current === 0) return;
    setFlip("back");
    setInstant(true);
    setRotation(-180);
    requestAnimationFrame(() => {
      setInstant(false);
      setRotation(0);
    });
  }, []);

  const onFlipEnd = (e: React.TransitionEvent) => {
    if (e.propertyName !== "transform") return;
    if (flipRef.current === "fwd") {
      setPage(pageRef.current + 1);
      setFlip(null);
      setInstant(true);
      setRotation(0);
      requestAnimationFrame(() => setInstant(false));
    } else if (flipRef.current === "back") {
      setPage(pageRef.current - 1);
      setFlip(null);
      setInstant(true);
      requestAnimationFrame(() => setInstant(false));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  const onBookClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (flip) return;
    if (window.getSelection()?.toString()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    if (x > 0.65) goNext();
    else if (x < 0.35) goPrev();
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (dx < -40) goNext();
    else if (dx > 40) goPrev();
  };

  const total = pages.length;
  const atEnd = page >= total;

  const endFace = (
    <div className="book3d-end">
      <p className="book3d-text">End of chapter</p>
    </div>
  );

  if (atEnd) {
    return (
      <div>
        <div
          ref={measurerRef}
          aria-hidden="true"
          className="book3d-text"
          style={{
            position: "fixed",
            left: -9999,
            top: 0,
            visibility: "hidden",
            pointerEvents: "none",
          }}
        />
        <div className="book3d">
          <div className="book3d-page">
            <div className="book3d-end">{endCard}</div>
          </div>
        </div>
        <div className="book3d-controls">
          <button
            type="button"
            className="btn small ghost"
            onClick={() => setPage(total - 1)}
          >
            ‹ Back to last page
          </button>
          <span className="book3d-pageno">End of chapter</span>
          <span style={{ width: 90 }} />
        </div>
        <div className="book3d-bar">
          <div style={{ width: "100%" }} />
        </div>
      </div>
    );
  }

  const under =
    page + 1 < total ? renderChunks(pages[page + 1]) : endFace;
  const flipFront =
    flip === "back" ? renderChunks(pages[page - 1]) : renderChunks(pages[page]);
  const flipBack =
    flip === "back"
      ? renderChunks(pages[page])
      : page + 1 < total
        ? renderChunks(pages[page + 1])
        : endFace;
  const underContent = flip === "back" ? renderChunks(pages[page]) : under;

  return (
    <div>
      <div
        ref={measurerRef}
        aria-hidden="true"
        className="book3d-text"
        style={{
          position: "fixed",
          left: -9999,
          top: 0,
          visibility: "hidden",
          pointerEvents: "none",
        }}
      />
      <div
        className="book3d"
        ref={bookRef}
        onClick={onBookClick}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="book3d-page">{underContent}</div>
        <div
          className={`book3d-flip${instant ? " instant" : ""}`}
          style={{
            transform:
              rotation === -180 ? "rotateY(-180deg)" : "rotateY(0deg)",
          }}
          onTransitionEnd={onFlipEnd}
        >
          <div className="book3d-face">{flipFront}</div>
          <div className="book3d-face back">{flipBack}</div>
        </div>
      </div>
      <div className="book3d-controls">
        <button
          type="button"
          className="btn small ghost"
          onClick={goPrev}
          disabled={page === 0 || flip !== null}
        >
          ‹ Prev
        </button>
        <span className="book3d-pageno">
          Page {page + 1} of {total}
        </span>
        <button
          type="button"
          className="btn small"
          onClick={goNext}
          disabled={flip !== null}
        >
          Next ›
        </button>
      </div>
      <div className="book3d-bar">
        <div style={{ width: `${((page + 1) / total) * 100}%` }} />
      </div>
      <p className="book3d-hint">
        Tap the right side for the next page, the left side to go back — or
        swipe.
      </p>
    </div>
  );
}
