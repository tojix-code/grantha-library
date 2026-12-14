import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QuestionBank from "./QuestionBank";


export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; classNum?: string; bookSlug?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Question bank</h1>
        <p>This page is for teachers/admins.</p>
        <p>
          <Link href="/">Back to the library</Link>
        </p>
      </div>
    );
  }

  const params = await searchParams;
  // On the first visit (no filter chosen yet) load Class 6 only, so
  // the page stays light instead of rendering every question at once.
  // Once the teacher uses the dropdowns, their choice is followed,
  // including "All" if they pick it.
  const isFirstLoad =
    params.subject === undefined &&
    params.classNum === undefined &&
    params.bookSlug === undefined;
  const subject = params.subject?.trim() || undefined;
  const classNum = params.classNum
    ? Number(params.classNum)
    : isFirstLoad
      ? 6
      : undefined;
  const bookSlug = params.bookSlug?.trim() || undefined;

  let bookId: string | undefined;
  if (bookSlug) {
    const book = await prisma.book.findUnique({ where: { slug: bookSlug } });
    bookId = book?.id;
  }

  const [questions, books, subjects] = await Promise.all([
    prisma.question.findMany({
      where: {
        OR: [{ authorId: user.id }, { status: "APPROVED" }],
        subject,
        classNum: classNum && Number.isInteger(classNum) ? classNum : undefined,
        bookId,
      },
      include: {
        book: { select: { title: true, slug: true } },
        author: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.book.findMany({
      where: { status: "APPROVED" },
      orderBy: { title: "asc" },
      select: { id: true, title: true, slug: true },
    }),
    prisma.question.findMany({
      where: { subject: { not: null } },
      distinct: ["subject"],
      select: { subject: true },
    }),
  ]);

  return (
    <div>
      <p>
        <Link className="btn small ghost" href="/teacher">← Back to Teacher</Link>
      </p>
      <h1>Question bank</h1>
      <p className="muted">
        Add questions, edit or delete your own, and build exam sets. You can see your
        own questions and approved questions from other teachers.
      </p>

      <div className="card">
        <form method="get">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
            <div>
              <label htmlFor="f-subject">Subject</label>
              <select id="f-subject" name="subject" className="input" defaultValue={subject ?? ""}>
                <option value="">All subjects</option>
                {subjects.map((s) => (
                  <option key={s.subject} value={s.subject ?? ""}>{s.subject}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-class">Class</label>
              <select id="f-class" name="classNum" className="input" defaultValue={classNum ? String(classNum) : ""}>
                <option value="">All classes</option>
                {[6, 7, 8, 9, 10, 11, 12].map((n) => (
                  <option key={n} value={n}>Class {n}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="f-book">Book</label>
              <select id="f-book" name="bookSlug" className="input" defaultValue={bookSlug ?? ""}>
                <option value="">All books</option>
                {books.map((b) => (
                  <option key={b.slug} value={b.slug}>{b.title}</option>
                ))}
              </select>
            </div>
            <button className="btn small" type="submit">Filter</button>
            <Link className="btn small ghost" href="/teacher/questions">Clear</Link>
          </div>
        </form>
      </div>

      <QuestionBank questions={questions} userId={user.id} />
    </div>
  );
}
