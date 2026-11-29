import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";


/** POST { bookSlug } — toggle a bookmark. Returns { bookmarked }. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  let body: { bookSlug?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.bookSlug) {
    return NextResponse.json({ error: "bookSlug is required." }, { status: 400 });
  }

  const book = await prisma.book.findUnique({ where: { slug: body.bookSlug } });
  if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const existing = await prisma.bookmark.findUnique({
    where: { userId_bookId: { userId: user.id, bookId: book.id } },
  });

  if (existing) {
    await prisma.bookmark.delete({
      where: { userId_bookId: { userId: user.id, bookId: book.id } },
    });
    return NextResponse.json({ bookmarked: false });
  }

  await prisma.bookmark.create({
    data: { userId: user.id, bookId: book.id },
  });
  return NextResponse.json({ bookmarked: true });
}
