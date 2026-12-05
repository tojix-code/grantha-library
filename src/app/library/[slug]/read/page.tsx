import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ReaderChapter from "@/components/ReaderChapter";
import PdfReaderChapter from "@/components/PdfReaderChapter";
import ReaderNotes from "@/components/ReaderNotes";
import {
  getDisplayBookTitle,
  getDisplayChapterTitle,
} from "@/components/BookCard";

export default async function ReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ chapter?: string }>;
}) {
  const user = await requireUser();
  const { slug } = await params;
  const sp = await searchParams;

  const book = await prisma.book.findUnique({
    where: { slug },
    include: { chapters: { orderBy: { index: "asc" } } },
  });
  if (!book || book.status !== "APPROVED") notFound();

  const requested = sp.chapter ? parseInt(sp.chapter, 10) : 0;
  const chapterIndex = Number.isNaN(requested)
    ? 0
    : Math.min(Math.max(0, requested), Math.max(0, book.chapters.length - 1));
  const chapter = book.chapters[chapterIndex];
  const displayTitle = getDisplayBookTitle(
    book.title,
    book.subject,
    book.classLabel
  );
  const displayChapterTitle = chapter
    ? getDisplayChapterTitle(chapter.title, chapter.index)
    : "";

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
        <Link href={`/library/${slug}`}>← Back to {displayTitle}</Link>
      </p>

      {!chapter ? (
        <div className="card">
          <p>This book has no chapters yet.</p>
        </div>
      ) : (
        <>
          {chapter.pdfUrl ? (
            <PdfReaderChapter
              bookSlug={slug}
              bookTitle={displayTitle}
              chapterTitle={displayChapterTitle}
              chapterLabel={`Chapter ${chapterIndex + 1} of ${book.chapters.length}`}
              pdfUrl={chapter.pdfUrl}
              chapterIndex={chapterIndex}
              alreadyRead={alreadyRead}
              prev={prev}
              next={next}
            />
          ) : (
            <ReaderChapter
              bookSlug={slug}
              bookTitle={displayTitle}
              chapterTitle={displayChapterTitle}
              chapterLabel={`Chapter ${chapterIndex + 1} of ${book.chapters.length}`}
              paragraphs={chapter.paragraphs}
              chapterIndex={chapterIndex}
              alreadyRead={alreadyRead}
              prev={prev}
              next={next}
            />
          )}

          <div className="card">
            <h2>Margin notes for this chapter</h2>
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
