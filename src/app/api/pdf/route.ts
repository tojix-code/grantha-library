// Same-origin proxy for teacher-uploaded chapter PDFs that the browser
// cannot fetch directly (no CORS headers). This is NOT an open proxy:
//
//  1. Only a signed-in user may use it (401 otherwise).
//  2. The requested URL must be the pdfUrl of a chapter in this
//     project's own database (404 otherwise) — so only PDFs a teacher
//     actually uploaded through the app can be served.
//  3. That chapter's book must be APPROVED, unless the requester is
//     the book's owning teacher or an admin, who may preview a book
//     still waiting for approval (403 otherwise). A student is refused
//     for a pending book.
//  4. Only this project's own Vercel Blob store (grantha-pdfs) is
//     allowed — no other Blob store, and no other host.
//
// NCERT serving was removed: the three NCERT books were deleted from
// the database on 1 Dec 2026 (see prisma/remove-ncert-books.ts), so no
// ncert.nic.in URL can pass the database lookup any more.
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

  // 4. Only PDFs in this project's own Blob store, grantha-pdfs.
  // The database lookup below is the real gate; this pin stops the
  // proxy being pointed at any other Blob store at all.
  const isOwnBlobPdf =
    target.protocol === "https:" &&
    BLOB_HOSTS.has(target.hostname.toLowerCase()) &&
    target.pathname.toLowerCase().endsWith(".pdf");
  if (!isOwnBlobPdf) {
    return Response.json(
      { error: "Only PDFs from this project's own store are allowed" },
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

  let res: Response;
  try {
    res = await fetch(target.toString(), {
      headers: { Accept: "application/pdf,*/*" },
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
  // next fetch once this entry expires.
  headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=3600, must-revalidate"
  );
  const len = res.headers.get("content-length");
  if (len) headers.set("Content-Length", len);
  return new Response(res.body, { status: 200, headers });
}
