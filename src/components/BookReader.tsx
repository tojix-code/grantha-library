"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { PageFlip } from "page-flip";

type Word = { word: string; paraStart: boolean };
type Chunk = { text: string; paraStart: boolean };
type Page = Chunk[];

/* Page size for the flip book (StPageFlip, stretch mode): a tall book page,
   like the manga reader this replaces the CSS fold with. One page on a
   phone, a two-page spread on a wide screen, same page size either way. */
const PAGE_W = 480;
const PAGE_H = 600;
const RATIO = PAGE_W / PAGE_H;
const MIN_W = 200;
const MAX_W = 480;
/* Space the reader chrome takes in full screen (Minimise button,
   controls, progress bar, hint and padding), so the book can be
   sized to fit what is left of the screen. */
const FULLSCREEN_CHROME_PX = 170;

/** The widest a page can be in full screen while still fitting the
 * screen height. A page is capped by both the screen width and the
 * screen height, so the whole book fits on screen. */
function fullscreenMaxWidth(blockWidth: number): number {
  const availH = Math.max(300, window.innerHeight - FULLSCREEN_CHROME_PX);
  const portraitMode = blockWidth < MIN_W * 2;
  const fitW = portraitMode
    ? Math.min(blockWidth, availH * RATIO)
    : Math.min(blockWidth / 2, availH * RATIO);
  return Math.max(MIN_W, Math.floor(fitW));
}

/** Padding of a flip page; must match .flip-page in globals.css. */
function pagePadding(): { x: number; y: number } {
  return window.innerWidth <= 640 ? { x: 20, y: 24 } : { x: 28, y: 30 };
}

type Geometry = { portrait: boolean; pageWidth: number; pageHeight: number };

/** Mirror of StPageFlip's stretch-mode size math (Render.calculateBoundsRect). */
function computeGeometry(blockWidth: number, maxWidth: number): Geometry {
  const portrait = blockWidth < MIN_W * 2;
  let pageWidth = portrait ? blockWidth : blockWidth / 2;
  if (pageWidth > maxWidth) pageWidth = maxWidth;
  const pageHeight = pageWidth / RATIO;
  return { portrait, pageWidth, pageHeight };
}

function sameGeometry(a: Geometry, b: Geometry): boolean {
  return (
    a.portrait === b.portrait &&
    Math.abs(a.pageWidth - b.pageWidth) < 2 &&
    Math.abs(a.pageHeight - b.pageHeight) < 2
  );
}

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

/** Fill each page to the measured page height; no word cap, so pages are full. */
function measuredSplit(
  words: Word[],
  measure: (chunks: Chunk[]) => number,
  maxHeight: number
): Page[] {
  const pages: Page[] = [];
  let cur: Chunk[] = [];
  for (const w of words) {
    const candidate: Chunk[] = [
      ...cur,
      { text: w.word, paraStart: w.paraStart },
    ];
    if (cur.length > 0 && measure(candidate) > maxHeight) {
      pages.push(cur);
      cur = [{ text: w.word, paraStart: w.paraStart }];
    } else {
      cur = candidate;
    }
  }
  if (cur.length > 0) pages.push(cur);
  return pages.length > 0 ? pages : [[]];
}

/** If the last page is nearly empty, even out the last two. */
function rebalanceTail(pages: Page[]): Page[] {
  if (pages.length < 2) return pages;
  const last = pages[pages.length - 1];
  if (last.length >= 25) return pages;
  const prev = pages[pages.length - 2];
  const combined = [...prev, ...last];
  const half = Math.ceil(combined.length / 2);
  const out = pages.slice(0, -2);
  out.push(combined.slice(0, half), combined.slice(half));
  return out.filter((p) => p.length > 0);
}

/**
 * Hand the book's page divs back to React before it reconciles them.
 * The flip book moves the page divs into its own wrapper and sets their
 * styles; destroying it the usual way would also remove the host element,
 * so the teardown below clears the pages and drops the library's wrappers
 * and listeners without touching the host. The abandoned render loop then
 * has no pages left to draw, so it is a harmless no-op until unmount.
 */
function teardown(pf: PageFlip | null): void {
  if (!pf) return;
  try {
    pf.clear();
  } catch {
    // already cleared
  }
  try {
    pf.getUI().destroy();
  } catch {
    // already destroyed
  }
}

/**
 * The 3D book, now on the real StPageFlip library (page-flip 2.0.7): a
 * genuine page curl with shadows, drag-a-corner, tap-a-side and swipe.
 * The chapter text is split into measured pages (same fill logic as
 * before); the end-of-chapter card is the last page of the book.
 */
export default function BookReader({
  paragraphs,
  endCard,
}: {
  paragraphs: string[];
  endCard: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const measurerRef = useRef<HTMLDivElement>(null);
  const pfRef = useRef<PageFlip | null>(null);
  const geometryRef = useRef<Geometry | null>(null);
  const pagesSigRef = useRef("");
  const startPageRef = useRef(0);
  const [pages, setPages] = useState<Page[]>([]);
  const [measured, setMeasured] = useState(false);
  const [page, setPage] = useState(0);
  const [portrait, setPortrait] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const pageRef = useRef(page);
  pageRef.current = page;

  // Full screen reading: the whole reader takes over the screen.
  // The browser fires fullscreenchange on Escape too, so the button
  // always shows the right state.
  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await rootRef.current?.requestFullscreen();
      }
    } catch {
      // Full screen is not available here; the reader still works.
    }
  }

  const paragraphsKey = paragraphs.join("\n");
  const paragraphsRef = useRef(paragraphs);
  paragraphsRef.current = paragraphs;

  const paginate = useCallback(() => {
    const host = hostRef.current;
    const measurer = measurerRef.current;
    if (!host || !measurer) return;
    // In full screen the available width is the screen width (minus
    // the container padding). The host still carries StPageFlip's
    // inline max-width from the in-page build at this point, so
    // measuring it would keep the book at its in-page size.
    const blockW = isFullscreen ? window.innerWidth - 16 : host.clientWidth;
    const maxW = isFullscreen ? fullscreenMaxWidth(blockW) : MAX_W;
    const g = computeGeometry(blockW, maxW);
    const pad = pagePadding();
    const contentWidth = Math.max(160, g.pageWidth - pad.x * 2);
    const contentHeight = Math.max(160, g.pageHeight - pad.y * 2);
    measurer.style.width = `${contentWidth}px`;
    const measure = (chunks: Chunk[]) => {
      measurer.innerHTML = chunksToHtml(chunks);
      return measurer.scrollHeight;
    };
    let next = measuredSplit(wordsOf(paragraphsRef.current), measure, contentHeight);
    next = rebalanceTail(next);
    const sig = next.map((p) => p.map((c) => c.text).join(" ")).join("\n---\n");
    if (sig === pagesSigRef.current) return;
    pagesSigRef.current = sig;
    geometryRef.current = g;
    setPortrait(g.portrait);
    setPages(next);
    setMeasured(true);
  }, [isFullscreen]);

  // First pagination, before paint. The chapter is fixed for this mount
  // (ReaderChapter keys BookReader by chapter), so this runs once.
  useLayoutEffect(() => {
    paginate();
  }, [paragraphsKey, paginate]);

  // Build the flip book once the pages are rendered. It is rebuilt
  // when full screen changes, with wider caps so the book grows to
  // fill the screen instead of staying at the normal size. The
  // current page is kept across the rebuild.
  useLayoutEffect(() => {
    if (!measured || pages.length === 0) return;
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root) return;
    if (!host.isConnected) root.appendChild(host);
    const items = Array.from(host.querySelectorAll<HTMLElement>(".flip-page"));
    if (items.length === 0) return;
    // Clear the inline max-width StPageFlip left on the host from the
    // previous build, or it caps the host at the in-page width and
    // the book cannot grow in full screen.
    host.style.width = "";
    host.style.maxWidth = "";
    const maxW = isFullscreen
      ? fullscreenMaxWidth(window.innerWidth - 16)
      : MAX_W;
    const pf = new PageFlip(host, {
      width: PAGE_W,
      height: PAGE_H,
      size: "stretch",
      minWidth: MIN_W,
      maxWidth: maxW,
      minHeight: 280,
      maxHeight: isFullscreen ? Math.floor(maxW / RATIO) : PAGE_H,
      drawShadow: true,
      flippingTime: 700,
      usePortrait: true,
      autoSize: true,
      maxShadowOpacity: 1,
      showCover: false,
      mobileScrollSupport: true,
      swipeDistance: 30,
      clickEventForward: true,
      useMouseEvents: true,
      showPageCorners: true,
      disableFlipByClick: false,
      startPage: Math.min(startPageRef.current, items.length - 1),
    });
    startPageRef.current = 0;
    pf.on("flip", (e) => {
      if (typeof e.data === "number") setPage(e.data);
    });
    pf.loadFromHTML(items);
    pfRef.current = pf;
    return () => {
      startPageRef.current = pageRef.current;
      pfRef.current = null;
      teardown(pf);
    };
  }, [measured, pages, isFullscreen]);

  // Re-paginate when the width changes (resize / rotate). The book is torn
  // down first so React can reconcile the page divs safely.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const host = hostRef.current;
        const pf = pfRef.current;
        if (!host || !pf) return;
        const blockW = isFullscreen
          ? window.innerWidth - 16
          : host.clientWidth;
        const maxW = isFullscreen ? fullscreenMaxWidth(blockW) : MAX_W;
        const g = computeGeometry(blockW, maxW);
        if (geometryRef.current && sameGeometry(g, geometryRef.current)) return;
        startPageRef.current = pageRef.current;
        teardown(pf);
        pfRef.current = null;
        paginate();
      }, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      clearTimeout(t);
    };
  }, [paginate, isFullscreen]);

  // Keyboard: arrows turn the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") pfRef.current?.flipNext();
      if (e.key === "ArrowLeft") pfRef.current?.flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const total = pages.length + 1; // text pages + the end page
  const atEnd = page >= total - 1;
  const pageno = atEnd
    ? "End of chapter"
    : portrait
      ? `Page ${page + 1} of ${total}`
      : `Pages ${page + 1}–${Math.min(page + 2, total)} of ${total}`;
  const progress = portrait
    ? ((page + 1) / total) * 100
    : (Math.min(page + 2, total) / total) * 100;

  return (
    <div ref={rootRef} className="reader-fullscreen">
      {isFullscreen && (
        <div className="reader-fullscreen-exit">
          <button type="button" className="btn small" onClick={toggleFullscreen}>
            Minimise
          </button>
        </div>
      )}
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
      <div ref={hostRef} className="flipbook-host">
        {pages.map((p, i) => (
          <div key={i} className="flip-page" data-density="soft">
            {renderChunks(p)}
          </div>
        ))}
        <div key="end" className="flip-page flip-page-end" data-density="hard">
          {endCard}
        </div>
      </div>
      <div className="book3d-controls">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => pfRef.current?.flipPrev()}
          disabled={page === 0}
        >
          ‹ Prev
        </button>
        <span className="book3d-pageno">{pageno}</span>
        <button
          type="button"
          className="btn small"
          onClick={() => pfRef.current?.flipNext()}
          disabled={atEnd}
        >
          Next ›
        </button>
        <button
          type="button"
          className="btn small ghost"
          onClick={toggleFullscreen}
        >
          {isFullscreen ? "Minimise" : "Full screen"}
        </button>
      </div>
      <div className="book3d-bar">
        <div style={{ width: `${progress}%` }} />
      </div>
      <p className="book3d-hint">
        Drag a corner, tap a side, or swipe to turn the page.
      </p>
    </div>
  );
}
