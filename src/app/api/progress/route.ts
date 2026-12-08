import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkReadingBadges, recordActivity } from "@/lib/gamification";


/** POST { bookSlug, chapterIndex } — mark a chapter as read. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  let body: { bookSlug?: string; chapterIndex?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.bookSlug || typeof body.chapterIndex !== "number") {
    return NextResponse.json(
      { error: "bookSlug and chapterIndex are required." },
      { status: 400 }
    );
  }

  const book = await prisma.book.findUnique({
    where: { slug: body.bookSlug },
    include: { _count: { select: { chapters: true } } },
  });
  if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });
  // Pending books are off-limits except to their owner and admins.
  if (book.status !== "APPROVED" && user.role !== "ADMIN" && book.createdById !== user.id) {
    return NextResponse.json({ error: "This book is not approved yet." }, { status: 403 });
  }
  if (body.chapterIndex < 0 || body.chapterIndex >= book._count.chapters) {
    return NextResponse.json({ error: "Chapter not found." }, { status: 400 });
  }

  const existing = await prisma.readingProgress.findUnique({
    where: { userId_bookId: { userId: user.id, bookId: book.id } },
  });
  const chaptersRead = existing?.chaptersRead ?? [];
  if (!chaptersRead.includes(body.chapterIndex)) {
    chaptersRead.push(body.chapterIndex);
  }

  const progress = await prisma.readingProgress.upsert({
    where: { userId_bookId: { userId: user.id, bookId: book.id } },
    create: {
      userId: user.id,
      bookId: book.id,
      chaptersRead,
      lastChapter: body.chapterIndex,
    },
    update: {
      chaptersRead,
      lastChapter: body.chapterIndex,
    },
  });

  await recordActivity(user.id);
  await checkReadingBadges(user.id, book.id);

  return NextResponse.json({
    ok: true,
    chaptersRead: progress.chaptersRead,
    lastChapter: progress.lastChapter,
  });
}
