import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLeaderboard } from "@/lib/gamification";
import BookCard from "@/components/BookCard";
import QotdCard from "@/components/QotdCard";
import PicksShelf from "@/components/PicksShelf";
import StreakBadges from "@/components/StreakBadges";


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
  const userRank = inTop
    ? leaderboard.findIndex((e) => e.id === user.id) + 1
    : (await prisma.user.count({
        where: { role: "STUDENT", points: { gt: user.points } },
      })) + 1;

  const recommended = (
    await prisma.book.findMany({
      where: {
        status: "APPROVED",
        id: { notIn: attemptedBookIds },
      },
      include: { _count: { select: { chapters: true, questions: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    })
  )
    .filter((b) => b._count.questions > 0)
    .slice(0, 4);

  return (
    <div>
      <h1>Welcome back, {user.name}!</h1>
      <p className="muted">
        {user.classLabel ? `${user.classLabel} · ` : ""}
        {user.school ?? "Keep reading a little every day."}
      </p>

      <div className="stat-grid">
        <div className="stat">
          <b>{booksStarted}</b>
          <span>books started</span>
        </div>
        <div className="stat">
          <b>{quizzesCompleted}</b>
          <span>quizzes completed</span>
        </div>
        <div className="stat">
          <b>{bestScorePct}%</b>
          <span>best quiz score</span>
        </div>
        <div className="stat">
          <b>{videosWatched}</b>
          <span>videos watched</span>
        </div>
        <div className="stat">
          <b>{user.points}</b>
          <span>points</span>
        </div>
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
        <div className="card">
          <h2>Recommended for you</h2>
          <p className="muted small">
            Books with a quiz you have not tried yet.
          </p>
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
        </div>
      )}

      <QotdCard />
      <PicksShelf />
      <StreakBadges userId={user.id} />

      <div className="card">
        <h2>Leaderboard</h2>
        <p className="muted small">Top students by points.</p>
        {leaderboard.length === 0 ? (
          <p className="muted">No scores yet. Be the first!</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Class</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry, i) => (
                <tr
                  key={entry.id}
                  style={
                    entry.id === user.id
                      ? { background: "#fff3c2", fontWeight: 700 }
                      : undefined
                  }
                >
                  <td>{i + 1}</td>
                  <td>
                    {entry.name}
                    {entry.id === user.id ? " (you)" : ""}
                  </td>
                  <td>{entry.classLabel ?? "Not set"}</td>
                  <td>{entry.points}</td>
                </tr>
              ))}
              {!inTop && (
                <>
                  <tr>
                    <td colSpan={4} className="muted small" style={{ textAlign: "center" }}>···</td>
                  </tr>
                  <tr style={{ background: "#fff3c2", fontWeight: 700 }}>
                    <td>{userRank}</td>
                    <td>
                      {user.name} (you)
                    </td>
                    <td>{user.classLabel ?? "Not set"}</td>
                    <td>{user.points}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        )}
        <p>
          <Link href="/results">See the full leaderboard →</Link>
        </p>
      </div>
    </div>
  );
}
