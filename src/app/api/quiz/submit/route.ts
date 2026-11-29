import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  POINTS_PER_CORRECT,
  addPoints,
  checkQuizBadges,
  recordActivity,
} from "@/lib/gamification";

/**
 * Shared quiz submission endpoint — used by the book quiz
 * (/quiz/[slug]) and by Exam Prep (/exam-prep/[id]).
 *
 * POST { bookSlug?: string; examSetId?: string; answers: number[]; seconds: number }
 * Returns { attemptId, score, total, seconds, pointsEarned, review, topics }
 * review: [{ question, options, correctIndex, chosenIndex, explanation, topic }]
 * topics: { [topic]: { correct: number, total: number } }
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  let body: {
    bookSlug?: string;
    examSetId?: string;
    answers?: number[];
    seconds?: number;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  let questions: {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    topic: string;
  }[] = [];
  let bookId: string | null = null;
  let examSetId: string | null = null;

  if (body.examSetId) {
    const set = await prisma.examSet.findUnique({
      where: { id: body.examSetId },
    });
    if (!set) return NextResponse.json({ error: "Exam set not found." }, { status: 404 });
    examSetId = set.id;
    const found = await prisma.question.findMany({
      where: { id: { in: set.questionIds } },
    });
    const byId = new Map(found.map((q) => [q.id, q]));
    questions = set.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
  } else if (body.bookSlug) {
    const book = await prisma.book.findUnique({
      where: { slug: body.bookSlug },
      include: {
        questions: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });
    bookId = book.id;
    questions = book.questions;
  } else {
    return NextResponse.json(
      { error: "bookSlug or examSetId is required." },
      { status: 400 }
    );
  }

  const answers = Array.isArray(body.answers) ? body.answers : [];
  const seconds = Math.max(0, Math.floor(body.seconds ?? 0));
  let score = 0;
  const topics: Record<string, { correct: number; total: number }> = {};
  const review = questions.map((q, i) => {
    const chosen = typeof answers[i] === "number" ? answers[i] : -1;
    const correct = chosen === q.correctIndex;
    if (correct) score += 1;
    const t = topics[q.topic] ?? { correct: 0, total: 0 };
    t.total += 1;
    if (correct) t.correct += 1;
    topics[q.topic] = t;
    return {
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      chosenIndex: chosen,
      explanation: q.explanation,
      topic: q.topic,
    };
  });

  const pointsEarned = score * POINTS_PER_CORRECT;
  const attempt = await prisma.quizAttempt.create({
    data: {
      userId: user.id,
      bookId,
      examSetId,
      score,
      total: questions.length,
      seconds,
      answers,
      topics,
    },
  });
  await addPoints(user.id, pointsEarned);
  await recordActivity(user.id);
  await checkQuizBadges(user.id, score, questions.length);

  return NextResponse.json({
    attemptId: attempt.id,
    score,
    total: questions.length,
    seconds,
    pointsEarned,
    review,
    topics,
  });
}
