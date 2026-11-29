"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LANGUAGES = ["Kannada", "Hindi", "English"];

export default function NoteForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [language, setLanguage] = useState("English");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/teacher/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, subject, classNum, language }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save the note.");
      return;
    }
    router.push("/teacher");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      <label htmlFor="title">Note title</label>
      <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <label htmlFor="body">Note</label>
      <textarea id="body" className="input" rows={12} value={body} onChange={(e) => setBody(e.target.value)} required placeholder="Write the study note here — key points, definitions, examples." />
      <label htmlFor="subject">Subject</label>
      <input id="subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="e.g. Science" />
      <label htmlFor="classNum">Class</label>
      <select id="classNum" className="input" value={classNum} onChange={(e) => setClassNum(Number(e.target.value))}>
        {[6, 7, 8, 9, 10, 11, 12].map((n) => (
          <option key={n} value={n}>Class {n}</option>
        ))}
      </select>
      <label htmlFor="language">Language</label>
      <select id="language" className="input" value={language} onChange={(e) => setLanguage(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l} value={l}>{l}</option>
        ))}
      </select>
      <p style={{ marginTop: 16 }}>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Submit note for approval"}
        </button>
      </p>
      <p className="small muted">Your note will be PENDING until an admin approves it.</p>
    </form>
  );
}
