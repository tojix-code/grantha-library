import Link from "next/link";

export type BookCardProps = {
  slug: string;
  title: string;
  author: string;
  language: string;
  subject: string;
  classLabel: string;
  glyph: string;
  cover: string;
  chapterCount: number;
  questionCount: number;
  progressPct?: number; // 0-100, when the reader has started this book
  note?: string; // teacher's pick note, shown inside the card
  isPdf?: boolean; // true when the book's chapters are real PDF files
};

const COVER_CLASS: Record<string, string> = {
  teal: "cover-teal",
  amber: "cover-amber",
  river: "cover-river",
  leaf: "cover-leaf",
  grid: "cover-grid",
  flag: "cover-flag",
  stone: "cover-stone",
  drop: "cover-drop",
  sun: "cover-sun",
  clay: "cover-clay",
  ink: "cover-ink",
  pine: "cover-pine",
  wave: "cover-wave",
  plum: "cover-plum",
  sand: "cover-sand",
  rose: "cover-rose",
};

export default function BookCard({
  slug,
  title,
  author,
  language,
  subject,
  classLabel,
  glyph,
  cover,
  chapterCount,
  questionCount,
  progressPct,
  note,
  isPdf,
}: BookCardProps) {
  // Some books have the language as their subject (e.g. English / English);
  // show that chip only once.
  const chips = Array.from(
    new Map(
      [language, subject]
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => [s.toLowerCase(), s] as [string, string])
    ).values()
  );
  return (
    <div className="card book-card" style={{ height: "100%" }}>
      <div
        className={`book-cover ${COVER_CLASS[cover] ?? "cover-teal"}`}
      >
        <span className="cover-class">{classLabel}</span>
        <h3 className="cover-title">{title}</h3>
        <span className="cover-glyph" aria-hidden="true">
          {glyph}
        </span>
      </div>
      <div className="book-info">
        <p className="small muted">
          {author} · {classLabel}
        </p>
        <p>
          {chips.map((chip) => (
            <span key={chip} className="chip">
              {chip}
            </span>
          ))}
          {isPdf && <span className="chip">PDF</span>}
          <span className="chip amber">
            {chapterCount} chapters · {questionCount} quiz questions
          </span>
        </p>
        {typeof progressPct === "number" && (
          <div style={{ margin: "8px 0" }}>
            <div className="progress-bar">
              <div style={{ width: `${progressPct}%` }} />
            </div>
            <p className="small muted">{progressPct}% read</p>
          </div>
        )}
        <p className="btn-row">
          <Link href={`/library/${slug}`} className="btn small">
            Open book
          </Link>{" "}
          {questionCount > 0 && (
            <Link href={`/quiz/${slug}`} className="btn small ghost">
              Take quiz
            </Link>
          )}
        </p>
        {note && (
          <p className="small pick-note">&ldquo;{note}&rdquo;</p>
        )}
      </div>
    </div>
  );
}
