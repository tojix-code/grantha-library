"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LANGUAGES = ["Kannada", "Hindi", "English"];

export default function VideoForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [youtube, setYoutube] = useState("");
  const [language, setLanguage] = useState("English");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [bookSlug, setBookSlug] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/teacher/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, youtube, language, subject, classNum, bookSlug: bookSlug || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save the video.");
      return;
    }
    router.push("/teacher");
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      <label htmlFor="title">Video title</label>
      <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <label htmlFor="youtube">YouTube link or video ID</label>
      <input
        id="youtube"
        className="input"
        value={youtube}
        onChange={(e) => setYoutube(e.target.value)}
        required
        placeholder="https://www.youtube.com/watch?v=... or the 11-character ID"
      />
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
      <label htmlFor="bookSlug">Related book (optional)</label>
      <input
        id="bookSlug"
        className="input"
        value={bookSlug}
        onChange={(e) => setBookSlug(e.target.value)}
        placeholder="Book web address name, e.g. light-class-8-science"
      />
      <p style={{ marginTop: 16 }}>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Submit video for approval"}
        </button>
      </p>
      <p className="small muted">Your video will be PENDING until an admin approves it.</p>
    </form>
  );
}
