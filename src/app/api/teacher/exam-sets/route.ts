import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only teachers can build exam sets." }, { status: 403 });
  }

  let body: {
    title?: string;
    subject?: string;
    classNum?: number;
    language?: string;
    timeLimitMin?: number;
    questionIds?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const title = (body.title ?? "").trim();
  const subject = (body.subject ?? "").trim();
  const language = (body.language ?? "").trim() || "English";
  const classNum = Number(body.classNum);
  const timeLimitMin = Math.max(5, Math.floor(Number(body.timeLimitMin) || 30));
  const questionIds = Array.isArray(body.questionIds)
    ? [...new Set(body.questionIds.filter((id) => typeof id === "string" && id))]
    : [];

  if (!title || !subject) {
    return NextResponse.json({ error: "Title and subject are required." }, { status: 400 });
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }
  if (questionIds.length === 0) {
    return NextResponse.json({ error: "Pick at least one question." }, { status: 400 });
  }

  const found = await prisma.question.count({ where: { id: { in: questionIds } } });
  if (found !== questionIds.length) {
    return NextResponse.json({ error: "One of the picked questions does not exist." }, { status: 400 });
  }

  const set = await prisma.examSet.create({
    data: {
      title,
      subject,
      classNum,
      language,
      questionIds,
      timeLimitMin,
      status: "PENDING",
      authorId: user.id,
    },
    select: { id: true, title: true, status: true },
  });

  return NextResponse.json({ examSet: set }, { status: 201 });
}
