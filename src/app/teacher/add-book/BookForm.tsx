"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import NcertPicker, { type NcertBook } from "./NcertPicker";
import KtbsPicker, { type KtbsBook } from "./KtbsPicker";
import { resizeImage } from "@/lib/resize-image";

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

type ChapterUpload =
  | { status: "uploading"; fileName: string }
  | { status: "done"; fileName: string; blobUrl: string }
  | { status: "error"; fileName: string; message: string };

export default function BookForm() {
  const router = useRouter();
  const [source, setSource] = useState<"manual" | "ncert" | "ktbs">("manual");
  const [ncert, setNcert] = useState<NcertBook | null>(null);
  const [ktbs, setKtbs] = useState<KtbsBook | null>(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [language, setLanguage] = useState("English");
  const [subject, setSubject] = useState("");
  const [classNum, setClassNum] = useState(6);
  const [description, setDescription] = useState("");
  const [chapters, setChapters] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  /** Per-chapter uploads, keyed by chapter index (0-based). A chapter
   * with a finished upload opens in the 3D reader; one without it
   * falls back to the NCERT link. */
  const [uploads, setUploads] = useState<Record<number, ChapterUpload>>({});
  /** The one PDF upload for a KTBS book. A KTBS book is a single whole
   * PDF, so it imports as one chapter; an uploaded copy opens in the
   * 3D reader, otherwise it falls back to the KTBS link. */
  const [ktbsUpload, setKtbsUpload] = useState<ChapterUpload | null>(null);
  /** Optional cover image. When uploaded, it shows on the book card
   * in the library, cropped to the 2:3 cover shape. Without one,
   * the book gets the plain colour tile cover. */
  const [coverUpload, setCoverUpload] = useState<ChapterUpload | null>(null);

  function selectNcert(book: NcertBook) {
    setNcert(book);
    setUploads({});
    setTitle(book.title);
    setAuthor("NCERT");
    setLanguage(ncertLanguage(book.language_code));
    setSubject(book.subject);
    setClassNum(book.class_level);
    setDescription(
      `NCERT textbook — ${book.title}, Class ${book.class_level} ${book.subject} (${book.language}).`
    );
  }

  function selectKtbs(book: KtbsBook) {
    setKtbs(book);
    setKtbsUpload(null);
    setTitle(book.title);
    setAuthor("KTBS");
    setLanguage("Kannada");
    setSubject(book.subject);
    setClassNum(book.class_level);
    setDescription(
      `KTBS textbook — ${book.title}, Class ${book.class_level} ${book.subject} (Kannada).`
    );
  }

  async function uploadKtbsPdf(file: File) {
    if (file.type !== "application/pdf") {
      setKtbsUpload({
        status: "error",
        fileName: file.name,
        message: "Only PDF files are accepted.",
      });
      return;
    }
    setKtbsUpload({ status: "uploading", fileName: file.name });
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/blob-upload",
      });
      setKtbsUpload({ status: "done", fileName: file.name, blobUrl: blob.url });
    } catch {
      setKtbsUpload({
        status: "error",
        fileName: file.name,
        message: "Upload failed. Please try again.",
      });
    }
  }

  async function uploadCover(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setCoverUpload({
        status: "error",
        fileName: file.name,
        message: "Only JPG, PNG or WebP images are accepted.",
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setCoverUpload({
        status: "error",
        fileName: file.name,
        message: "The cover image must be 2 MB or smaller.",
      });
      return;
    }
    setCoverUpload({ status: "uploading", fileName: file.name });
    try {
      const resized = await resizeImage(file, 600);
      const blob = await upload(resized.name, resized, {
        access: "public",
        handleUploadUrl: "/api/cover-upload",
      });
      setCoverUpload({ status: "done", fileName: file.name, blobUrl: blob.url });
    } catch {
      setCoverUpload({
        status: "error",
        fileName: file.name,
        message: "Upload failed. Please try again.",
      });
    }
  }

  async function uploadChapter(index: number, file: File) {
    if (file.type !== "application/pdf") {
      setUploads((prev) => ({
        ...prev,
        [index]: {
          status: "error",
          fileName: file.name,
          message: "Only PDF files are accepted.",
        },
      }));
      return;
    }
    setUploads((prev) => ({
      ...prev,
      [index]: { status: "uploading", fileName: file.name },
    }));
    try {
      const blob = await upload(file.name, file, {
        access: "public",
        handleUploadUrl: "/api/blob-upload",
      });
      setUploads((prev) => ({
        ...prev,
        [index]: { status: "done", fileName: file.name, blobUrl: blob.url },
      }));
    } catch {
      setUploads((prev) => ({
        ...prev,
        [index]: {
          status: "error",
          fileName: file.name,
          message: "Upload failed. Please try again.",
        },
      }));
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const coverUrl =
      coverUpload && coverUpload.status === "done"
        ? coverUpload.blobUrl
        : undefined;
    const body =
      source === "ncert" && ncert
        ? {
            title,
            author,
            language,
            subject,
            classNum,
            description,
            coverUrl,
            // Chapters the teacher uploaded open in the 3D reader;
            // the rest keep the NCERT link.
            pdfChapters: ncertChapters(ncert).map((c, i) => {
              const up = uploads[i];
              return {
                title: c.title,
                pdfUrl:
                  up && up.status === "done" ? up.blobUrl : c.pdfUrl,
              };
            }),
          }
        : source === "ktbs" && ktbs
          ? {
              title,
              author,
              language,
              subject,
              classNum,
              description,
              coverUrl,
              // A KTBS book is one whole PDF, so one chapter. An
              // uploaded copy opens in the 3D reader; otherwise the
              // chapter keeps the KTBS link.
              pdfChapters: [
                {
                  title,
                  pdfUrl:
                    ktbsUpload && ktbsUpload.status === "done"
                      ? ktbsUpload.blobUrl
                      : ktbs.pdf_url,
                },
              ],
            }
          : { title, author, language, subject, classNum, description, coverUrl, chapters };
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

  const chapterList = ncert ? ncertChapters(ncert) : [];
  const uploadedCount = chapterList.filter(
    (c, i) => uploads[i]?.status === "done"
  ).length;
  const anyUploading = chapterList.some(
    (c, i) => uploads[i]?.status === "uploading"
  );
  const ktbsUploading = ktbsUpload?.status === "uploading";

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
        <button
          type="button"
          className="btn small"
          aria-pressed={source === "ktbs"}
          style={
            source === "ktbs"
              ? undefined
              : { background: "transparent", color: "var(--ink)" }
          }
          onClick={() => setSource("ktbs")}
        >
          KTBS — pick from the catalogue
        </button>
      </div>

      {source === "ncert" && (
        <>
          <NcertPicker onSelect={selectNcert} selectedId={ncert?.external_id} />
          {ncert && (
            <>
              <p className="small muted" style={{ marginTop: 12 }}>
                {ncert.chapter_count} chapters will be imported from NCERT.
                Download each chapter PDF, then upload it here, and that
                chapter opens in the 3D reader. Chapters you do not upload
                still work, but they open as a PDF on NCERT&apos;s site.
                You can still edit the details below before submitting.
              </p>
              <div style={{ marginTop: 16 }}>
                <label style={{ display: "block", marginBottom: 8 }}>
                  Chapter PDFs — download, then upload
                </label>
                <p className="small muted" style={{ margin: "0 0 12px" }}>
                  {uploadedCount} of {chapterList.length} chapters uploaded
                  for the 3D reader.
                </p>
                {ncert.full_book_zip_url && (
                  <p style={{ margin: "0 0 12px" }}>
                    <a
                      href={ncert.full_book_zip_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn small"
                    >
                      Download full book (ZIP)
                    </a>{" "}
                    <span className="small muted">
                      One file with all {ncert.chapter_count} chapters.
                      Extract it, then upload the chapter PDFs below.
                    </span>
                  </p>
                )}
                <div style={{ display: "grid", gap: 10 }}>
                  {chapterList.map((c, i) => {
                    const up = uploads[i];
                    return (
                      <div
                        key={i}
                        className="card"
                        style={{ margin: 0, padding: 12 }}
                      >
                        <p style={{ margin: "0 0 6px" }}>
                          <strong>{c.title}</strong>
                        </p>
                        <p style={{ margin: "0 0 8px" }}>
                          <a
                            href={c.pdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn small ghost"
                          >
                            Download PDF
                          </a>
                        </p>
                        <label
                          htmlFor={`chapter-file-${i}`}
                          className="small muted"
                          style={{ display: "block", marginBottom: 4 }}
                        >
                          Upload the downloaded PDF
                        </label>
                        <input
                          id={`chapter-file-${i}`}
                          className="input"
                          type="file"
                          accept="application/pdf"
                          disabled={up?.status === "uploading"}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) uploadChapter(i, file);
                          }}
                        />
                        {up?.status === "uploading" && (
                          <p className="small muted" style={{ margin: "6px 0 0" }}>
                            Uploading {up.fileName}…
                          </p>
                        )}
                        {up?.status === "done" && (
                          <p className="small" style={{ margin: "6px 0 0" }}>
                            Uploaded: {up.fileName} — this chapter will open in
                            the 3D reader.
                          </p>
                        )}
                        {up?.status === "error" && (
                          <p className="small" style={{ margin: "6px 0 0", color: "var(--red, #c0392b)" }}>
                            {up.message}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {source === "ktbs" && (
        <>
          <KtbsPicker onSelect={selectKtbs} selectedId={ktbs?.external_id} />
          {ktbs && (
            <>
              <p className="small muted" style={{ marginTop: 12 }}>
                This KTBS book is one whole PDF. Download it, then upload it
                here, and it opens in the 3D reader. If you do not upload it,
                it still works, but it opens as a PDF on KTBS&apos;s site.
                You can still edit the details below before submitting.
              </p>
              <div style={{ marginTop: 16 }}>
                <label style={{ display: "block", marginBottom: 8 }}>
                  Book PDF — download, then upload
                </label>
                <div className="card" style={{ margin: 0, padding: 12 }}>
                  <p style={{ margin: "0 0 8px" }}>
                    <a
                      href={ktbs.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn small ghost"
                    >
                      Download PDF
                    </a>
                  </p>
                  <label
                    htmlFor="ktbs-file"
                    className="small muted"
                    style={{ display: "block", marginBottom: 4 }}
                  >
                    Upload the downloaded PDF
                  </label>
                  <input
                    id="ktbs-file"
                    className="input"
                    type="file"
                    accept="application/pdf"
                    disabled={ktbsUpload?.status === "uploading"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadKtbsPdf(file);
                    }}
                  />
                  {ktbsUpload?.status === "uploading" && (
                    <p className="small muted" style={{ margin: "6px 0 0" }}>
                      Uploading {ktbsUpload.fileName}…
                    </p>
                  )}
                  {ktbsUpload?.status === "done" && (
                    <p className="small" style={{ margin: "6px 0 0" }}>
                      Uploaded: {ktbsUpload.fileName} — this book will open in
                      the 3D reader.
                    </p>
                  )}
                  {ktbsUpload?.status === "error" && (
                    <p className="small" style={{ margin: "6px 0 0", color: "var(--red, #c0392b)" }}>
                      {ktbsUpload.message}
                    </p>
                  )}
                </div>
              </div>
            </>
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
      <label htmlFor="cover-file">Cover image (optional)</label>
      <p className="small muted" style={{ margin: "0 0 8px" }}>
        Add a cover picture for this book, like the photo covers in the
        library. A tall picture works best; it is cropped to the cover
        shape automatically. JPG, PNG or WebP, up to 2 MB. Leave it
        empty and the book gets a plain colour cover.
      </p>
      <input
        id="cover-file"
        className="input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={coverUpload?.status === "uploading"}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) uploadCover(file);
        }}
      />
      {coverUpload?.status === "uploading" && (
        <p className="small muted" style={{ margin: "6px 0 0" }}>
          Uploading {coverUpload.fileName}…
        </p>
      )}
      {coverUpload?.status === "error" && (
        <p className="small" style={{ margin: "6px 0 0", color: "var(--red, #c0392b)" }}>
          {coverUpload.message}
        </p>
      )}
      {coverUpload?.status === "done" && (
        <div style={{ marginTop: 12 }}>
          <p className="small muted" style={{ margin: "0 0 8px" }}>
            Cover preview, exactly as it will look in the library:
          </p>
          <div className="book-cover book-cover-photo">
            <img className="cover-photo" src={coverUpload.blobUrl} alt="" />
            <span className="cover-class">Class {classNum}</span>
            <h3 className="cover-title">{title || "Book title"}</h3>
          </div>
          <p style={{ margin: "8px 0 0" }}>
            <button
              type="button"
              className="btn small ghost"
              onClick={() => setCoverUpload(null)}
            >
              Remove cover
            </button>
          </p>
        </div>
      )}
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
      ) : source === "ncert" ? (
        <p className="small muted">
          {ncert
            ? `Chapters come from NCERT: ${ncert.chapter_count} chapter PDFs, one per chapter.`
            : "Pick an NCERT book above and the chapters will be filled in for you."}
        </p>
      ) : (
        <p className="small muted">
          {ktbs
            ? "This KTBS book is one whole PDF, so it imports as a single chapter."
            : "Pick a KTBS book above and the chapter will be filled in for you."}
        </p>
      )}
      <p style={{ marginTop: 16 }}>
        <button
          className="btn"
          type="submit"
          disabled={busy || anyUploading || ktbsUploading || coverUpload?.status === "uploading" || (source === "ncert" && !ncert) || (source === "ktbs" && !ktbs)}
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
