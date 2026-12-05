"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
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
const RENDER_SCALE = 1.5; // Render above display resolution without oversized canvases.

const PdfFlipPage = memo(function PdfFlipPage({
  index,
  image,
}: {
  index: number;
  image: string | null;
}) {
  return (
    <div className="flip-page flip-page-pdf" data-density="soft">
      {image ? (
        <img src={image} alt={`Page ${index + 1}`} draggable={false} />
      ) : (
        <div className="flip-page-loading">Loading page {index + 1}…</div>
      )}
    </div>
  );
});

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
  const renderPromisesRef = useRef(new Map<number, Promise<boolean>>());
  const renderPageRef = useRef<((index: number) => Promise<boolean>) | null>(null);
  const imageUrlsRef = useRef(new Set<string>());
  const isFlipBusyRef = useRef(false);
  const resumeBackgroundRenderRef = useRef<(() => void) | null>(null);
  const turningNextRef = useRef(false);
  const [numPages, setNumPages] = useState(0);
  const [pageHeight, setPageHeight] = useState(600);
  const [images, setImages] = useState<(string | null)[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [portrait, setPortrait] = useState(true);
  const [preparingNext, setPreparingNext] = useState(false);
  const [pageTurnError, setPageTurnError] = useState("");

  // Same-origin PDF files (in public/ncert-pdfs/) load directly; an
  // external PDF address still goes through the /api/pdf proxy.
  const docUrl = pdfUrl.startsWith("/")
    ? pdfUrl
    : `/api/pdf?url=${encodeURIComponent(pdfUrl)}`;

  // Load the PDF, learn its page size, and render its pages to images.
  useEffect(() => {
    let cancelled = false;
    const imageUrls = imageUrlsRef.current;
    const renderPromises = renderPromisesRef.current;
    renderedRef.current = [];
    renderPromises.clear();
    try {
      const saved = window.localStorage.getItem(resumeKey);
      startPageRef.current = saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      startPageRef.current = 0;
    }

    (async () => {
      let pdf: PDFDocumentProxy;
      try {
        pdf = await pdfjsLib.getDocument({ url: docUrl }).promise;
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

      const renderPage = (i: number): Promise<boolean> => {
        if (cancelled || i < 0 || i >= n) return Promise.resolve(false);
        if (renderedRef.current[i]) return Promise.resolve(true);
        const pending = renderPromises.get(i);
        if (pending) return pending;

        const task = (async () => {
          let canvas: HTMLCanvasElement | null = null;
          try {
            const pg = await pdf.getPage(i + 1);
            const base = pg.getViewport({ scale: 1 });
            const scale = (PAGE_W * RENDER_SCALE) / base.width;
            const viewport = pg.getViewport({ scale });
            canvas = document.createElement("canvas");
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext("2d");
            if (!ctx) return false;
            await pg.render({ canvasContext: ctx, viewport }).promise;
            const renderedCanvas = canvas;
            const blob = await new Promise<Blob | null>((resolve) =>
              renderedCanvas.toBlob(resolve, "image/jpeg", 0.85)
            );
            if (!blob || cancelled) return false;
            const url = URL.createObjectURL(blob);
            imageUrls.add(url);
            setImages((prev) => {
              const next = [...prev];
              next[i] = url;
              return next;
            });
            renderedRef.current[i] = true;
            return true;
          } catch {
            // A failed page can be retried when the reader requests it again.
            return false;
          } finally {
            if (canvas) {
              canvas.width = 0;
              canvas.height = 0;
            }
            renderPromises.delete(i);
          }
        })();
        renderPromises.set(i, task);
        return task;
      };
      renderPageRef.current = renderPage;

      const startPage = Math.max(0, Math.min(startPageRef.current, n));
      startPageRef.current = startPage;
      setPage(startPage);
      for (const index of [startPage, startPage + 1]) {
        if (index < n && !(await renderPage(index))) {
          if (!cancelled) {
            setError("A page in this PDF could not be prepared. Please try again.");
            setLoading(false);
          }
          return;
        }
      }
      if (!cancelled) setReady(true);
      const renderOrder = Array.from({ length: n }, (_, i) => i).sort(
        (a, b) => Math.abs(a - (startPage + 2)) - Math.abs(b - (startPage + 2))
      );
      for (const i of renderOrder) {
        if (cancelled) break;
        if (renderedRef.current[i]) continue;
        if (isFlipBusyRef.current) {
          await new Promise<void>((resolve) => {
            resumeBackgroundRenderRef.current = resolve;
          });
        }
        if (cancelled) break;
        await renderPage(i);
        if (cancelled) break;
        if ("requestIdleCallback" in window) {
          await new Promise<void>((resolve) => {
            window.requestIdleCallback(() => resolve(), { timeout: 1000 });
          });
        } else {
          await new Promise<void>((resolve) => window.setTimeout(resolve, 32));
        }
      }
    })();

    return () => {
      cancelled = true;
      resumeBackgroundRenderRef.current?.();
      resumeBackgroundRenderRef.current = null;
      renderPageRef.current = null;
      renderPromises.clear();
      pdfRef.current?.destroy();
      pdfRef.current = null;
      for (const url of imageUrls) URL.revokeObjectURL(url);
      imageUrls.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfUrl]);

  // Build the flip book once the first spread is rendered.
  useLayoutEffect(() => {
    if (!ready || numPages === 0) return;
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root) return;
    if (!host.isConnected) root.appendChild(host);
    const items = Array.from(host.querySelectorAll<HTMLElement>(".flip-page"));
    if (items.length === 0) return;
    const pf = new PageFlip(host, {
      width: PAGE_W,
      height: pageHeight,
      size: "stretch",
      minWidth: MIN_W,
      maxWidth: MAX_W,
      minHeight: 280,
      maxHeight: pageHeight,
      drawShadow: true,
      flippingTime: 500,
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
    pf.on("changeState", (e) => {
      const state = e.data;
      isFlipBusyRef.current =
        state === "flipping" ||
        state === "user_fold" ||
        state === "fold_corner";

      if (!isFlipBusyRef.current) {
        resumeBackgroundRenderRef.current?.();
        resumeBackgroundRenderRef.current = null;
      }
    });
    pf.on("flip", (e) => {
      if (typeof e.data === "number") {
        setPage(e.data);
        setPageTurnError("");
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
      pfRef.current = null;
      teardown(pf);
    };
  }, [ready, numPages, pageHeight, resumeKey]);

  const prepareNextPages = useCallback(
    async (flip: PageFlip): Promise<boolean> => {
      const currentPage = flip.getCurrentPageIndex();
      const nextStart = currentPage + (portrait ? 1 : 2);
      const indexes = [nextStart, portrait ? -1 : nextStart + 1].filter(
        (index) => index >= 0 && index < numPages
      );
      const renderPage = renderPageRef.current;
      if (!renderPage) return false;
      const prepared = await Promise.all(
        indexes.map((index) => renderPage(index))
      );
      return prepared.every(Boolean);
    },
    [numPages, portrait]
  );

  const flipNext = useCallback(async () => {
    const flip = pfRef.current;
    if (!flip || turningNextRef.current) return;
    turningNextRef.current = true;
    const currentPage = flip.getCurrentPageIndex();
    const nextStart = currentPage + (portrait ? 1 : 2);
    const needsRender =
      nextStart < numPages && !renderedRef.current[nextStart];
    if (needsRender) setPreparingNext(true);
    setPageTurnError("");
    try {
      if (!(await prepareNextPages(flip))) {
        setPageTurnError("Could not prepare the next page. Please try again.");
        return;
      }
      await new Promise<void>((resolve) =>
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => resolve())
        )
      );
      if (
        pfRef.current === flip &&
        flip.getCurrentPageIndex() === currentPage
      ) {
        flip.flipNext();
      }
    } finally {
      turningNextRef.current = false;
      setPreparingNext(false);
    }
  }, [numPages, portrait, prepareNextPages]);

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
      if (e.key === "ArrowRight") void flipNext();
      if (e.key === "ArrowLeft") pfRef.current?.flipPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flipNext]);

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
    return (
      <div className="card" style={{ textAlign: "center" }}>
        <p>{error}</p>
        <p className="small muted">The chapter PDF did not load.</p>
      </div>
    );
  }

  return (
    <div ref={rootRef}>
      {loading && <p className="muted">Loading the book…</p>}
      {numPages > 0 && (
        <div
          ref={hostRef}
          className="flipbook-host"
          style={{ visibility: ready ? "visible" : "hidden" }}
        >
          {Array.from({ length: numPages }, (_, i) => (
            <PdfFlipPage key={i} index={i} image={images[i] ?? null} />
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
              disabled={page === 0 || preparingNext}
            >
              ‹ Prev
            </button>
            <span className="book3d-pageno">{pageno}</span>
            {pageTurnError && (
              <span className="error small" role="alert">
                {pageTurnError}
              </span>
            )}
            <button
              type="button"
              className="btn small"
              onPointerEnter={() => {
                if (pfRef.current) void prepareNextPages(pfRef.current);
              }}
              onClick={() => void flipNext()}
              disabled={atEnd || preparingNext}
            >
              {preparingNext ? "Preparing…" : "Next ›"}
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
