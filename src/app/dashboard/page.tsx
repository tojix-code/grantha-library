import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLeaderboard } from "@/lib/gamification";
import BookCard from "@/components/BookCard";
import QotdCard from "@/components/QotdCard";
import PicksShelf from "@/components/PicksShelf";
import StreakBadges from "@/components/StreakBadges";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";


export default async function DashboardPage() {
  const user = await requireUser();

  const [progressRows, attempts, videosWatched, leaderboard] =
    await Promise.all([
      prisma.readingProgress.findMany({
        where: { userId: user.id },
        include: {
          book: {
            include: {
              _count: { select: { chapters: true, questions: true } },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.quizAttempt.findMany({
        where: { userId: user.id },
        select: { bookId: true, score: true, total: true },
      }),
      prisma.videoWatch.count({ where: { userId: user.id } }),
      getLeaderboard(5),
    ]);

  const booksStarted = progressRows.filter(
    (p) => p.chaptersRead.length > 0
  ).length;
  const quizzesCompleted = attempts.length;
  const bestScorePct =
    attempts.length === 0
      ? 0
      : Math.max(
          ...attempts.map((a) =>
            a.total > 0 ? Math.round((a.score / a.total) * 100) : 0
          )
        );

  const attemptedBookIds = Array.from(
    new Set(
      attempts
        .map((a) => a.bookId)
        .filter((id): id is string => id !== null)
    )
  );

  // The signed-in student may sit below the top 5; show their own row too.
  const inTop = leaderboard.some((e) => e.id === user.id);

  // The rank count and the recommendations do not depend on each
  // other, so fetch them at the same time.
  const [rankCount, recommendedBooks] = await Promise.all([
    inTop
      ? Promise.resolve(0)
      : prisma.user.count({
          where: { role: "STUDENT", points: { gt: user.points } },
        }),
    prisma.book.findMany({
      where: {
        status: "APPROVED",
        id: { notIn: attemptedBookIds },
      },
      include: { _count: { select: { chapters: true, questions: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);

  const userRank = inTop
    ? leaderboard.findIndex((e) => e.id === user.id) + 1
    : rankCount + 1;

  const recommended = recommendedBooks
    .filter((b) => b._count.questions > 0)
    .slice(0, 4);

  const stats = [
    { value: booksStarted, label: "books started" },
    { value: quizzesCompleted, label: "quizzes completed" },
    { value: `${bestScorePct}%`, label: "best quiz score" },
    { value: videosWatched, label: "videos watched" },
    { value: user.points, label: "points" },
  ];

  return (
    <div>
      <h1>Welcome back, {user.name}!</h1>
      <p className="muted">
        {user.classLabel ? `${user.classLabel} · ` : ""}
        {user.school ?? "Keep reading a little every day."}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label} className="py-4">
            <CardContent className="px-4 text-center">
              <div className="text-2xl font-bold">{s.value}</div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {progressRows.length > 0 && (
        <div>
          <h2>Continue reading</h2>
          <div className="grid grid-2">
            {progressRows.map((p) => {
              const total = p.book._count.chapters;
              const pct =
                total > 0
                  ? Math.round((p.chaptersRead.length / total) * 100)
                  : 0;
              return (
                <BookCard
                  key={p.bookId}
                  slug={p.book.slug}
                  title={p.book.title}
                  author={p.book.author}
                  language={p.book.language}
                  subject={p.book.subject}
                  classLabel={p.book.classLabel}
                  glyph={p.book.glyph}
                  cover={p.book.cover}
                  chapterCount={total}
                  questionCount={p.book._count.questions}
                  progressPct={pct}
                />
              );
            })}
          </div>
        </div>
      )}

      {recommended.length > 0 && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Recommended for you</CardTitle>
            <CardDescription>
              Books with a quiz you have not tried yet.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-2">
              {recommended.map((b) => (
                <BookCard
                  key={b.id}
                  slug={b.slug}
                  title={b.title}
                  author={b.author}
                  language={b.language}
                  subject={b.subject}
                  classLabel={b.classLabel}
                  glyph={b.glyph}
                  cover={b.cover}
                  chapterCount={b._count.chapters}
                  questionCount={b._count.questions}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <QotdCard />
      <PicksShelf />
      <StreakBadges userId={user.id} />

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Leaderboard</CardTitle>
          <CardDescription>Top students by points.</CardDescription>
        </CardHeader>
        <CardContent>
          {leaderboard.length === 0 ? (
            <p className="text-muted-foreground">No scores yet — be the first!</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Points</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaderboard.map((entry, i) => (
                  <TableRow
                    key={entry.id}
                    className={
                      entry.id === user.id ? "bg-accent font-bold" : undefined
                    }
                  >
                    <TableCell>{i + 1}</TableCell>
                    <TableCell>
                      {entry.name}
                      {entry.id === user.id ? " (you)" : ""}
                    </TableCell>
                    <TableCell>{entry.classLabel ?? "—"}</TableCell>
                    <TableCell>{entry.points}</TableCell>
                  </TableRow>
                ))}
                {!inTop && (
                  <>
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">···</TableCell>
                    </TableRow>
                    <TableRow className="bg-accent font-bold">
                      <TableCell>{userRank}</TableCell>
                      <TableCell>
                        {user.name} (you)
                      </TableCell>
                      <TableCell>{user.classLabel ?? "—"}</TableCell>
                      <TableCell>{user.points}</TableCell>
                    </TableRow>
                  </>
                )}
              </TableBody>
            </Table>
          )}
          <p>
            <Link href="/results">See the full leaderboard →</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
