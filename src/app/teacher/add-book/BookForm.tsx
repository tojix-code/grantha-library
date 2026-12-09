"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import NcertPicker, { type NcertBook } from "./NcertPicker";

const LANGUAGES = ["Kannada", "Hindi", "English"];

/** NCERT books come in English or Hindi only. */
function ncertLanguage(code: string): string {
  return code === "hi" ? "Hindi" : "English";
}

/** Build one chapter PDF link per chapter from the service template.
 * NCERT names chapter files as book code + 2-digit chapter number,
 * e.g. hesc101.pdf is Science Class 8 Chapter 1. */
function ncertChapters(book: NcertBook): { title: string; pdfUrl: string }[] {
  const out: { title: string; pdfUrl: string }[] = [];
  for (let i = 1; i <= book.chapter_count; i += 1) {
    out.push({
      title: `Chapter ${i}`,
      pdfUrl: book.chapter_pdf_template.replace(
        "{chapter}",
        String(i).padStart(2, "0")
      ),
    });
  }
  return out;
}

export default function BookForm() {
  const router = useRouter();
  const [source, setSource] = useState<"manual" | "ncert">("manual");
  const [ncert, setNcert] = useState<NcertBook | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("English");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [description, setDescription] = useState("");
  const [chapters, setChapters] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function selectNcert(book: NcertBook) {
    setNcert(book);
    setTitle(book.title);
    setAuthor("NCERT");
    setLanguage(ncertLanguage(book.language_code));
    setSubject(book.subject);
    setClassNum(book.class_level);
    setDescription(
      `NCERT textbook — ${book.title}, Class ${book.class_level} ${book.subject} (${book.language}).`
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const body =
      source === "ncert" && ncert
        ? {
            title,
            author,
            language,
            subject,
            classNum,
            description,
            pdfChapters: ncertChapters(ncert),
          }
        : { title, author, language, subject, classNum, description, chapters };
    const res = await fetch("/api/teacher/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save the book.");
      return;
    }
    router.push("/teacher");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      <label>How are you adding this book?</label>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button
          type="button"
          className="btn small"
          aria-pressed={source === "manual"}
          style={
            source === "manual"
              ? undefined
              : { background: "transparent", color: "var(--ink)" }
          }
          onClick={() => setSource("manual")}
        >
          Manual — type it in
        </button>
        <button
          type="button"
          className="btn small"
          aria-pressed={source === "ncert"}
          style={
            source === "ncert"
              ? undefined
              : { background: "transparent", color: "var(--ink)" }
          }
          onClick={() => setSource("ncert")}
        >
          NCERT — pick from the catalogue
        </button>
      </div>

      {source === "ncert" && (
        <>
          <NcertPicker onSelect={selectNcert} selectedId={ncert?.external_id} />
          {ncert && (
            <p className="small muted" style={{ marginTop: 12 }}>
              {ncert.chapter_count} chapters will be imported from NCERT. Each
              chapter opens as a PDF on NCERT&apos;s site. You can still edit
              the details below before submitting.
            </p>
          )}
        </>
      )}

      <label htmlFor="title">Book title</label>
      <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <label htmlFor="author">Author</label>
      <input id="author" className="input" value={author} onChange={(e) => setAuthor(e.target.value)} required />
      <label htmlFor="language">Language</label>
      <select id="language" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l} value={l}>{l}</option>
        ))}
      </select>
      <label htmlFor="subject">Subject</label>
      <input id="subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="e.g. Science" />
      <label htmlFor="classNum">Class</label>
      <select id="classNum" className="input" value={classNum} onChange={(e) => setClassNum(Number(e.target.value))}>
        {[6, 7, 8, 9, 10, 11, 12].map((n) => (
          <option key={n} value={n}>Class {n}</option>
        ))}
      </select>
      <label htmlFor="description">Description</label>
      <textarea id="description" className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} required />
      {source === "manual" ? (
        <>
          <label htmlFor="chapters">Chapters</label>
          <textarea
            id="chapters"
            className="input"
            rows={12}
            value={chapters}
            onChange={(e) => setChapters(e.target.value)}
            required
            placeholder={"Chapter 1: Living Things\nPlants and animals are living things.\nThey need food, water and air.\n---\nChapter 2: Plants\nPlants make their own food."}
          />
          <p className="small muted">
            Write one chapter at a time. The first line is the chapter title, then the
            paragraphs. Put a line with only --- between chapters.
          </p>
        </>
      ) : (
        <p className="small muted">
          {ncert
            ? `Chapters come from NCERT: ${ncert.chapter_count} chapter PDFs, one per chapter.`
            : "Pick an NCERT book above and the chapters will be filled in for you."}
        </p>
      )}
      <p style={{ marginTop: 16 }}>
        <button
          className="btn"
          type="submit"
          disabled={busy || (source === "ncert" && !ncert)}
        >
          {busy ? "Saving…" : "Submit book for approval"}
        </button>
      </p>
      <p className="small muted">
        Your book will be PENDING until an admin approves it. Then students can read it.
      </p>
    </form>
  );
}
