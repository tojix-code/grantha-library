import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getQuestionOfTheDay, getQotdAnswer, todayKey } from "@/lib/qotd";
import { prisma } from "@/lib/prisma";
import { addPoints, recordActivity } from "@/lib/gamification";


/** Today's question (without the answer) + whether the user answered it. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const q = await getQuestionOfTheDay();
  if (!q) return NextResponse.json({ question: null });
  const answered = await getQotdAnswer(user.id);
  return NextResponse.json({
    question: {
      id: q.id,
      question: q.question,
      options: q.options,
      topic: q.topic,
      subject: q.subject,
      bookTitle: q.bookTitle,
    },
    answered,
  });
}

/** Answer today's question. Correct = +5 points. One attempt per day. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const q = await getQuestionOfTheDay();
  if (!q) return NextResponse.json({ error: "No question today." }, { status: 404 });
  const existing = await getQotdAnswer(user.id);
  if (existing) {
    return NextResponse.json({ error: "Already answered today.", correct: existing.correct }, { status: 409 });
  }
  let body: { optionIndex?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const full = await prisma.question.findUnique({ where: { id: q.id } });
  if (!full) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  const correct = body.optionIndex === full.correctIndex;
  await prisma.qotdAttempt.create({
    data: { userId: user.id, date: todayKey(), questionId: q.id, correct },
  });
  if (correct) await addPoints(user.id, 5);
  await recordActivity(user.id);
  return NextResponse.json({
    correct,
    correctIndex: full.correctIndex,
    explanation: full.explanation,
    points: correct ? 5 : 0,
  });
}
