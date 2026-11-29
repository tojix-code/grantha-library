import { prisma } from "./prisma";

/**
 * Question of the Day — one approved question from the question bank,
 * picked deterministically by the date so every student sees the same
 * question on the same day.
 */

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayOfYear(d = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

export type Qotd = {
  id: string;
  question: string;
  options: string[];
  topic: string;
  subject: string | null;
  bookTitle: string | null;
};

export async function getQuestionOfTheDay(
  date = new Date()
): Promise<Qotd | null> {
  const questions = await prisma.question.findMany({
    where: { status: "APPROVED" },
    orderBy: { id: "asc" },
    select: {
      id: true,
      question: true,
      options: true,
      topic: true,
      subject: true,
      book: { select: { title: true } },
    },
  });
  if (questions.length === 0) return null;
  const picked = questions[dayOfYear(date) % questions.length];
  return {
    id: picked.id,
    question: picked.question,
    options: picked.options,
    topic: picked.topic,
    subject: picked.subject,
    bookTitle: picked.book?.title ?? null,
  };
}

export async function getQotdAnswer(
  userId: string,
  date = new Date()
): Promise<{ correct: boolean; questionId: string } | null> {
  const attempt = await prisma.qotdAttempt.findUnique({
    where: { userId_date: { userId, date: todayKey(date) } },
  });
  return attempt
    ? { correct: attempt.correct, questionId: attempt.questionId }
    : null;
}
