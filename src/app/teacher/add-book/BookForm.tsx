"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LANGUAGES = ["Kannada", "Hindi", "English"];

export default function BookForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("English");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [description, setDescription] = useState("");
  const [chapters, setChapters] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/teacher/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, author, language, subject, classNum, description, chapters }),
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
      <p style={{ marginTop: 16 }}>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Submit book for approval"}
        </button>
      </p>
      <p className="small muted">
        Your book will be PENDING until an admin approves it. Then students can read it.
      </p>
    </form>
  );
}
