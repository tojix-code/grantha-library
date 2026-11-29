import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";


/** GET ?bookSlug&chapterIndex — margin notes for one chapter. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const url = new URL(req.url);
  const bookSlug = url.searchParams.get("bookSlug");
  const chapterIndex = Number(url.searchParams.get("chapterIndex"));
  if (!bookSlug || Number.isNaN(chapterIndex)) {
    return NextResponse.json(
      { error: "bookSlug and chapterIndex are required." },
      { status: 400 }
    );
  }

  const book = await prisma.book.findUnique({ where: { slug: bookSlug } });
  if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const notes = await prisma.readerNote.findMany({
    where: { userId: user.id, bookId: book.id, chapterIndex },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ notes });
}

/** POST { bookSlug, chapterIndex, text } — add a margin note. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  let body: { bookSlug?: string; chapterIndex?: number; text?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (
    !body.bookSlug ||
    typeof body.chapterIndex !== "number" ||
    !body.text?.trim()
  ) {
    return NextResponse.json(
      { error: "bookSlug, chapterIndex and text are required." },
      { status: 400 }
    );
  }

  const book = await prisma.book.findUnique({ where: { slug: body.bookSlug } });
  if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const note = await prisma.readerNote.create({
    data: {
      userId: user.id,
      bookId: book.id,
      chapterIndex: body.chapterIndex,
      text: body.text.trim(),
    },
  });
  return NextResponse.json({ note });
}
