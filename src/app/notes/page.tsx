import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SearchParams = {
  language?: string;
  subject?: string;
  classNum?: string;
};

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const language = sp.language || "";
  const subject = sp.subject || "";
  const classFilter = sp.classNum?.trim() || "";
  const classNum = classFilter ? parseInt(classFilter, 10) : NaN;

  // The sign-in check, the filter values and the note list do not
  // depend on each other, so fetch them all at the same time.
  const [, allApproved, notes] = await Promise.all([
    requireUser(),
    prisma.studyNote.findMany({
      where: { status: "APPROVED" },
      select: { language: true, subject: true, classNum: true },
    }),
    prisma.studyNote.findMany({
      where: {
        status: "APPROVED",
        ...(language ? { language } : {}),
        ...(subject ? { subject } : {}),
        ...(Number.isFinite(classNum) ? { classNum } : {}),
      },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const languages = Array.from(
    new Set(allApproved.map((n) => n.language))
  ).sort();
  const subjects = Array.from(new Set(allApproved.map((n) => n.subject))).sort();
  const classes = Array.from(new Set(allApproved.map((n) => n.classNum))).sort(
    (a, b) => a - b
  );

  function href(overrides: Partial<SearchParams>): string {
    const params = new URLSearchParams();
    const next: SearchParams = { language, subject, classNum: classFilter, ...overrides };
    if (next.language) params.set("language", next.language);
    if (next.subject) params.set("subject", next.subject);
    if (next.classNum) params.set("classNum", next.classNum);
    const s = params.toString();
    return s ? `/notes?${s}` : "/notes";
  }

  return (
    <div>
      <h1>Study notes</h1>
      <p className="muted">
        {notes.length} note{notes.length === 1 ? "" : "s"} · written by your
        teachers, checked by an admin
      </p>

      <div className="tabs">
        <Link href={href({ language: undefined })} className={language ? "" : "active"}>
          All languages
        </Link>
        {languages.map((lang) => (
          <Link
            key={lang}
            href={href({ language: lang })}
            className={language === lang ? "active" : ""}
          >
            {lang}
          </Link>
        ))}
      </div>

      <div className="tabs">
        <Link href={href({ subject: undefined })} className={subject ? "" : "active"}>
          All subjects
        </Link>
        {subjects.map((sub) => (
          <Link
            key={sub}
            href={href({ subject: sub })}
            className={subject === sub ? "active" : ""}
          >
            {sub}
          </Link>
        ))}
      </div>

      <div className="tabs">
        <Link href={href({ classNum: undefined })} className={classFilter ? "" : "active"}>
          All classes
        </Link>
        {classes.map((c) => (
          <Link
            key={c}
            href={href({ classNum: String(c) })}
            className={classFilter === String(c) ? "active" : ""}
          >
            Class {c}
          </Link>
        ))}
      </div>

      {notes.length === 0 ? (
        <div className="card">
          <p>No study notes match these filters.</p>
          <p>
            <Link href="/notes" className="btn ghost">
              Clear filters
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {notes.map((n) => (
            <div className="card" key={n.id}>
              <h3>{n.title}</h3>
              <p>
                <span className="chip">{n.language}</span>
                <span className="chip">{n.subject}</span>
                <span className="chip amber">Class {n.classNum}</span>
                {n.fileUrl && <span className="chip">📎 Attachment</span>}
              </p>
              <p className="small muted">
                by {n.author.name} ·{" "}
                {n.createdAt.toLocaleDateString("en-IN")}
              </p>
              <p>
                <Link href={`/notes/${n.id}`} className="btn small">
                  Read note
                </Link>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
