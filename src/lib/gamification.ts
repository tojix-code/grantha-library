import { prisma } from "./prisma";

/**
 * Points, streaks and badges.
 * Points rule (from the Slice 1 demo): +10 per correct quiz answer.
 * A "day active" is any reading or quiz activity.
 */

export const POINTS_PER_CORRECT = 10;

export async function addPoints(userId: string, points: number) {
  if (points <= 0) return;
  await prisma.user.update({
    where: { id: userId },
    data: { points: { increment: points } },
  });
}

/** Record that the user did something today; updates the reading streak. */
export async function recordActivity(userId: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const streak = await prisma.streak.findUnique({ where: { userId } });
  const last = streak?.lastActiveDate
    ? new Date(streak.lastActiveDate)
    : null;
  if (last) last.setHours(0, 0, 0, 0);

  if (last && last.getTime() === today.getTime()) {
    return streak; // already counted today
  }

  let current = 1;
  if (last && last.getTime() === yesterday.getTime()) {
    current = (streak?.currentStreak ?? 0) + 1;
  }
  const longest = Math.max(current, streak?.longestStreak ?? 0);

  const updated = await prisma.streak.upsert({
    where: { userId },
    create: {
      userId,
      currentStreak: current,
      longestStreak: longest,
      lastActiveDate: today,
    },
    update: {
      currentStreak: current,
      longestStreak: longest,
      lastActiveDate: today,
    },
  });

  if (current >= 3) await awardBadge(userId, "STREAK_3");
  if (current >= 7) await awardBadge(userId, "STREAK_7");
  return updated;
}

export async function awardBadge(userId: string, badgeId: string) {
  try {
    await prisma.userBadge.create({ data: { userId, badgeId } });
    return true;
  } catch {
    return false; // already earned
  }
}

/** Badge checks after a quiz attempt is saved. */
export async function checkQuizBadges(
  userId: string,
  score: number,
  total: number
) {
  await awardBadge(userId, "FIRST_QUIZ");
  if (total > 0 && score === total) await awardBadge(userId, "PERFECT_SCORE");
  const count = await prisma.quizAttempt.count({ where: { userId } });
  if (count >= 10) await awardBadge(userId, "QUIZ_MASTER");
}

/** Badge checks after a chapter is marked read. */
export async function checkReadingBadges(userId: string, bookId: string) {
  await awardBadge(userId, "FIRST_READ");
  const book = await prisma.book.findUnique({
    where: { id: bookId },
    include: { chapters: true },
  });
  const progress = await prisma.readingProgress.findUnique({
    where: { userId_bookId: { userId, bookId } },
  });
  if (
    book &&
    progress &&
    progress.chaptersRead.length >= book.chapters.length &&
    book.chapters.length > 0
  ) {
    await awardBadge(userId, "BOOKWORM");
  }
}

export async function getStreak(userId: string) {
  return prisma.streak.findUnique({ where: { userId } });
}

export async function getUserBadges(userId: string) {
  return prisma.userBadge.findMany({
    where: { userId },
    include: { badge: true },
    orderBy: { earnedAt: "desc" },
  });
}

export async function getLeaderboard(limit = 10) {
  return prisma.user.findMany({
    where: { role: "STUDENT" },
    orderBy: { points: "desc" },
    take: limit,
    select: { id: true, name: true, points: true, classLabel: true },
  });
}
