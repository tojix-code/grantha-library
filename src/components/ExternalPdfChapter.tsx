"use client";

import Link from "next/link";
import MarkReadButton from "./MarkReadButton";

/**
 * The reader for an NCERT chapter hosted on ncert.nic.in. The PDF
 * cannot go through the app's proxy or the 3D reader, because the
 * server cannot reach NCERT at all, so the chapter is shown here in
 * the page with the browser's own PDF viewer instead of a new tab.
 * If NCERT ever blocks framing, the link below it still opens the
 * PDF on NCERT's site.
 */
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
  return (
    <div className="card">
      <div className="book3d-toolbar">
        <p className="small muted" style={{ margin: 0 }}>
          {bookTitle} · {chapterLabel}
        </p>
        <span className="chip amber">PDF · NCERT</span>
      </div>
      <h1>{chapterTitle}</h1>
      <iframe
        src={pdfUrl}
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
        Reading on NCERT&apos;s site, inside this page. If the PDF does not
        show above,{" "}
        <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
          open it on NCERT&apos;s site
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
