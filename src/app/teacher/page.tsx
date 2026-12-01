import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";


export default async function TeacherDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Teacher area</h1>
        <p>This page is for teachers/admins.</p>
        <p>
          <Link href="/">Back to the library</Link>
        </p>
      </div>
    );
  }

  const [bookCount, noteCount, videoCount, questionCount, setCount] =
    await Promise.all([
      prisma.book.count({ where: { createdById: user.id } }),
      prisma.studyNote.count({ where: { authorId: user.id } }),
      prisma.video.count({ where: { createdById: user.id } }),
      prisma.question.count({ where: { authorId: user.id } }),
      prisma.examSet.count({ where: { authorId: user.id } }),
    ]);

  const [pendingBooks, pendingNotes, pendingVideos, pendingQuestions, pendingSets] =
    await Promise.all([
      prisma.book.count({ where: { createdById: user.id, status: "PENDING" } }),
      prisma.studyNote.count({ where: { authorId: user.id, status: "PENDING" } }),
      prisma.video.count({ where: { createdById: user.id, status: "PENDING" } }),
      prisma.question.count({ where: { authorId: user.id, status: "PENDING" } }),
      prisma.examSet.count({ where: { authorId: user.id, status: "PENDING" } }),
    ]);
  const pendingTotal =
    pendingBooks + pendingNotes + pendingVideos + pendingQuestions + pendingSets;

  const [books, notes, videos, questions, sets, picks] = await Promise.all([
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

  return (
    <div>
      <h1>Teacher dashboard</h1>
      <p className="muted">Hello, {user.name}. Here is your content.</p>

      <div className="stat-grid">
        <div className="stat">
          <b>{bookCount}</b>
          <span>My books</span>
        </div>
        <div className="stat">
          <b>{noteCount}</b>
          <span>My study notes</span>
        </div>
        <div className="stat">
          <b>{videoCount}</b>
          <span>My videos</span>
        </div>
        <div className="stat">
          <b>{questionCount}</b>
          <span>My questions</span>
        </div>
        <div className="stat">
          <b>{setCount}</b>
          <span>My exam sets</span>
        </div>
        <div className="stat">
          <b>{pendingTotal}</b>
          <span>Waiting for approval</span>
        </div>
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
        <p className="card" style={{ background: "#fff3c2" }}>
          {pendingTotal} item{pendingTotal === 1 ? "" : "s"} waiting for admin approval.
          Students can only see approved content.
        </p>
      )}

      <div className="grid grid-2">
        <div className="card">
          <h2>My books</h2>
          {books.length === 0 ? (
            <p className="muted">No books yet. <Link href="/teacher/add-book">Add your first book</Link>.</p>
          ) : (
            <ul>
              {books.map((b) => (
                <li key={b.id}>
                  <Link href={`/library/${b.slug}`}>{b.title}</Link>{" "}
                  <span className="chip">{b.status}</span>{" "}
                  <span className="small muted">Class {b.classNum} · {b.language}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>My study notes</h2>
          {notes.length === 0 ? (
            <p className="muted">No study notes yet.</p>
          ) : (
            <ul>
              {notes.map((n) => (
                <li key={n.id}>
                  {n.title} <span className="chip">{n.status}</span>{" "}
                  <span className="small muted">{n.subject} · Class {n.classNum}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>My videos</h2>
          {videos.length === 0 ? (
            <p className="muted">No videos yet.</p>
          ) : (
            <ul>
              {videos.map((v) => (
                <li key={v.id}>
                  {v.title} <span className="chip">{v.status}</span>{" "}
                  <span className="small muted">{v.subject} · Class {v.classNum}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>My questions</h2>
          {questions.length === 0 ? (
            <p className="muted">No questions yet.</p>
          ) : (
            <ul>
              {questions.map((q) => (
                <li key={q.id}>
                  {q.question} <span className="chip">{q.status}</span>{" "}
                  <span className="small muted">{q.topic}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>My exam sets</h2>
          {sets.length === 0 ? (
            <p className="muted">No exam sets yet. Build one from the question bank.</p>
          ) : (
            <ul>
              {sets.map((s) => (
                <li key={s.id}>
                  {s.title} <span className="chip">{s.status}</span>{" "}
                  <span className="small muted">{s.subject} · Class {s.classNum}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <h2>My Teacher&apos;s Picks</h2>
          {picks.length === 0 ? (
            <p className="muted">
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
        </div>
      </div>
    </div>
  );
}
