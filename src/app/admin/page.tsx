import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ApproveButtons, RoleSelect } from "./AdminActions";


export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Admin area</h1>
        <p>This page is for teachers/admins.</p>
        <p>
          <Link href="/">Back to the library</Link>
        </p>
      </div>
    );
  }

  const [
    pendingBooks,
    pendingVideos,
    pendingNotes,
    pendingQuestions,
    pendingSets,
    users,
    usersByRole,
    bookCount,
    questionCount,
    videoCount,
    attemptCount,
    noteCount,
    setCount,
    readingByBook,
    attemptsByBook,
    scoreAgg,
  ] = await Promise.all([
    prisma.book.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { createdBy: { select: { name: true } } },
      take: 50,
    }),
    prisma.video.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
    prisma.studyNote.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { name: true } } },
      take: 50,
    }),
    prisma.question.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { name: true } }, book: { select: { title: true } } },
      take: 50,
    }),
    prisma.examSet.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "asc" },
      include: { author: { select: { name: true } } },
      take: 50,
    }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true, classLabel: true, points: true, createdAt: true },
      take: 200,
    }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.book.count(),
    prisma.question.count(),
    prisma.video.count(),
    prisma.quizAttempt.count(),
    prisma.studyNote.count(),
    prisma.examSet.count(),
    prisma.readingProgress.groupBy({
      by: ["bookId"],
      _count: { _all: true },
      orderBy: { _count: { bookId: "desc" } },
      take: 5,
    }),
    prisma.quizAttempt.groupBy({
      by: ["bookId"],
      _count: { _all: true },
      where: { bookId: { not: null } },
    }),
    prisma.quizAttempt.aggregate({ _avg: { score: true, total: true } }),
  ]);

  const pendingTotal =
    pendingBooks.length + pendingVideos.length + pendingNotes.length + pendingQuestions.length + pendingSets.length;

  // Most-read books: look up titles for the top reading-progress book ids.
  const topBookIds = readingByBook.map((r) => r.bookId);
  const topBooks = topBookIds.length
    ? await prisma.book.findMany({
        where: { id: { in: topBookIds } },
        select: { id: true, title: true, language: true },
      })
    : [];
  const topBookById = new Map(topBooks.map((b) => [b.id, b]));

  // Language-wise quiz usage: group attempts by the attempted book's language.
  const attemptBookIds = attemptsByBook.map((a) => a.bookId).filter((id): id is string => Boolean(id));
  const attemptBooks = attemptBookIds.length
    ? await prisma.book.findMany({ where: { id: { in: attemptBookIds } }, select: { id: true, language: true } })
    : [];
  const langByBookId = new Map(attemptBooks.map((b) => [b.id, b.language]));
  const attemptsByLanguage = new Map<string, number>();
  for (const row of attemptsByBook) {
    if (!row.bookId) continue;
    const lang = langByBookId.get(row.bookId) ?? "Unknown";
    attemptsByLanguage.set(lang, (attemptsByLanguage.get(lang) ?? 0) + row._count._all);
  }

  const avgScore = scoreAgg._avg.score ?? 0;
  const avgTotal = scoreAgg._avg.total ?? 0;
  const avgPercent = avgTotal > 0 ? Math.round((avgScore / avgTotal) * 100) : null;

  const roleCounts = new Map(usersByRole.map((r) => [r.role, r._count._all]));

  return (
    <div>
      <h1>Admin dashboard</h1>
      <p className="muted">Hello, {user.name}. Approve content, manage users and see how the library is used.</p>

      <div className="card">
        <h2>Approval queue ({pendingTotal} waiting)</h2>
        {pendingTotal === 0 ? (
          <p className="muted">Nothing waiting. All content is reviewed.</p>
        ) : (
          <>
            {pendingBooks.length > 0 && (
              <>
                <h3>Books ({pendingBooks.length})</h3>
                <table className="table">
                  <tbody>
                    {pendingBooks.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <Link href={`/library/${b.slug}`}>{b.title}</Link>
                          <div className="small muted">
                            {b.author} · {b.language} · Class {b.classNum} · by {b.createdBy?.name ?? "Unknown"}
                          </div>
                        </td>
                        <td>
                          <ApproveButtons type="book" id={b.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {pendingVideos.length > 0 && (
              <>
                <h3>Videos ({pendingVideos.length})</h3>
                <table className="table">
                  <tbody>
                    {pendingVideos.map((v) => (
                      <tr key={v.id}>
                        <td>
                          {v.title}
                          <div className="small muted">
                            {v.language} · {v.subject} · Class {v.classNum}
                          </div>
                        </td>
                        <td>
                          <ApproveButtons type="video" id={v.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {pendingNotes.length > 0 && (
              <>
                <h3>Study notes ({pendingNotes.length})</h3>
                <table className="table">
                  <tbody>
                    {pendingNotes.map((n) => (
                      <tr key={n.id}>
                        <td>
                          {n.title}
                          <div className="small muted">
                            {n.subject} · Class {n.classNum} · {n.language} · by {n.author.name}
                          </div>
                        </td>
                        <td>
                          <ApproveButtons type="note" id={n.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {pendingQuestions.length > 0 && (
              <>
                <h3>Questions ({pendingQuestions.length})</h3>
                <table className="table">
                  <tbody>
                    {pendingQuestions.map((q) => (
                      <tr key={q.id}>
                        <td>
                          {q.question}
                          <div className="small muted">
                            {q.topic} · {q.book?.title ?? "No book"} · by {q.author?.name ?? "Unknown"}
                          </div>
                        </td>
                        <td>
                          <ApproveButtons type="question" id={q.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {pendingSets.length > 0 && (
              <>
                <h3>Exam sets ({pendingSets.length})</h3>
                <table className="table">
                  <tbody>
                    {pendingSets.map((s) => (
                      <tr key={s.id}>
                        <td>
                          {s.title}
                          <div className="small muted">
                            {s.subject} · Class {s.classNum} · {s.questionIds.length} questions · by {s.author?.name ?? "Unknown"}
                          </div>
                        </td>
                        <td>
                          <ApproveButtons type="examset" id={s.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h2>Users ({users.length})</h2>
        {users.length === 0 ? (
          <p className="muted">No users yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Class</th>
                <th>Points</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <RoleSelect userId={u.id} currentRole={u.role} disabled={u.id === user.id} />
                  </td>
                  <td>{u.classLabel ?? "Not set"}</td>
                  <td>{u.points}</td>
                  <td>{u.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Analytics</h2>
        <div className="stat-grid">
          <div className="stat">
            <b>{users.length}</b>
            <span>Users</span>
          </div>
          <div className="stat">
            <b>{roleCounts.get("STUDENT") ?? 0}</b>
            <span>Students</span>
          </div>
          <div className="stat">
            <b>{roleCounts.get("TEACHER") ?? 0}</b>
            <span>Teachers</span>
          </div>
          <div className="stat">
            <b>{roleCounts.get("ADMIN") ?? 0}</b>
            <span>Admins</span>
          </div>
          <div className="stat">
            <b>{bookCount}</b>
            <span>Books</span>
          </div>
          <div className="stat">
            <b>{questionCount}</b>
            <span>Questions</span>
          </div>
          <div className="stat">
            <b>{videoCount}</b>
            <span>Videos</span>
          </div>
          <div className="stat">
            <b>{noteCount}</b>
            <span>Study notes</span>
          </div>
          <div className="stat">
            <b>{setCount}</b>
            <span>Exam sets</span>
          </div>
          <div className="stat">
            <b>{attemptCount}</b>
            <span>Quiz attempts</span>
          </div>
          <div className="stat">
            <b>{avgPercent === null ? "Not available" : `${avgPercent}%`}</b>
            <span>Average quiz score</span>
          </div>
        </div>

        <h3>Most-read books</h3>
        {readingByBook.length === 0 ? (
          <p className="muted">Nobody has started reading yet.</p>
        ) : (
          <ol>
            {readingByBook.map((r) => (
              <li key={r.bookId}>
                {topBookById.get(r.bookId)?.title ?? "Unknown book"}: {r._count._all} reader{r._count._all === 1 ? "" : "s"}
              </li>
            ))}
          </ol>
        )}

        <h3>Quiz attempts by book language</h3>
        {attemptsByLanguage.size === 0 ? (
          <p className="muted">No quiz attempts on books yet.</p>
        ) : (
          <ul>
            {[...attemptsByLanguage.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([lang, count]) => (
                <li key={lang}>
                  {lang}: {count} attempt{count === 1 ? "" : "s"}
                </li>
              ))}
          </ul>
        )}
        <p className="small muted">
          Average quiz score is {avgPercent === null ? "not available yet" : `${avgScore.toFixed(1)} out of ${avgTotal.toFixed(1)} on average (${avgPercent}%)`}.
        </p>
      </div>
    </div>
  );
}
