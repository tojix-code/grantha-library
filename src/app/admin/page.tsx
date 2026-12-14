import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PendingTable, UsersTable, type AdminUserRow, type PendingRow } from "./AdminTables";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Admin area</CardTitle>
        </CardHeader>
        <CardContent>
          <p>This page is for teachers/admins.</p>
          <p>
            <Link href="/">Back to the library</Link>
          </p>
        </CardContent>
      </Card>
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
  // Language-wise quiz usage: group attempts by the attempted book's language.
  // The two title lookups do not depend on each other, so run them together.
  const topBookIds = readingByBook.map((r) => r.bookId);
  const attemptBookIds = attemptsByBook.map((a) => a.bookId).filter((id): id is string => Boolean(id));
  const [topBooks, attemptBooks] = await Promise.all([
    topBookIds.length
      ? prisma.book.findMany({
          where: { id: { in: topBookIds } },
          select: { id: true, title: true, language: true },
        })
      : Promise.resolve([]),
    attemptBookIds.length
      ? prisma.book.findMany({ where: { id: { in: attemptBookIds } }, select: { id: true, language: true } })
      : Promise.resolve([]),
  ]);
  const topBookById = new Map(topBooks.map((b) => [b.id, b]));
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

  // Plain row objects for the client-side DataTables (same data as before,
  // only reshaped; the Prisma queries above are untouched).
  const pendingBookRows: PendingRow[] = pendingBooks.map((b) => ({
    id: b.id,
    title: b.title,
    meta: `${b.author} · ${b.language} · Class ${b.classNum} · by ${b.createdBy?.name ?? "Unknown"}`,
    href: `/library/${b.slug}`,
  }));
  const pendingVideoRows: PendingRow[] = pendingVideos.map((v) => ({
    id: v.id,
    title: v.title,
    meta: `${v.language} · ${v.subject} · Class ${v.classNum}`,
  }));
  const pendingNoteRows: PendingRow[] = pendingNotes.map((n) => ({
    id: n.id,
    title: n.title,
    meta: `${n.subject} · Class ${n.classNum} · ${n.language} · by ${n.author.name}${n.fileName ? ` · 📎 ${n.fileName}` : ""}`,
  }));
  const pendingQuestionRows: PendingRow[] = pendingQuestions.map((q) => ({
    id: q.id,
    title: q.question,
    meta: `${q.topic} · ${q.book?.title ?? "No book"} · by ${q.author?.name ?? "Unknown"}`,
  }));
  const pendingSetRows: PendingRow[] = pendingSets.map((s) => ({
    id: s.id,
    title: s.title,
    meta: `${s.subject} · Class ${s.classNum} · ${s.questionIds.length} questions · by ${s.author?.name ?? "Unknown"}`,
  }));
  const userRows: AdminUserRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    classLabel: u.classLabel ?? "—",
    points: u.points,
    joined: u.createdAt.toLocaleDateString("en-IN"),
  }));

  const analyticsStats = [
    { value: users.length, label: "Users" },
    { value: roleCounts.get("STUDENT") ?? 0, label: "Students" },
    { value: roleCounts.get("TEACHER") ?? 0, label: "Teachers" },
    { value: roleCounts.get("ADMIN") ?? 0, label: "Admins" },
    { value: bookCount, label: "Books" },
    { value: questionCount, label: "Questions" },
    { value: videoCount, label: "Videos" },
    { value: noteCount, label: "Study notes" },
    { value: setCount, label: "Exam sets" },
    { value: attemptCount, label: "Quiz attempts" },
    { value: avgPercent === null ? "—" : `${avgPercent}%`, label: "Average quiz score" },
  ];

  return (
    <div>
      <h1>Admin dashboard</h1>
      <p className="muted">Hello, {user.name}. Approve content, manage users and see how the library is used.</p>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Approval queue ({pendingTotal} waiting)</CardTitle>
        </CardHeader>
        <CardContent>
          {pendingTotal === 0 ? (
            <p className="text-muted-foreground">Nothing waiting. All content is reviewed.</p>
          ) : (
            <>
              {pendingBooks.length > 0 && (
                <>
                  <h3>Books ({pendingBooks.length})</h3>
                  <PendingTable type="book" rows={pendingBookRows} />
                </>
              )}
              {pendingVideos.length > 0 && (
                <>
                  <h3>Videos ({pendingVideos.length})</h3>
                  <PendingTable type="video" rows={pendingVideoRows} />
                </>
              )}
              {pendingNotes.length > 0 && (
                <>
                  <h3>Study notes ({pendingNotes.length})</h3>
                  <PendingTable type="note" rows={pendingNoteRows} />
                </>
              )}
              {pendingQuestions.length > 0 && (
                <>
                  <h3>Questions ({pendingQuestions.length})</h3>
                  <PendingTable type="question" rows={pendingQuestionRows} />
                </>
              )}
              {pendingSets.length > 0 && (
                <>
                  <h3>Exam sets ({pendingSets.length})</h3>
                  <PendingTable type="examset" rows={pendingSetRows} />
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Users ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-muted-foreground">No users yet.</p>
          ) : (
            <UsersTable users={userRows} currentUserId={user.id} />
          )}
        </CardContent>
      </Card>

      <Card className="mb-4">
        <CardHeader>
          <CardTitle>Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {analyticsStats.map((s) => (
              <Card key={s.label} className="py-4">
                <CardContent className="px-4 text-center">
                  <div className="text-2xl font-bold">{s.value}</div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <h3>Most-read books</h3>
          {readingByBook.length === 0 ? (
            <p className="muted">Nobody has started reading yet.</p>
          ) : (
            <ol>
              {readingByBook.map((r) => (
                <li key={r.bookId}>
                  {topBookById.get(r.bookId)?.title ?? "Unknown book"} — {r._count._all} reader{r._count._all === 1 ? "" : "s"}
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
        </CardContent>
      </Card>
    </div>
  );
}
