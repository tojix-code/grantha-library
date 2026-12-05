import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BookmarkButton from "@/components/BookmarkButton";
import {
  getBookCoverPhoto,
  getDisplayBookTitle,
  getDisplayChapterTitle,
} from "@/components/BookCard";

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();

  const book = await prisma.book.findUnique({
    where: { slug },
    include: {
      chapters: { orderBy: { index: "asc" } },
      videos: {
        where: { status: "APPROVED" },
        select: { id: true, title: true, youtubeId: true, subject: true },
      },
      _count: {
        select: { questions: { where: { status: "APPROVED" } } },
      },
    },
  });
  if (!book || book.status !== "APPROVED") notFound();

  const [progress, notes, bookmarked, attempts] = user
    ? await Promise.all([
        prisma.readingProgress.findUnique({
          where: { userId_bookId: { userId: user.id, bookId: book.id } },
        }),
        prisma.readerNote.findMany({
          where: { userId: user.id, bookId: book.id },
          orderBy: { createdAt: "desc" },
        }),
        prisma.bookmark.findUnique({
          where: { userId_bookId: { userId: user.id, bookId: book.id } },
        }),
        prisma.quizAttempt.findMany({
          where: { userId: user.id, bookId: book.id, total: { gt: 0 } },
          select: { score: true, total: true },
        }),
      ])
    : [null, [], null, []];

  const readSet = new Set(progress?.chaptersRead ?? []);
  const readCount = book.chapters.filter((c) => readSet.has(c.index)).length;
  const progressPct =
    book.chapters.length > 0
      ? Math.round((readCount / book.chapters.length) * 100)
      : 0;
  const nextChapter =
    book.chapters.find((chapter) => !readSet.has(chapter.index)) ??
    book.chapters[0];
  const bestScore =
    attempts.length > 0
      ? Math.max(...attempts.map((attempt) => Math.round((attempt.score / attempt.total) * 100)))
      : null;
  const displayTitle = getDisplayBookTitle(
    book.title,
    book.subject,
    book.classLabel
  );
  const description =
    !book.description.trim() || book.description.trim().toLowerCase() === "book"
      ? `${book.classLabel} ${book.subject} textbook in ${book.language}.`
      : book.description;

  return (
    <div>
      <p>
        <Link href="/library">← Back to the library</Link>
      </p>
      <div className="card">
        <div className="book-detail-layout">
          <div className="book-cover book-cover-photo book-detail-cover">
            <img
              className="cover-photo"
              src={getBookCoverPhoto(book.cover, book.subject)}
              alt=""
              width={220}
              height={330}
              fetchPriority="high"
              decoding="async"
            />
            <span className="cover-class">{book.classLabel}</span>
            <h2 className="cover-title">{displayTitle}</h2>
          </div>
          <div className="book-detail-info">
            <h1>{displayTitle}</h1>
            <p className="muted">
              {book.author} · {book.classLabel}
            </p>
            <p>
              <span className="chip">{book.language}</span>
              <span className="chip">{book.subject}</span>
              <span className="chip">{book.classLabel}</span>
              {book.chapters.some((c) => c.pdfUrl) && (
                <span className="chip">PDF</span>
              )}
              <span className="chip amber">
                {book.chapters.length} chapters · {book._count.questions} quiz
                questions
              </span>
            </p>
            <p>{description}</p>
            {bestScore !== null && (
              <p className="small muted">Best quiz score: {bestScore}%</p>
            )}
            {user && book.chapters.length > 0 && (
              <div style={{ margin: "12px 0" }}>
                <div className="progress-bar">
                  <div style={{ width: `${progressPct}%` }} />
                </div>
                <p className="small muted">
                  {readCount} of {book.chapters.length} chapters read ({progressPct}%)
                </p>
              </div>
            )}
            <div className="book-detail-actions">
              <Link
                href={`/library/${slug}/read${nextChapter ? `?chapter=${nextChapter.index}` : ""}`}
                className="btn"
              >
                {progress ? "Continue reading" : "Start reading"}
              </Link>
              {book._count.questions > 0 && (
                <Link href={`/quiz/${slug}`} className="btn ghost">
                  Take quiz
                </Link>
              )}
              {user ? (
                <BookmarkButton
                  bookSlug={slug}
                  initialBookmarked={Boolean(bookmarked)}
                />
              ) : (
                <Link href="/login" className="btn ghost">
                  Log in to save this book
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Chapters</h2>
        {book.chapters.length === 0 ? (
          <p className="muted">No chapters yet.</p>
        ) : (
          <table className="table">
            <tbody>
              {book.chapters.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/library/${slug}/read?chapter=${c.index}`}>
                      {getDisplayChapterTitle(c.title, c.index)}
                    </Link>{" "}
                    {c.pdfUrl && <span className="chip">PDF</span>}
                  </td>
                  <td style={{ width: 90 }}>
                    {user && readSet.has(c.index) ? "✓ Read" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {book.videos.length > 0 && (
        <div className="card">
          <h2>Related videos</h2>
          <ul className="related-videos">
            {book.videos.map((video) => (
              <li key={video.id}>
                <a
                  href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {video.title}
                </a>
                <span className="chip">{video.subject}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {user && (
        <div className="card">
          <h2>My margin notes</h2>
          {notes.length === 0 ? (
            <p className="small muted">
              No notes yet. Open a chapter and add a note while you read.
            </p>
          ) : (
            <ul style={{ paddingLeft: 18 }}>
              {notes.map((n) => (
                <li key={n.id} style={{ marginBottom: 8 }}>
                  {n.text}
                  <br />
                  <span className="small muted">
                    Chapter {n.chapterIndex + 1} ·{" "}
                    {new Date(n.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
