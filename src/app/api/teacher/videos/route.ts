import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

/** Pull the 11-character YouTube video ID out of a watch URL, short link, embed link, or a bare ID. */
export function parseYoutubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|v\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only teachers can add videos." }, { status: 403 });
  }

  let body: {
    title?: string;
    youtube?: string;
    youtubeId?: string;
    language?: string;
    subject?: string;
    classNum?: number;
    bookSlug?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const title = (body.title ?? "").trim();
  const language = (body.language ?? "").trim();
  const subject = (body.subject ?? "").trim();
  const classNum = Number(body.classNum);
  const youtubeId = parseYoutubeId(body.youtube ?? body.youtubeId ?? "");

  if (!title || !language || !subject) {
    return NextResponse.json({ error: "Title, language and subject are required." }, { status: 400 });
  }
  if (!youtubeId) {
    return NextResponse.json({ error: "That does not look like a YouTube link or video ID." }, { status: 400 });
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }

  let bookId: string | null = null;
  if (body.bookSlug) {
    const book = await prisma.book.findUnique({ where: { slug: body.bookSlug.trim() } });
    if (!book) return NextResponse.json({ error: "No book with that slug." }, { status: 400 });
    bookId = book.id;
  }

  const video = await prisma.video.create({
    data: {
      title,
      youtubeId,
      watchUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
      language,
      subject,
      classNum,
      classLabel: `Class ${classNum}`,
      bookId,
      status: "PENDING",
      createdById: user.id,
    },
    select: { id: true, title: true, youtubeId: true, status: true },
  });

  return NextResponse.json({ video }, { status: 201 });
}
