import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import BookmarkButton from "@/components/BookmarkButton";
import Progress from "@/components/ui/progress";
import BookTabs from "@/components/BookTabs";
import ChapterAccordion from "@/components/ChapterAccordion";
import { coverPhotoFor, COVER_CLASS } from "@/components/BookCard";

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // The signed-in user and the book do not depend on each other, so
  // fetch them at the same time.
  const [user, book] = await Promise.all([
    getCurrentUser(),
    prisma.book.findUnique({
      where: { slug },
      include: {
        chapters: { orderBy: { index: "asc" } },
        _count: { select: { questions: true } },
      },
    }),
  ]);
  // Anyone can open an approved book. A pending or rejected book can
  // also be previewed by an admin or by the teacher who added it, so
  // they can check it before approval instead of hitting a 404.
  const canPreview =
    book?.status === "APPROVED" ||
    user?.role === "ADMIN" ||
    (user != null && book?.createdById === user.id);
  if (!book || !canPreview) notFound();

  const [progress, notes, bookmarked] = user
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
      ])
    : [null, [], null];

  const readSet = new Set(progress?.chaptersRead ?? []);
  const readCount = book.chapters.filter((c) => readSet.has(c.index)).length;
  const progressPct =
    book.chapters.length > 0
      ? Math.round((readCount / book.chapters.length) * 100)
      : 0;

  return (
    <div>
      <p>
        <Link href="/library">← Back to the library</Link>
      </p>
      {book.status !== "APPROVED" && (
        <p className="card" style={{ background: "var(--accent)", fontWeight: 600 }}>
          Preview: this book is {book.status.toLowerCase()} and awaiting admin
          approval. Students cannot see it yet.
        </p>
      )}
      <div className="card">
        <div className="book-detail">
          {coverPhotoFor(book.slug, book.cover) ? (
            <div className="book-cover book-cover-photo">
              <img
                className="cover-photo"
                src={coverPhotoFor(book.slug, book.cover)}
                alt=""
              />
              <span className="cover-class">{book.classLabel}</span>
              <h3 className="cover-title">{book.title}</h3>
            </div>
          ) : (
            <div className={`book-cover ${COVER_CLASS[book.cover] ?? "cover-teal"}`}>
              <span className="cover-class">{book.classLabel}</span>
              <h3 className="cover-title">{book.title}</h3>
              <span className="cover-glyph" aria-hidden="true">
                {book.glyph}
              </span>
            </div>
          )}
          <div className="book-detail-main">
            <h1>{book.title}</h1>
        <p className="muted">
          {book.author} · {book.classLabel}
        </p>
        <p>
          <span className="chip">{book.language}</span>
          <span className="chip">{book.subject}</span>
          <span className="chip">{book.classLabel}</span>
          {book.chapters.some((c) => c.pdfUrl) && (
            <span className="chip">
              {book.author === "NCERT"
                ? "Real NCERT PDF"
                : book.author === "KTBS"
                  ? "Real KTBS PDF"
                  : "Real PDF"}
            </span>
          )}
          <span className="chip amber">
            {book.chapters.length} chapters · {book._count.questions} quiz
            questions
          </span>
        </p>
        <p>{book.description}</p>
        {user && book.chapters.length > 0 && (
          <div style={{ margin: "12px 0" }}>
            <Progress value={progressPct} label={`${progressPct}% of chapters read`} />
            <p className="small muted">
              {readCount} of {book.chapters.length} chapters read ({progressPct}
              %)
            </p>
          </div>
        )}
        <p>
          <Link href={`/library/${slug}/read`} className="btn">
            Read
          </Link>{" "}
          {book._count.questions > 0 && (
            <Link href={`/quiz/${slug}`} className="btn outline-amber">
              Take quiz
            </Link>
          )}{" "}
          {user ? (
            <BookmarkButton bookSlug={slug} initialBookmarked={Boolean(bookmarked)} />
          ) : (
            <Link href="/login" className="btn ghost">
              Log in to save this book
            </Link>
          )}
            </p>
          </div>
        </div>
      </div>

      <BookTabs
        chapters={
          <ChapterAccordion
            slug={slug}
            chapters={book.chapters.map((c) => ({
              id: c.id,
              index: c.index,
              title: c.title,
              isPdf: Boolean(c.pdfUrl),
              read: Boolean(user && readSet.has(c.index)),
            }))}
          />
        }
        notes={
          user ? (
            notes.length === 0 ? (
              <p className="small muted">
                No notes yet — open a chapter and add a note while you read.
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
            )
          ) : null
        }
      />
    </div>
  );
}
