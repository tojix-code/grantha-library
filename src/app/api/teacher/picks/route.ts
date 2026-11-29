import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function isTeacher(user: { role: string }) {
  return user.role === "TEACHER" || user.role === "ADMIN";
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can manage picks." }, { status: 403 });

  const picks = await prisma.teacherPick.findMany({
    where: { teacherId: user.id },
    include: { book: { select: { id: true, title: true, slug: true, language: true, classNum: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ picks });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can manage picks." }, { status: 403 });

  let body: { bookSlug?: string; note?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const bookSlug = (body.bookSlug ?? "").trim();
  if (!bookSlug) return NextResponse.json({ error: "Pick a book." }, { status: 400 });

  const book = await prisma.book.findUnique({ where: { slug: bookSlug } });
  if (!book) return NextResponse.json({ error: "No book with that slug." }, { status: 404 });
  if (book.status !== "APPROVED") {
    return NextResponse.json({ error: "Only approved books can be picked." }, { status: 400 });
  }

  const pick = await prisma.teacherPick.upsert({
    where: { bookId_teacherId: { bookId: book.id, teacherId: user.id } },
    update: { note: (body.note ?? "").trim() || null },
    create: {
      bookId: book.id,
      teacherId: user.id,
      note: (body.note ?? "").trim() || null,
    },
    include: { book: { select: { title: true, slug: true } } },
  });

  return NextResponse.json({ pick }, { status: 201 });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can manage picks." }, { status: 403 });

  let body: { pickId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.pickId) return NextResponse.json({ error: "Pick id is required." }, { status: 400 });

  const existing = await prisma.teacherPick.findUnique({ where: { id: body.pickId } });
  if (!existing) return NextResponse.json({ error: "Pick not found." }, { status: 404 });
  if (existing.teacherId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "You can only remove your own picks." }, { status: 403 });
  }

  await prisma.teacherPick.delete({ where: { id: body.pickId } });
  return NextResponse.json({ ok: true });
}
