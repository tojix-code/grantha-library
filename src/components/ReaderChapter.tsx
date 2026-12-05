"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BookReader from "./BookReader";
import MarkReadButton from "./MarkReadButton";

const STORAGE_KEY = "grantha-3d-book";

export default function ReaderChapter({
  bookSlug,
  bookTitle,
  chapterTitle,
  chapterLabel,
  paragraphs,
  chapterIndex,
  alreadyRead,
  prev,
  next,
}: {
  bookSlug: string;
  bookTitle: string;
  chapterTitle: string;
  chapterLabel: string;
  paragraphs: string[];
  chapterIndex: number;
  alreadyRead: boolean;
  prev: number | null;
  next: number | null;
}) {
  const [book3d, setBook3d] = useState(false);
  // If the reader taps the toggle before this effect runs, their tap wins.
  const touchedRef = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (touchedRef.current) return;
      try {
        setBook3d(window.localStorage.getItem(STORAGE_KEY) === "1");
      } catch {
        // storage unavailable — stay in the normal view
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  function toggleBook3d() {
    touchedRef.current = true;
    setBook3d((v) => {
      const nextValue = !v;
      try {
        window.localStorage.setItem(STORAGE_KEY, nextValue ? "1" : "0");
      } catch {
        // ignore storage failures
      }
      return nextValue;
    });
  }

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
      {next === null && (
        <Link href={`/quiz/${bookSlug}`} className="btn amber">
          Finished? Take the quiz →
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
        <button
          type="button"
          className="book3d-toggle"
          role="switch"
          aria-checked={book3d}
          onClick={toggleBook3d}
        >
          <span>3D Book</span>
          <span className="book3d-switch" aria-hidden="true" />
        </button>
      </div>
      <h1>{chapterTitle}</h1>
      {book3d ? (
        <BookReader
          key={chapterIndex}
          paragraphs={paragraphs}
          endCard={endCard}
        />
      ) : (
        <>
          {paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          <div className="end-card-actions" style={{ justifyContent: "flex-start" }}>
            <MarkReadButton
              bookSlug={bookSlug}
              chapterIndex={chapterIndex}
              alreadyRead={alreadyRead}
            />
          </div>
          <p style={{ marginTop: 16 }}>{navLinks}</p>
        </>
      )}
    </div>
  );
}
