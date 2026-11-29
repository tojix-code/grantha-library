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
}: BookCardProps) {
  return (
    <div className="card" style={{ height: "100%" }}>
      <div className={`book-cover ${COVER_CLASS[cover] ?? "cover-teal"}`}>
        {glyph}
      </div>
      <h3 style={{ fontSize: "1.05rem" }}>{title}</h3>
      <p className="small muted">
        {author} · {classLabel}
      </p>
      <p>
        <span className="chip">{language}</span>
        <span className="chip">{subject}</span>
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
      <p>
        <Link href={`/library/${slug}`} className="btn small">
          Open book
        </Link>{" "}
        <Link href={`/quiz/${slug}`} className="btn small ghost">
          Take quiz
        </Link>
      </p>
    </div>
  );
}
