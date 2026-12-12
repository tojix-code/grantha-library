import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLeaderboard } from "@/lib/gamification";


function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default async function ResultsPage() {
  // The leaderboard does not need the user, so fetch it at the same
  // time as the sign-in check. The attempts list still waits for the
  // user, because it is filtered by user id.
  const [user, leaderboard] = await Promise.all([
    requireUser(),
    getLeaderboard(10),
  ]);

  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: user.id },
    include: {
      book: { select: { title: true, slug: true } },
      examSet: { select: { title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h1>My results</h1>
      <p className="muted">
        {user.name} · {attempts.length} quiz
        {attempts.length === 1 ? "" : "zes"} taken · {user.points} points
      </p>

      <div className="card">
        <h2>Quiz history</h2>
        {attempts.length === 0 ? (
          <div>
            <p className="muted">No quizzes yet.</p>
            <p>
              <Link href="/library" className="btn">
                Browse books and take a quiz
              </Link>
            </p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Quiz</th>
                <th>Score</th>
                <th>%</th>
                <th>Time</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => {
                const pct =
                  a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
                const title = a.book?.title ?? a.examSet?.title ?? "Quiz";
                return (
                  <tr key={a.id}>
                    <td>
                      {a.book ? (
                        <Link href={`/quiz/${a.book.slug}`}>{title}</Link>
                      ) : (
                        title
                      )}
                    </td>
                    <td>
                      {a.score}/{a.total}
                    </td>
                    <td>{pct}%</td>
                    <td>{formatTime(a.seconds)}</td>
                    <td>
                      {new Date(a.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Leaderboard — top 10</h2>
        {leaderboard.length === 0 ? (
          <p className="muted">No scores yet.</p>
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
                  <td>{entry.classLabel ?? "—"}</td>
                  <td>{entry.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
