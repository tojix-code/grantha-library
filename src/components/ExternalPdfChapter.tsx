"use client";

import Link from "next/link";
import MarkReadButton from "./MarkReadButton";

/**
 * The reader for a chapter hosted outside this project — an NCERT
 * chapter on ncert.nic.in, or a KTBS book on
 * textbooks.karnataka.gov.in. The PDF cannot go through the app's
 * proxy or the 3D reader, because the server cannot reach those
 * sites at all, and they refuse to be shown in a frame directly. So
 * the chapter is shown here in the page through Google's document
 * viewer, which fetches the PDF itself and renders it. If that ever
 * fails, the link below it still opens the PDF on the source site.
 */
function pdfSource(pdfUrl: string): { label: string; site: string } {
  try {
    const host = new URL(pdfUrl).hostname.toLowerCase();
    if (host === "ncert.nic.in") return { label: "NCERT", site: "NCERT's site" };
    if (host === "textbooks.karnataka.gov.in")
      return { label: "KTBS", site: "KTBS's site" };
  } catch {
    // fall through to the generic label
  }
  return { label: "PDF", site: "the PDF's site" };
}
export default function ExternalPdfChapter({
  bookSlug,
  bookTitle,
  chapterTitle,
  chapterLabel,
  pdfUrl,
  chapterIndex,
  alreadyRead,
  prev,
  next,
}: {
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  chapterLabel: string;
  pdfUrl: string;
  chapterIndex: number;
  alreadyRead: boolean;
  prev: number | null;
  next: number | null;
}) {
  const source = pdfSource(pdfUrl);
  return (
    <div className="card">
      <div className="book3d-toolbar">
        <p className="small muted" style={{ margin: 0 }}>
          {bookTitle} · {chapterLabel}
        </p>
        <span className="chip amber">PDF · {source.label}</span>
      </div>
      <h1>{chapterTitle}</h1>
      <iframe
        src={`https://docs.google.com/viewer?url=${encodeURIComponent(pdfUrl)}&embedded=true`}
        title={chapterTitle}
        style={{
          width: "100%",
          height: "75vh",
          border: "1px solid var(--line)",
          borderRadius: 8,
          background: "#fff",
        }}
      />
      <p className="small muted" style={{ marginTop: 8 }}>
        Reading on {source.site}, inside this page. If the PDF does not
        show above,{" "}
        <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
          open it on {source.site}
        </a>
        .
      </p>
      <p>
        <MarkReadButton
          bookSlug={bookSlug}
          chapterIndex={chapterIndex}
          alreadyRead={alreadyRead}
        />
      </p>
      <p>
        {prev !== null && (
          <Link
            href={`/library/${bookSlug}/read?chapter=${prev}`}
            className="btn ghost"
          >
            ← Previous chapter
          </Link>
        )}{" "}
        {next !== null && (
          <Link
            href={`/library/${bookSlug}/read?chapter=${next}`}
            className="btn"
          >
            Next chapter →
          </Link>
        )}
      </p>
    </div>
  );
}
