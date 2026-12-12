import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";


export default async function ExamPrepPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; classNum?: string }>;
}) {
  // The sign-in check and the two set lists do not depend on each
  // other, so start them all at the same time. The attempts list needs
  // the user, so it still waits.
  const userPromise = requireUser();
  const params = await searchParams;
  const subjectFilter = params.subject?.trim() || "";
  const classFilter = params.classNum?.trim() || "";
  const classNum = classFilter ? parseInt(classFilter, 10) : NaN;

  const [user, sets, allSets] = await Promise.all([
    userPromise,
    prisma.examSet.findMany({
      where: {
        status: "APPROVED",
        ...(subjectFilter ? { subject: subjectFilter } : {}),
        ...(Number.isFinite(classNum) ? { classNum } : {}),
      },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.examSet.findMany({
      where: { status: "APPROVED" },
      select: { subject: true, classNum: true },
    }),
  ]);
  const subjects = [...new Set(allSets.map((s) => s.subject))].sort();
  const classes = [...new Set(allSets.map((s) => s.classNum))].sort(
    (a, b) => a - b
  );

  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: user.id, examSetId: { not: null } },
    include: { examSet: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div>
      <h1>Exam Prep</h1>
      <p className="muted">
        Practice tests made from real questions. Pick a set, answer against
        the clock, and see your score and review at the end.
      </p>

      <form method="get" className="card">
        <div className="grid grid-2">
          <div>
            <label htmlFor="subject">Subject</label>
            <select
              id="subject"
              name="subject"
              className="input"
              defaultValue={subjectFilter}
            >
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="classNum">Class</label>
            <select
              id="classNum"
              name="classNum"
              className="input"
              defaultValue={classFilter}
            >
              <option value="">All classes</option>
              {classes.map((c) => (
                <option key={c} value={String(c)}>
                  Class {c}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button type="submit" className="btn small">
            Filter
          </button>
          <Link href="/exam-prep" className="btn small ghost">
            Clear
          </Link>
        </div>
      </form>

      {sets.length === 0 ? (
        <div className="card">
          <p>No practice sets match these filters yet.</p>
          <p className="small muted">
            Try clearing the filters, or check back later.
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {sets.map((set) => (
            <div key={set.id} className="card">
              <h2>{set.title}</h2>
              <p>
                <span className="chip">{set.subject}</span>
                <span className="chip amber">Class {set.classNum}</span>
                <span className="chip">{set.language}</span>
              </p>
              <p className="small muted">
                {set.questionIds.length} question
                {set.questionIds.length === 1 ? "" : "s"} ·{" "}
                {set.timeLimitMin} minutes
                {set.author ? ` · by ${set.author.name}` : ""}
              </p>
              <Link href={`/exam-prep/${set.id}`} className="btn amber">
                Start test
              </Link>
            </div>
          ))}
        </div>
      )}

      <h2 style={{ marginTop: 24 }}>My past tests</h2>
      {attempts.length === 0 ? (
        <p className="muted">
          You have not taken an Exam Prep test yet. Your results will show
          here.
        </p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Practice set</th>
              <th>Score</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a) => {
              const pct =
                a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
              return (
                <tr key={a.id}>
                  <td>{a.examSet?.title ?? "Practice set"}</td>
                  <td>
                    {a.score}/{a.total} ({pct}%)
                  </td>
                  <td>{a.createdAt.toLocaleDateString("en-IN")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
