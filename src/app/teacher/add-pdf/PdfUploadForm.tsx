"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";

const LANGUAGES = ["Kannada", "Hindi", "English"];

export default function PdfUploadForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("English");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");
    if (!file) {
      setError("Choose a PDF file first.");
      return;
    }
    if (file.type !== "application/pdf") {
      setError("Only PDF files are accepted.");
      return;
    }
    setBusy(true);
    try {
      setStatus("Uploading the PDF…");
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/blob-upload",
      });
      setStatus("Saving the book…");
      const res = await fetch("/api/teacher/pdf-books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, author, language, subject, classNum, description, pdfUrl: blob.url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not save the book.");
        setStatus("");
        setBusy(false);
        return;
      }
      router.push("/teacher");
      router.refresh();
    } catch {
      setError("The upload failed. Please try again.");
      setStatus("");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      {status && <p className="small muted">{status}</p>}
      <label htmlFor="title">Book title</label>
      <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <label htmlFor="author">Author</label>
      <input id="author" className="input" value={author} onChange={(e) => setAuthor(e.target.value)} required placeholder="e.g. NCERT" />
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
      <label htmlFor="file">PDF file</label>
      <input
        id="file"
        className="input"
        type="file"
        accept="application/pdf"
        required
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {file && (
        <p className="small muted">
          {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
        </p>
      )}
      <p style={{ marginTop: 16 }}>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Uploading…" : "Upload PDF for approval"}
        </button>
      </p>
      <p className="small muted">
        Your PDF will be PENDING until an admin approves it. Then students can read it in the 3D reader.
      </p>
    </form>
  );
}
