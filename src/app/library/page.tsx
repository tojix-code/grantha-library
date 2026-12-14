import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BookCard from "@/components/BookCard";
import FilterSelect from "./FilterSelect";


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

  // Link that keeps the other filters but removes one, for the
  // removable filter tags under the search bar.
  function hrefWithout(remove: "language" | "subject" | "classNum" | "q"): string {
    const params = new URLSearchParams();
    if (language && remove !== "language") params.set("language", language);
    if (subject && remove !== "subject") params.set("subject", subject);
    if (!Number.isNaN(classNum) && remove !== "classNum")
      params.set("classNum", String(classNum));
    if (q && remove !== "q") params.set("q", q);
    if (sort !== "title") params.set("sort", sort);
    const s = params.toString();
    return s ? `/library?${s}` : "/library";
  }
  const activeTags: { label: string; href: string }[] = [
    ...(q ? [{ label: `"${q}"`, href: hrefWithout("q") }] : []),
    ...(language ? [{ label: language, href: hrefWithout("language") }] : []),
    ...(subject ? [{ label: subject, href: hrefWithout("subject") }] : []),
    ...(!Number.isNaN(classNum)
      ? [{ label: `Class ${classNum}`, href: hrefWithout("classNum") }]
      : []),
  ];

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
          <div className="search-filter">
            <label htmlFor="language">Language</label>
            <FilterSelect id="language" name="language" defaultValue={language}>
              <option value="">All languages</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </FilterSelect>
          </div>
          <div className="search-filter">
            <label htmlFor="subject">Subject</label>
            <FilterSelect id="subject" name="subject" defaultValue={subject}>
              <option value="">All subjects</option>
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </FilterSelect>
          </div>
          <div className="search-filter">
            <label htmlFor="classNum">Class</label>
            <FilterSelect
              id="classNum"
              name="classNum"
              defaultValue={Number.isNaN(classNum) ? "" : String(classNum)}
            >
              <option value="">All classes</option>
              {classes.map(([num, label]) => (
                <option key={num} value={String(num)}>
                  {label}
                </option>
              ))}
            </FilterSelect>
          </div>
          <div className="search-sort">
            <label htmlFor="sort">Sort by</label>
            <FilterSelect id="sort" name="sort" defaultValue={sort}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </FilterSelect>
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
      </form>

      {activeTags.length > 0 && (
        <div className="filter-tags" aria-label="Active filters">
          <span className="small muted">Showing:</span>
          {activeTags.map((tag) => (
            <Link
              key={tag.label}
              href={tag.href}
              className="filter-tag"
              aria-label={`Remove filter ${tag.label}`}
            >
              {tag.label} <span className="filter-tag-x" aria-hidden="true">✕</span>
            </Link>
          ))}
        </div>
      )}

      {books.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-icon" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 7.2C9.9 5.7 7.2 5.1 4.2 5.5v12.4c3-.4 5.7.2 7.8 1.7 2.1-1.5 4.8-2.1 7.8-1.7V5.5c-3-.4-5.7.2-7.8 1.7Z" />
              <path d="M12 7.2v12.4" />
              <circle cx="17.5" cy="17.5" r="3.2" />
              <line x1="20" y1="20" x2="22" y2="22" />
            </svg>
          </div>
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
