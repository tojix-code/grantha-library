"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { toast } from "@/components/Toaster";

const LANGUAGES = ["Kannada", "Hindi", "English"];
const FILE_TYPES = [
  "application/pdf",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_BYTES = 25 * 1024 * 1024;

export default function NoteForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [language, setLanguage] = useState("English");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!picked) return;
    setError("");
    if (!FILE_TYPES.includes(picked.type)) {
      setError("Please choose a PDF, PPT or Word file.");
      return;
    }
    if (picked.size > MAX_FILE_BYTES) {
      setError("The file must be smaller than 25 MB.");
      return;
    }
    setUploading(true);
    try {
      const blob = await upload(
        `study-notes/${Date.now()}-${picked.name}`,
        picked,
        { access: "public", handleUploadUrl: "/api/note-file-upload" }
      );
      setFileUrl(blob.url);
      setFileName(picked.name);
      toast("File attached");
    } catch {
      setError("The file upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/teacher/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, subject, classNum, language, fileUrl, fileName }),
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
      <textarea id="body" className="input" rows={12} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write the study note here — key points, definitions, examples. You can also attach a PDF or PPT below instead of writing." />
      <label>Attach a file (optional)</label>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <label htmlFor="note-file" className="btn ghost small" style={{ cursor: "pointer" }}>
          {uploading ? "Uploading…" : fileName ? "Change file" : "Attach PDF / PPT"}
        </label>
        <input
          id="note-file"
          type="file"
          accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf"
          onChange={pickFile}
          disabled={uploading}
          style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }}
        />
        {fileName && (
          <>
            <span className="chip amber">📎 {fileName}</span>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                setFileUrl(null);
                setFileName(null);
              }}
            >
              Remove
            </button>
          </>
        )}
        <span className="small muted">PDF, PPT or Word notes related to the book, up to 25 MB.</span>
      </div>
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
        <button className="btn" type="submit" disabled={busy || uploading}>
          {busy ? "Saving…" : "Submit note for approval"}
        </button>
      </p>
      <p className="small muted">Your note will be PENDING until an admin approves it.</p>
    </form>
  );
}
