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
 * Returns { attemptId, score, total, seconds, pointsEarned,
 *   answersRevealed, attemptsUsed, attemptsLeft, attemptLimit,
 *   review, topics }
 * review: [{ question, options, correctIndex, chosenIndex, explanation, topic }]
 *   correctIndex / explanation are null until the answers are revealed
 *   (final attempt), so a student cannot dump the answers with a dummy
 *   submit and retake for a perfect score.
 * topics: { [topic]: { correct: number, total: number } }
 *
 * Attempt limit: 3 attempts per user per book / per exam set.
 * Exam sets must be APPROVED and only APPROVED questions inside them
 * are used. Exam submissions past the set's time limit (+60s grace for
 * timer/network drift) are refused.
 */
const ATTEMPT_LIMIT = 3;
// Grace over the exam time limit, to absorb client timer drift and the
// auto-submit at 0:00. Anything beyond this is treated as over time.
const TIME_LIMIT_GRACE_SECONDS = 60;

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
  let timeLimitSeconds: number | null = null;

  if (body.examSetId) {
    const set = await prisma.examSet.findUnique({
      where: { id: body.examSetId },
    });
    if (!set) return NextResponse.json({ error: "Exam set not found." }, { status: 404 });
    if (set.status !== "APPROVED") {
      return NextResponse.json(
        { error: "This practice set is not available." },
        { status: 403 }
      );
    }
    examSetId = set.id;
    timeLimitSeconds = Math.max(1, set.timeLimitMin) * 60;
    const found = await prisma.question.findMany({
      where: { id: { in: set.questionIds }, status: "APPROVED" },
    });
    const byId = new Map(found.map((q) => [q.id, q]));
    questions = set.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    if (questions.length === 0) {
      return NextResponse.json(
        { error: "This practice set has no approved questions." },
        { status: 403 }
      );
    }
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
  let seconds = Math.max(0, Math.floor(body.seconds ?? 0));

  // Server-side time-limit check for exam sets. The submitted `seconds`
  // is client-reported, so this only catches gross overruns (a direct API
  // caller taking far longer than the limit); there is no attempt-start
  // timestamp to measure real elapsed time against. See report.
  if (timeLimitSeconds !== null) {
    if (seconds > timeLimitSeconds + TIME_LIMIT_GRACE_SECONDS) {
      return NextResponse.json(
        {
          error: `Time limit exceeded. This test allows ${Math.round(timeLimitSeconds / 60)} minutes.`,
        },
        { status: 403 }
      );
    }
    seconds = Math.min(seconds, timeLimitSeconds);
  }

  // 3 attempts per user per book / per exam set.
  const priorAttempts = await prisma.quizAttempt.count({
    where: bookId
      ? { userId: user.id, bookId }
      : { userId: user.id, examSetId },
  });
  if (priorAttempts >= ATTEMPT_LIMIT) {
    return NextResponse.json(
      {
        error:
          "You have used all 3 attempts for this quiz. Your answers were already revealed on your final attempt.",
        attemptsUsed: priorAttempts,
        attemptsLeft: 0,
        attemptLimit: ATTEMPT_LIMIT,
      },
      { status: 403 }
    );
  }
  const attemptsUsed = priorAttempts + 1;
  const attemptsLeft = ATTEMPT_LIMIT - attemptsUsed;
  // Correct answers + explanations are revealed only on the final (3rd)
  // attempt. Earlier attempts get the score only.
  const answersRevealed = attemptsUsed >= ATTEMPT_LIMIT;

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
      // Withheld until the final attempt — see answersRevealed above.
      correctIndex: answersRevealed ? q.correctIndex : null,
      chosenIndex: chosen,
      explanation: answersRevealed ? q.explanation : null,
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
    answersRevealed,
    attemptsUsed,
    attemptsLeft,
    attemptLimit: ATTEMPT_LIMIT,
    review,
    topics,
  });
}
