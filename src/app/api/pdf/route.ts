// Same-origin proxy for chapter PDFs that the browser cannot fetch
// directly (no CORS headers). This is NOT an open proxy:
//
//  1. Only a signed-in user may use it (401 otherwise).
//  2. The requested URL must be the pdfUrl of a chapter in this
//     project's own database (404 otherwise) — so only PDFs a teacher
//     actually added through the app can be served.
//  3. That chapter's book must be APPROVED, unless the requester is
//     the book's owning teacher or an admin, who may preview a book
//     still waiting for approval (403 otherwise). A student is refused
//     for a pending book.
//  4. Only two hosts are allowed: this project's own Vercel Blob
//     store (grantha-pdfs), and ncert.nic.in for NCERT textbook
//     chapters imported through the teacher NCERT picker. The
//     database lookup is the real gate — a teacher can only put an
//     NCERT URL into the database by importing a book from the
//     catalogue, so no other host and no arbitrary URL can be
//     reached through here.
//
// The PDF bytes stay where they are — nothing is copied or stored
// here — and the response is cached only briefly, so a deleted or
// unapproved PDF stops being served promptly.
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// Public hosts of this project's own Vercel Blob store, grantha-pdfs
// (store id store_YOaMmm7Mn6VN8Lwr). Vercel Blob serves a store from
// https://<store-id>.public.blob.vercel-storage.com, where the store id
// is the id embedded in the store's read/write token; the dashboard
// shows the same id with a "store_" prefix. Both spellings name this
// one store and no other, so both are listed — if a real uploaded PDF
// URL shows only one of them in use, drop the other.
const BLOB_HOSTS = new Set([
  "yoammm7mn6vn8lwr.public.blob.vercel-storage.com",
  "store_yoammm7mn6vn8lwr.public.blob.vercel-storage.com",
]);

// NCERT's own site, for textbook chapters imported through the
// teacher NCERT picker. Only exact chapter PDF paths are allowed.
const NCERT_HOST = "ncert.nic.in";

export async function GET(request: Request) {
  // 1. Only a signed-in user may fetch a PDF through this proxy.
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("url");
  if (!raw) {
    return Response.json({ error: "Missing url" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return Response.json({ error: "Bad url" }, { status: 400 });
  }

  // 4. Only PDFs in this project's own Blob store, grantha-pdfs,
  // or NCERT textbook chapter PDFs imported through the app.
  // The database lookup below is the real gate; this pin stops the
  // proxy being pointed at any other host at all.
  const host = target.hostname.toLowerCase();
  const isOwnBlobPdf =
    target.protocol === "https:" &&
    BLOB_HOSTS.has(host) &&
    target.pathname.toLowerCase().endsWith(".pdf");
  const isNcertPdf =
    target.protocol === "https:" &&
    host === NCERT_HOST &&
    /^\/textbook\/pdf\/[^/]+\.pdf$/i.test(target.pathname);
  if (!isOwnBlobPdf && !isNcertPdf) {
    return Response.json(
      { error: "Only PDFs from this project's own store or NCERT are allowed" },
      { status: 400 }
    );
  }

  // 2. The PDF must belong to a chapter in this project's database.
  // The reader passes the chapter's stored pdfUrl verbatim; accept
  // the raw query value and its normalised form in case the two
  // differ only in encoding.
  const chapter = await prisma.chapter.findFirst({
    where: {
      OR: [{ pdfUrl: raw }, { pdfUrl: target.toString() }],
    },
    include: {
      book: { select: { status: true, createdById: true } },
    },
  });
  if (!chapter || !chapter.book) {
    return Response.json({ error: "Unknown PDF" }, { status: 404 });
  }

  // 3. A pending (or rejected) book may only be previewed by its
  // owning teacher or an admin. Everyone else — including students —
  // may only read approved books.
  if (chapter.book.status !== "APPROVED") {
    const isOwner = chapter.book.createdById === user.id;
    if (user.role !== "ADMIN" && !isOwner) {
      return Response.json(
        { error: "This book is waiting for approval" },
        { status: 403 }
      );
    }
  }

  // Forward the reader's Range header so pdf.js can fetch the book
  // in pieces: the first pages arrive after a small download instead
  // of waiting for the whole file (textbook PDFs run to many MB).
  // All the checks above still run on every piece requested.
  const range = request.headers.get("range");
  let res: Response;
  try {
    res = await fetch(target.toString(), {
      headers: {
        Accept: "application/pdf,*/*",
        ...(range ? { Range: range } : {}),
      },
    });
  } catch {
    return Response.json(
      { error: "Could not reach the PDF" },
      { status: 502 }
    );
  }
  if (!res.ok || !res.body) {
    return Response.json(
      { error: `The PDF server returned ${res.status}` },
      { status: 502 }
    );
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  // Short cache only: a deleted or unapproved PDF must stop being
  // served promptly, and the database check above runs again on the
  // next fetch once this entry expires. Partial (206) responses are
  // kept out of shared caches so a cached piece can never be served
  // in place of a different piece or the whole file.
  headers.set(
    "Cache-Control",
    res.status === 206
      ? "private, max-age=3600, must-revalidate"
      : "public, max-age=3600, s-maxage=3600, must-revalidate"
  );
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  const acceptRanges = res.headers.get("accept-ranges");
  if (acceptRanges) headers.set("Accept-Ranges", acceptRanges);
  const contentRange = res.headers.get("content-range");
  if (contentRange) headers.set("Content-Range", contentRange);
  return new Response(res.body, { status: res.status, headers });
}
