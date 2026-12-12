import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ReaderChapter from "@/components/ReaderChapter";
import PdfReaderChapter from "@/components/PdfReaderChapter";
import ExternalPdfChapter from "@/components/ExternalPdfChapter";
import ReaderNotes from "@/components/ReaderNotes";

/** An NCERT chapter PDF lives on ncert.nic.in, not in this project's
 * Blob store. The server cannot reach NCERT at all, so the proxy and
 * the 3D reader cannot load it — those chapters are shown in the
 * page with the browser's own PDF viewer instead. */
function isExternalPdf(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return !host.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}


export default async function ReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ chapter?: string }>;
}) {
  // The session lookup and the book lookup do not depend on each
  // other, so run them at the same time instead of one after another.
  // Each is a database round trip, and waiting for them in turn was
  // the slowest part of opening a chapter.
  const [{ slug }, sp] = await Promise.all([params, searchParams]);

  const [user, book] = await Promise.all([
    requireUser(),
    prisma.book.findUnique({
      where: { slug },
      include: { chapters: { orderBy: { index: "asc" } } },
    }),
  ]);
  // Same preview rule as the book page: an admin or the teacher who
  // added the book can open the reader while it is still pending.
  const canPreview =
    book?.status === "APPROVED" ||
    user.role === "ADMIN" ||
    book?.createdById === user.id;
  if (!book || !canPreview) notFound();

  const requested = sp.chapter ? parseInt(sp.chapter, 10) : 0;
  const chapterIndex = Number.isNaN(requested)
    ? 0
    : Math.min(Math.max(0, requested), Math.max(0, book.chapters.length - 1));
  const chapter = book.chapters[chapterIndex];

  const [progress, notes] = await Promise.all([
    prisma.readingProgress.findUnique({
      where: { userId_bookId: { userId: user.id, bookId: book.id } },
    }),
    chapter
      ? prisma.readerNote.findMany({
          where: {
            userId: user.id,
            bookId: book.id,
            chapterIndex,
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const alreadyRead = progress?.chaptersRead.includes(chapterIndex) ?? false;
  const prev = chapterIndex > 0 ? chapterIndex - 1 : null;
  const next =
    chapterIndex < book.chapters.length - 1 ? chapterIndex + 1 : null;

  return (
    <div>
      <p>
        <Link href={`/library/${slug}`}>← Back to {book.title}</Link>
      </p>

      {!chapter ? (
        <div className="card">
          <p>This book has no chapters yet.</p>
        </div>
      ) : (
        <>
          {chapter.pdfUrl ? (
            isExternalPdf(chapter.pdfUrl) ? (
              <ExternalPdfChapter
                bookSlug={slug}
                bookTitle={book.title}
                chapterTitle={chapter.title}
                chapterLabel={`Chapter ${chapterIndex + 1} of ${book.chapters.length}`}
                pdfUrl={chapter.pdfUrl}
                chapterIndex={chapterIndex}
                alreadyRead={alreadyRead}
                prev={prev}
                next={next}
              />
            ) : (
              <PdfReaderChapter
                bookSlug={slug}
                bookTitle={book.title}
                chapterTitle={chapter.title}
                chapterLabel={`Chapter ${chapterIndex + 1} of ${book.chapters.length}`}
                pdfUrl={chapter.pdfUrl}
                chapterIndex={chapterIndex}
                alreadyRead={alreadyRead}
                prev={prev}
                next={next}
                source={book.author}
              />
            )
          ) : (
            <ReaderChapter
              bookSlug={slug}
              bookTitle={book.title}
              chapterTitle={chapter.title}
              chapterLabel={`Chapter ${chapterIndex + 1} of ${book.chapters.length}`}
              paragraphs={chapter.paragraphs}
              chapterIndex={chapterIndex}
              alreadyRead={alreadyRead}
              prev={prev}
              next={next}
            />
          )}

          <div className="card">
            <h2>Margin notes — this chapter</h2>
            <ReaderNotes
              bookSlug={slug}
              chapterIndex={chapterIndex}
              initialNotes={notes.map((n) => ({
                id: n.id,
                text: n.text,
                chapterIndex: n.chapterIndex,
                createdAt: n.createdAt.toISOString(),
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}
