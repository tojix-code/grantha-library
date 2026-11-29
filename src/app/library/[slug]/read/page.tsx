import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import MarkReadButton from "@/components/MarkReadButton";
import ReaderNotes from "@/components/ReaderNotes";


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
          <div className="card">
            <p className="small muted">
              {book.title} · Chapter {chapterIndex + 1} of {book.chapters.length}
            </p>
            <h1>{chapter.title}</h1>
            {chapter.paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            <p style={{ marginTop: 16 }}>
              <MarkReadButton
                bookSlug={slug}
                chapterIndex={chapterIndex}
                alreadyRead={alreadyRead}
              />
            </p>
            <p style={{ marginTop: 16 }}>
              {prev !== null && (
                <Link
                  href={`/library/${slug}/read?chapter=${prev}`}
                  className="btn ghost"
                >
                  ← Previous chapter
                </Link>
              )}{" "}
              {next !== null && (
                <Link
                  href={`/library/${slug}/read?chapter=${next}`}
                  className="btn"
                >
                  Next chapter →
                </Link>
              )}
              {next === null && (
                <Link href={`/quiz/${slug}`} className="btn amber">
                  Finished? Take the quiz →
                </Link>
              )}
            </p>
          </div>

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
