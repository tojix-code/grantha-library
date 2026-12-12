import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BookCard from "@/components/BookCard";


type SearchParams = {
  language?: string;
  subject?: string;
  classNum?: string;
  q?: string;
  sort?: string;
};

const SORTS = [
  { value: "title", label: "Title A–Z" },
  { value: "class", label: "Class" },
  { value: "newest", label: "Newest" },
] as const;

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const language = sp.language || "";
  const subject = sp.subject || "";
  const classNum = sp.classNum ? parseInt(sp.classNum, 10) : NaN;
  const q = (sp.q || "").trim();
  const sort = sp.sort === "class" || sp.sort === "newest" ? sp.sort : "title";

  // The filter values and the filtered book list do not depend on
  // each other, so fetch them at the same time.
  const [allApproved, books] = await Promise.all([
    prisma.book.findMany({
      where: { status: "APPROVED" },
      select: { language: true, subject: true, classNum: true, classLabel: true },
    }),
    prisma.book.findMany({
      where: {
        status: "APPROVED",
        ...(language ? { language } : {}),
        ...(subject ? { subject } : {}),
        ...(!Number.isNaN(classNum) ? { classNum } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: "insensitive" } },
                { author: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        _count: { select: { chapters: true, questions: true } },
        chapters: { select: { pdfUrl: true } },
      },
      orderBy:
        sort === "class"
          ? [{ classNum: "asc" }, { title: "asc" }]
          : sort === "newest"
            ? { createdAt: "desc" }
            : { title: "asc" },
    }),
  ]);
  // Distinct filter values from the approved books.
  const languages = Array.from(new Set(allApproved.map((b) => b.language))).sort();
  const subjects = Array.from(new Set(allApproved.map((b) => b.subject))).sort();
  const classes = Array.from(
    new Map(allApproved.map((b) => [b.classNum, b.classLabel])).entries()
  ).sort((a, b) => a[0] - b[0]);

  function href(overrides: Partial<SearchParams>): string {
    const params = new URLSearchParams();
    const next: SearchParams = {
      language,
      subject,
      classNum: Number.isNaN(classNum) ? undefined : String(classNum),
      q: q || undefined,
      sort,
      ...overrides,
    };
    if (next.language) params.set("language", next.language);
    if (next.subject) params.set("subject", next.subject);
    if (next.classNum) params.set("classNum", next.classNum);
    if (next.q) params.set("q", next.q);
    if (next.sort && next.sort !== "title") params.set("sort", next.sort);
    const s = params.toString();
    return s ? `/library?${s}` : "/library";
  }

  return (
    <div>
      <h1>Library</h1>
      <p className="muted">
        {books.length} book{books.length === 1 ? "" : "s"} · Classes 6 to 12 ·
        Kannada, Hindi and English
      </p>

      <form method="get" action="/library" className="card search-form">
        <div className="search-row">
          <div className="search-grow">
            <label htmlFor="q">Search by title or author</label>
            <input
              id="q"
              name="q"
              className="input"
              type="search"
              defaultValue={q}
              placeholder="e.g. Science, Indian Economy…"
            />
          </div>
          <div className="search-sort">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" name="sort" className="input" defaultValue={sort}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <button className="btn" type="submit">
              Search
            </button>{" "}
            {(q || language || subject || !Number.isNaN(classNum) || sort !== "title") && (
              <Link href="/library" className="btn ghost">
                Clear filters
              </Link>
            )}
          </div>
        </div>
        {language && <input type="hidden" name="language" value={language} />}
        {subject && <input type="hidden" name="subject" value={subject} />}
        {!Number.isNaN(classNum) && (
          <input type="hidden" name="classNum" value={String(classNum)} />
        )}
      </form>

      <p className="filter-label">Language</p>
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

      <p className="filter-label">Subject</p>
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

      <p className="filter-label">Class</p>
      <div className="tabs">
        <Link
          href={href({ classNum: undefined })}
          className={Number.isNaN(classNum) ? "active" : ""}
        >
          All classes
        </Link>
        {classes.map(([num, label]) => (
          <Link
            key={num}
            href={href({ classNum: String(num) })}
            className={classNum === num ? "active" : ""}
          >
            {label}
          </Link>
        ))}
      </div>

      {books.length === 0 ? (
        <div className="card empty-state">
          <p>No books match these filters.</p>
          <p className="muted">Try a different search, or clear the filters to see the full library.</p>
          <p>
            <Link href="/library" className="btn ghost">
              Clear all filters
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid grid-2">
          {books.map((b) => (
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
              isPdf={b.chapters.some((c) => c.pdfUrl)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
