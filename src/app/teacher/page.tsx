import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TeacherContentTable, type TeacherRow } from "./TeacherTables";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";


export default async function TeacherDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Teacher area</CardTitle>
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

  // All of these only need the teacher's id, and none of them depends
  // on another, so fetch them all in one round instead of three.
  const [
    bookCount,
    noteCount,
    videoCount,
    questionCount,
    setCount,
    pendingBooks,
    pendingNotes,
    pendingVideos,
    pendingQuestions,
    pendingSets,
    books,
    notes,
    videos,
    questions,
    sets,
    picks,
  ] = await Promise.all([
    prisma.book.count({ where: { createdById: user.id } }),
    prisma.studyNote.count({ where: { authorId: user.id } }),
    prisma.video.count({ where: { createdById: user.id } }),
    prisma.question.count({ where: { authorId: user.id } }),
    prisma.examSet.count({ where: { authorId: user.id } }),
    prisma.book.count({ where: { createdById: user.id, status: "PENDING" } }),
    prisma.studyNote.count({ where: { authorId: user.id, status: "PENDING" } }),
    prisma.video.count({ where: { createdById: user.id, status: "PENDING" } }),
    prisma.question.count({ where: { authorId: user.id, status: "PENDING" } }),
    prisma.examSet.count({ where: { authorId: user.id, status: "PENDING" } }),
    prisma.book.findMany({
      where: { createdById: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, slug: true, title: true, status: true, language: true, classNum: true },
    }),
    prisma.studyNote.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, title: true, status: true, subject: true, classNum: true },
    }),
    prisma.video.findMany({
      where: { createdById: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, title: true, status: true, subject: true, classNum: true },
    }),
    prisma.question.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, question: true, status: true, topic: true },
    }),
    prisma.examSet.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, title: true, status: true, subject: true, classNum: true },
    }),
    prisma.teacherPick.findMany({
      where: { teacherId: user.id },
      include: { book: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const pendingTotal =
    pendingBooks + pendingNotes + pendingVideos + pendingQuestions + pendingSets;

  const stats = [
    { value: bookCount, label: "My books" },
    { value: noteCount, label: "My study notes" },
    { value: videoCount, label: "My videos" },
    { value: questionCount, label: "My questions" },
    { value: setCount, label: "My exam sets" },
    { value: pendingTotal, label: "Waiting for approval" },
  ];

  // Plain row objects for the client-side DataTables (same data as before,
  // only reshaped; the Prisma queries above are untouched).
  const bookRows: TeacherRow[] = books.map((b) => ({
    id: b.id,
    title: b.title,
    status: b.status,
    detail: `Class ${b.classNum} · ${b.language}`,
    href: `/library/${b.slug}`,
  }));
  const noteRows: TeacherRow[] = notes.map((n) => ({
    id: n.id,
    title: n.title,
    status: n.status,
    detail: `${n.subject} · Class ${n.classNum}`,
  }));
  const videoRows: TeacherRow[] = videos.map((v) => ({
    id: v.id,
    title: v.title,
    status: v.status,
    detail: `${v.subject} · Class ${v.classNum}`,
  }));
  const questionRows: TeacherRow[] = questions.map((q) => ({
    id: q.id,
    title: q.question,
    status: q.status,
    detail: q.topic,
  }));
  const setRows: TeacherRow[] = sets.map((s) => ({
    id: s.id,
    title: s.title,
    status: s.status,
    detail: `${s.subject} · Class ${s.classNum}`,
  }));

  return (
    <div>
      <h1>Teacher dashboard</h1>
      <p className="muted">Hello, {user.name}. Here is your content.</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Card key={s.label} className="py-4">
            <CardContent className="px-4 text-center">
              <div className="text-2xl font-bold">{s.value}</div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <p>
        <Link className="btn small" href="/teacher/add-book">Add a book</Link>{" "}
        <Link className="btn small" href="/teacher/add-pdf">Upload a PDF</Link>{" "}
        <Link className="btn small" href="/teacher/add-video">Add a video</Link>{" "}
        <Link className="btn small" href="/teacher/add-note">Add a study note</Link>{" "}
        <Link className="btn small" href="/teacher/questions">Question bank</Link>{" "}
        <Link className="btn small amber" href="/teacher/picks">My Teacher&apos;s Picks</Link>
      </p>

      {pendingTotal > 0 && (
        <p className="rounded-xl border bg-accent px-4 py-3">
          {pendingTotal} item{pendingTotal === 1 ? "" : "s"} waiting for admin approval.
          Students can only see approved content.
        </p>
      )}

      <div className="grid grid-2">
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My books</CardTitle>
          </CardHeader>
          <CardContent>
            {books.length === 0 ? (
              <p className="text-muted-foreground">No books yet. <Link href="/teacher/add-book">Add your first book</Link>.</p>
            ) : (
              <TeacherContentTable rows={bookRows} filterPlaceholder="Filter my books…" />
            )}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My study notes</CardTitle>
          </CardHeader>
          <CardContent>
            {notes.length === 0 ? (
              <p className="text-muted-foreground">No study notes yet.</p>
            ) : (
              <TeacherContentTable rows={noteRows} filterPlaceholder="Filter my notes…" />
            )}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My videos</CardTitle>
          </CardHeader>
          <CardContent>
            {videos.length === 0 ? (
              <p className="text-muted-foreground">No videos yet.</p>
            ) : (
              <TeacherContentTable rows={videoRows} filterPlaceholder="Filter my videos…" />
            )}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My questions</CardTitle>
          </CardHeader>
          <CardContent>
            {questions.length === 0 ? (
              <p className="text-muted-foreground">No questions yet.</p>
            ) : (
              <TeacherContentTable rows={questionRows} filterPlaceholder="Filter my questions…" />
            )}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My exam sets</CardTitle>
          </CardHeader>
          <CardContent>
            {sets.length === 0 ? (
              <p className="text-muted-foreground">No exam sets yet. Build one from the question bank.</p>
            ) : (
              <TeacherContentTable rows={setRows} filterPlaceholder="Filter my exam sets…" />
            )}
          </CardContent>
        </Card>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle>My Teacher&apos;s Picks</CardTitle>
          </CardHeader>
          <CardContent>
            {picks.length === 0 ? (
              <p className="text-muted-foreground">
                No picks yet. <Link href="/teacher/picks">Pick books for students</Link>.
              </p>
            ) : (
              <ul>
                {picks.map((p) => (
                  <li key={p.id}>
                    <Link href={`/library/${p.book.slug}`}>{p.book.title}</Link>
                    {p.note ? <span className="small muted"> — {p.note}</span> : null}
                  </li>
                ))}
              </ul>
            )}
            <p>
              <Link href="/teacher/picks">Manage picks</Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
