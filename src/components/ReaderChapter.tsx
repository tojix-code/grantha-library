"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BookReader from "./BookReader";
import MarkReadButton from "./MarkReadButton";

const STORAGE_KEY = "grantha-3d-book";
const FONT_SIZE_KEY = "grantha-reader-font-size";
const THEME_KEY = "grantha-reader-theme";

type ReaderFontSize = "small" | "medium" | "large";
type ReaderTheme = "light" | "sepia" | "dark";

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
  const [fontSize, setFontSize] = useState<ReaderFontSize>("medium");
  const [theme, setTheme] = useState<ReaderTheme>("light");
  // If the reader taps the toggle before this effect runs, their tap wins.
  const touchedRef = useRef(false);
  const settingsTouchedRef = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        if (!touchedRef.current) {
          setBook3d(window.localStorage.getItem(STORAGE_KEY) === "1");
        }
        if (!settingsTouchedRef.current) {
          const savedFontSize = window.localStorage.getItem(FONT_SIZE_KEY);
          const savedTheme = window.localStorage.getItem(THEME_KEY);
          if (
            savedFontSize === "small" ||
            savedFontSize === "medium" ||
            savedFontSize === "large"
          ) {
            setFontSize(savedFontSize);
          }
          if (
            savedTheme === "light" ||
            savedTheme === "sepia" ||
            savedTheme === "dark"
          ) {
            setTheme(savedTheme);
          }
        }
      } catch {
        // Storage is optional; the reader still works with its defaults.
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

  function chooseFontSize(value: ReaderFontSize) {
    settingsTouchedRef.current = true;
    setFontSize(value);
    try {
      window.localStorage.setItem(FONT_SIZE_KEY, value);
    } catch {
      // Storage is optional; keep the setting for this page view.
    }
  }

  function chooseTheme(value: ReaderTheme) {
    settingsTouchedRef.current = true;
    setTheme(value);
    try {
      window.localStorage.setItem(THEME_KEY, value);
    } catch {
      // Storage is optional; keep the setting for this page view.
    }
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
          <div className="reading-preferences" aria-label="Reading preferences">
            <div className="reader-setting">
              <span className="reader-setting-label">Text size</span>
              <div className="tabs" role="group" aria-label="Text size">
                {(["small", "medium", "large"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={fontSize === value ? "active" : ""}
                    aria-pressed={fontSize === value}
                    onClick={() => chooseFontSize(value)}
                  >
                    {value[0].toUpperCase() + value.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="reader-setting">
              <span className="reader-setting-label">Reading theme</span>
              <div className="tabs" role="group" aria-label="Reading theme">
                {(["light", "sepia", "dark"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={theme === value ? "active" : ""}
                    aria-pressed={theme === value}
                    onClick={() => chooseTheme(value)}
                  >
                    {value[0].toUpperCase() + value.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={`reader-content reader-size-${fontSize} reader-theme-${theme}`}>
            {paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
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
