"use client";

import Link from "next/link";
import MarkReadButton from "./MarkReadButton";

/**
 * The reader for an NCERT chapter hosted on ncert.nic.in. The PDF
 * cannot go through the app's PDF proxy (it only serves this
 * project's own Blob store) and the server cannot fetch NCERT
 * reliably, so the chapter opens as a PDF on NCERT's site in a new
 * tab instead of in the 3D reader. Mark-as-read and chapter
 * navigation work the same as any other chapter.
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
      <p className="muted">
        This chapter is hosted on NCERT&apos;s website. It opens as a PDF in
        a new tab.
      </p>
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
      <p className="small muted">Opens on ncert.nic.in in a new tab.</p>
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
