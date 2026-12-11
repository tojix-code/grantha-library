"use client";

import Link from "next/link";
import PdfBookReader from "./PdfBookReader";
import MarkReadButton from "./MarkReadButton";

/**
 * The reader for a real PDF chapter (an NCERT textbook chapter, a
 * KTBS book, or a teacher-uploaded PDF). There is no flat text view
 * here — the PDF itself is the book, so it always opens in the 3D
 * flip reader. PDF books have no quiz, so the end card only offers
 * the next/previous chapter. The source label comes from the book's
 * author: "NCERT", "KTBS", or anything else (a teacher upload).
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
  source,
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
  source?: string;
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
      <p>
        <MarkReadButton
          bookSlug={bookSlug}
          chapterIndex={chapterIndex}
          alreadyRead={alreadyRead}
        />
      </p>
      <p>{navLinks}</p>
    </>
  );

  return (
    <div className="card">
      <div className="book3d-toolbar">
        <p className="small muted" style={{ margin: 0 }}>
          {bookTitle} · {chapterLabel}
        </p>
        <span className="chip amber">
          {source === "NCERT" || source === "KTBS" ? `PDF · ${source}` : "PDF"}
        </span>
      </div>
      <h1>{chapterTitle}</h1>
      <PdfBookReader
        key={chapterIndex}
        pdfUrl={pdfUrl}
        endCard={endCard}
        resumeKey={`grantha-pdf-page:${bookSlug}:${chapterIndex}`}
      />
    </div>
  );
}
