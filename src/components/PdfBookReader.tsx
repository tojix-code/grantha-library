"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { PageFlip } from "page-flip";
import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.2.67/pdf.worker.min.mjs";

/* The flip book over a real PDF chapter (StPageFlip, stretch mode).
   Each PDF page is rendered to an image and becomes one flip page, so
   the book looks exactly like the printed book — diagrams, tables and
   all. Pages are images (not canvases) because StPageFlip clones page
   elements while flipping, and a cloned canvas would come out blank. */
const PAGE_W = 480;
const MIN_W = 200;
const MAX_W = 480;
/* Space the reader chrome takes in full screen (Minimise button,
   controls, progress bar, hint and padding), so the book can be
   sized to fit what is left of the screen. */
const FULLSCREEN_CHROME_PX = 170;
const RENDER_SCALE = 2; // canvas pixels per design pixel, for crisp text

type Geometry = { portrait: boolean; pageWidth: number; pageHeight: number };

/** Mirror of StPageFlip's stretch-mode size math. */
function computeGeometry(blockWidth: number, ratio: number): Geometry {
  const portrait = blockWidth < MIN_W * 2;
  let pageWidth = portrait ? blockWidth : blockWidth / 2;
  if (pageWidth > MAX_W) pageWidth = MAX_W;
  const pageHeight = pageWidth / ratio;
  return { portrait, pageWidth, pageHeight };
}

function sameGeometry(a: Geometry, b: Geometry): boolean {
  return (
    a.portrait === b.portrait &&
    Math.abs(a.pageWidth - b.pageWidth) < 2 &&
    Math.abs(a.pageHeight - b.pageHeight) < 2
  );
}

/**
 * Hand the book's page divs back to React before it reconciles them.
 * (Same teardown as the text reader: the flip book moves the page divs
 * into its own wrapper, so destroying it the usual way would also
 * remove the host element.)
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

export default function PdfBookReader({
  pdfUrl,
  endCard,
  resumeKey,
}: {
  /** The NCERT URL of the chapter PDF; fetched through /api/pdf. */
  pdfUrl: string;
  endCard: ReactNode;
  /** localStorage key for the last page read (resume). */
  resumeKey: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const pfRef = useRef<PageFlip | null>(null);
  const pdfRef = useRef<PDFDocumentProxy | null>(null);
  const ratioRef = useRef(0.75);
  const geometryRef = useRef<Geometry | null>(null);
  const startPageRef = useRef(0);
  const renderedRef = useRef<boolean[]>([]);
  const [numPages, setNumPages] = useState(0);
  const [pageHeight, setPageHeight] = useState(600);
  const [images, setImages] = useState<(string | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const [error, setError] = useState("");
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

  // Same-origin PDF files (in public/ncert-pdfs/) load directly; an
  // external PDF address still goes through the /api/pdf proxy.
  const docUrl = pdfUrl.startsWith("/")
    ? pdfUrl
    : `/api/pdf?url=${encodeURIComponent(pdfUrl)}`;

  // Load the PDF, learn its page size, and render its pages to images.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadPct(null);
    setError("");
    setReady(false);
    setNumPages(0);
    setImages([]);
    renderedRef.current = [];
    try {
      const saved = window.localStorage.getItem(resumeKey);
      startPageRef.current = saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      startPageRef.current = 0;
    }

    (async () => {
      let pdf: PDFDocumentProxy;
      try {
        // Range loading stays on (the default): pdf.js fetches the
        // book in pieces through /api/pdf, so the first pages open
        // without downloading the whole file. The percentage keeps
        // the wait from looking stuck on slow connections.
        const task = pdfjsLib.getDocument({ url: docUrl });
        task.onProgress = ({
          loaded,
          total,
        }: {
          loaded: number;
          total: number;
        }) => {
          if (!cancelled && total > 0) {
            setLoadPct(Math.min(100, Math.round((loaded / total) * 100)));
          }
        };
        pdf = await task.promise;
      } catch {
        if (!cancelled) {
          setError("This PDF could not be opened. Please try again later.");
          setLoading(false);
        }
        return;
      }
      if (cancelled) {
        pdf.destroy();
        return;
      }
      pdfRef.current = pdf;
      const n = pdf.numPages;
      const first = await pdf.getPage(1);
      const vp = first.getViewport({ scale: 1 });
      const ratio = vp.width / vp.height;
      ratioRef.current = ratio;
      setPageHeight(Math.round(PAGE_W / ratio));
      setNumPages(n);
      setImages(Array(n).fill(null));
      renderedRef.current = Array(n).fill(false);
      setLoading(false);

      // Render pages in order; the first spread unlocks the book and
      // the rest render in the background so flipping never waits.
      const renderPage = async (i: number) => {
        if (cancelled || renderedRef.current[i]) return;
        renderedRef.current[i] = true;
        try {
          const pg = await pdf.getPage(i + 1);
          const base = pg.getViewport({ scale: 1 });
          const scale = (PAGE_W * RENDER_SCALE) / base.width;
          const viewport = pg.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          await pg.render({ canvasContext: ctx, viewport }).promise;
          const url = canvas.toDataURL("image/jpeg", 0.85);
          if (cancelled) return;
          setImages((prev) => {
            const next = [...prev];
            next[i] = url;
            return next;
          });
        } catch {
          // one bad page stays blank; the rest still render
        }
      };

      await renderPage(0);
      if (n > 1) await renderPage(1);
      if (!cancelled) setReady(true);
      for (let i = 2; i < n; i++) {
        await renderPage(i);
        if (cancelled) break;
      }
    })();

    return () => {
      cancelled = true;
      pdfRef.current?.destroy();
      pdfRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfUrl]);

  // Build the flip book once the first spread is rendered. It is
  // rebuilt when full screen changes. In full screen the book grows,
  // but only as far as the screen allows: the page width is capped
  // by both the screen width and the screen height, so the whole
  // book fits on screen instead of overflowing it. The current page
  // is kept across the rebuild.
  useLayoutEffect(() => {
    if (!ready || numPages === 0) return;
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root) return;
    if (!host.isConnected) root.appendChild(host);
    const items = Array.from(host.querySelectorAll<HTMLElement>(".flip-page"));
    if (items.length === 0) return;
    // StPageFlip leaves an inline max-width on the host from the
    // previous build (twice the old page cap). Clear it, or the host
    // stays capped at the in-page width and the book cannot grow in
    // full screen. In full screen the available width is the screen
    // width (minus the container padding), not the host's old width.
    host.style.width = "";
    host.style.maxWidth = "";
    let maxW = MAX_W;
    let maxH = pageHeight;
    if (isFullscreen) {
      const ratio = ratioRef.current;
      const blockW = window.innerWidth - 16;
      const availH = Math.max(
        300,
        window.innerHeight - FULLSCREEN_CHROME_PX
      );
      const portraitMode = blockW < MIN_W * 2;
      const fitW = portraitMode
        ? Math.min(blockW, availH * ratio)
        : Math.min(blockW / 2, availH * ratio);
      maxW = Math.max(MIN_W, Math.floor(fitW));
      maxH = Math.floor(maxW / ratio);
    }
    const pf = new PageFlip(host, {
      width: PAGE_W,
      height: pageHeight,
      size: "stretch",
      minWidth: MIN_W,
      maxWidth: maxW,
      minHeight: 280,
      maxHeight: maxH,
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
      if (typeof e.data === "number") {
        setPage(e.data);
        try {
          window.localStorage.setItem(resumeKey, String(e.data));
        } catch {
          // ignore storage failures
        }
      }
    });
    pf.loadFromHTML(items);
    pfRef.current = pf;
    const g = computeGeometry(host.clientWidth, ratioRef.current);
    geometryRef.current = g;
    setPortrait(g.portrait);
    return () => {
      startPageRef.current = pageRef.current;
      pfRef.current = null;
      teardown(pf);
    };
  }, [ready, numPages, pageHeight, resumeKey, isFullscreen]);

  // Keep the portrait/landscape label right when the width changes.
  // The page images are CSS-scaled, so no re-render is needed on resize.
  useEffect(() => {
    const onResize = () => {
      const host = hostRef.current;
      if (!host) return;
      const g = computeGeometry(host.clientWidth, ratioRef.current);
      if (geometryRef.current && sameGeometry(g, geometryRef.current)) return;
      geometryRef.current = g;
      setPortrait(g.portrait);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Keyboard: arrows turn the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") pfRef.current?.flipNext();
      if (e.key === "ArrowLeft") pfRef.current?.flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const total = numPages + 1; // pdf pages + the end page
  const atEnd = page >= total - 1;
  const pageno = atEnd
    ? "End of chapter"
    : portrait
      ? `Page ${page + 1} of ${total}`
      : `Pages ${page + 1}–${Math.min(page + 2, total)} of ${total}`;
  const progress = portrait
    ? ((page + 1) / total) * 100
    : (Math.min(page + 2, total) / total) * 100;

  if (error) {
    // If the PDF is an NCERT chapter and the proxy could not fetch it,
    // fall back to opening it on NCERT's site instead of a dead end.
    const isExternal = /^https?:\/\//i.test(pdfUrl);
    return (
      <div className="card" style={{ textAlign: "center" }}>
        <p>{error}</p>
        <p className="small muted">The chapter PDF did not load.</p>
        {isExternal && (
          <p>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn"
            >
              Open chapter PDF
            </a>
          </p>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="reader-fullscreen">
      {isFullscreen && (
        <div className="reader-fullscreen-exit">
          <button type="button" className="btn small" onClick={toggleFullscreen}>
            Minimise
          </button>
        </div>
      )}
      {loading && (
        <p className="muted">
          Loading the book…{loadPct !== null ? ` ${loadPct}%` : ""}
        </p>
      )}
      {numPages > 0 && (
        <div
          ref={hostRef}
          className="flipbook-host"
          style={{ visibility: ready ? "visible" : "hidden" }}
        >
          {Array.from({ length: numPages }, (_, i) => (
            <div key={i} className="flip-page flip-page-pdf" data-density="soft">
              {images[i] ? (
                <img
                  src={images[i] as string}
                  alt={`Page ${i + 1}`}
                  draggable={false}
                />
              ) : (
                <div className="flip-page-loading">
                  Loading page {i + 1}…
                </div>
              )}
            </div>
          ))}
          <div key="end" className="flip-page flip-page-end" data-density="hard">
            {endCard}
          </div>
        </div>
      )}
      {ready && (
        <>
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
        </>
      )}
    </div>
  );
}
