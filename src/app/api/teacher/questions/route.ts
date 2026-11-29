import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function isTeacher(user: { role: string }) {
  return user.role === "TEACHER" || user.role === "ADMIN";
}

type QuestionBody = {
  id?: string;
  question?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  topic?: string;
  subject?: string;
  classNum?: number | null;
  language?: string;
  bookSlug?: string;
};

function validateQuestion(body: QuestionBody): string | null {
  if (!(body.question ?? "").trim()) return "Question text is required.";
  if (!Array.isArray(body.options) || body.options.length !== 4 || body.options.some((o) => !o.trim())) {
    return "Four answer options are required.";
  }
  if (!Number.isInteger(body.correctIndex) || (body.correctIndex as number) < 0 || (body.correctIndex as number) > 3) {
    return "Pick the correct option (1 to 4).";
  }
  if (!(body.explanation ?? "").trim()) return "An explanation is required.";
  if (!(body.topic ?? "").trim()) return "A topic is required.";
  if (body.classNum != null && (!Number.isInteger(body.classNum) || body.classNum < 6 || body.classNum > 12)) {
    return "Class must be from 6 to 12.";
  }
  return null;
}

async function bookIdForSlug(slug?: string): Promise<string | null | "NOT_FOUND"> {
  if (!slug) return null;
  const book = await prisma.book.findUnique({ where: { slug: slug.trim() } });
  if (!book) return "NOT_FOUND";
  return book.id;
}

/** List questions: mine (any status) plus approved ones from other teachers. Filters: subject, classNum, bookSlug. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can see the question bank." }, { status: 403 });

  const url = new URL(req.url);
  const subject = url.searchParams.get("subject")?.trim() || undefined;
  const classNum = url.searchParams.get("classNum");
  const bookSlug = url.searchParams.get("bookSlug")?.trim() || undefined;

  let bookId: string | undefined;
  if (bookSlug) {
    const book = await prisma.book.findUnique({ where: { slug: bookSlug } });
    if (!book) return NextResponse.json({ questions: [] });
    bookId = book.id;
  }

  const questions = await prisma.question.findMany({
    where: {
      OR: [{ authorId: user.id }, { status: "APPROVED" }],
      subject,
      classNum: classNum ? Number(classNum) : undefined,
      bookId,
    },
    include: {
      book: { select: { title: true, slug: true } },
      author: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ questions });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can add questions." }, { status: 403 });

  let body: QuestionBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const problem = validateQuestion(body);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const bookId = await bookIdForSlug(body.bookSlug);
  if (bookId === "NOT_FOUND") return NextResponse.json({ error: "No book with that slug." }, { status: 400 });

  const question = await prisma.question.create({
    data: {
      question: body.question!.trim(),
      options: body.options!.map((o) => o.trim()),
      correctIndex: body.correctIndex!,
      explanation: body.explanation!.trim(),
      topic: body.topic!.trim(),
      subject: (body.subject ?? "").trim() || null,
      classNum: body.classNum ?? null,
      language: (body.language ?? "").trim() || null,
      bookId,
      status: "PENDING",
      authorId: user.id,
    },
  });

  return NextResponse.json({ question }, { status: 201 });
}

/** Edit one of my own questions. */
export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can edit questions." }, { status: 403 });

  let body: QuestionBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Question id is required." }, { status: 400 });

  const existing = await prisma.question.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  if (existing.authorId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "You can only edit your own questions." }, { status: 403 });
  }

  const problem = validateQuestion(body);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const bookId = await bookIdForSlug(body.bookSlug);
  if (bookId === "NOT_FOUND") return NextResponse.json({ error: "No book with that slug." }, { status: 400 });

  const question = await prisma.question.update({
    where: { id: body.id },
    data: {
      question: body.question!.trim(),
      options: body.options!.map((o) => o.trim()),
      correctIndex: body.correctIndex!,
      explanation: body.explanation!.trim(),
      topic: body.topic!.trim(),
      subject: (body.subject ?? "").trim() || null,
      classNum: body.classNum ?? null,
      language: (body.language ?? "").trim() || null,
      bookId,
      status: "PENDING",
    },
  });

  return NextResponse.json({ question });
}

/** Delete one of my own questions. */
export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!isTeacher(user)) return NextResponse.json({ error: "Only teachers can delete questions." }, { status: 403 });

  let body: { id?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.id) return NextResponse.json({ error: "Question id is required." }, { status: 400 });

  const existing = await prisma.question.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  if (existing.authorId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "You can only delete your own questions." }, { status: 403 });
  }

  await prisma.question.delete({ where: { id: body.id } });
  return NextResponse.json({ ok: true });
}
