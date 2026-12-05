"use client";

import Link from "next/link";
import PdfBookReader from "./PdfBookReader";
import MarkReadButton from "./MarkReadButton";

/**
 * The reader for a real PDF chapter (an NCERT textbook chapter).
 * There is no flat text view here — the PDF itself is the book, so it
 * always opens in the 3D flip reader. PDF books have no quiz, so the
 * end card only offers the next/previous chapter.
 */
export default function PdfReaderChapter({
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
  const navLinks = (
    <>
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
    </>
  );

  const endCard = (
    <>
      <h2 style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
        End of chapter
      </h2>
      <p className="muted">You finished {chapterTitle}.</p>
      <div className="end-card-actions">
        <MarkReadButton
          bookSlug={bookSlug}
          chapterIndex={chapterIndex}
          alreadyRead={alreadyRead}
        />
      </div>
      <div className="end-card-actions">{navLinks}</div>
    </>
  );

  return (
    <div className="card">
      <div className="book3d-toolbar">
        <p className="small muted" style={{ margin: 0 }}>
          {bookTitle} · {chapterLabel}
        </p>
        <span className="chip amber">PDF · NCERT</span>
      </div>
      <h1>{chapterTitle}</h1>
      <PdfBookReader
        key={`${chapterIndex}:${pdfUrl}`}
        pdfUrl={pdfUrl}
        endCard={endCard}
        resumeKey={`grantha-pdf-page:${bookSlug}:${chapterIndex}`}
      />
    </div>
  );
}
