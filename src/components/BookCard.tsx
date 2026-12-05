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

// Real photographs (Pexels) for seeded covers and subject-based fallbacks.
const COVER_PHOTO: Record<string, string> = {
  teal: "https://images.pexels.com/photos/18955749/pexels-photo-18955749.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  river: "https://images.pexels.com/photos/36123978/pexels-photo-36123978.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  amber: "https://images.pexels.com/photos/6248721/pexels-photo-6248721.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  leaf: "https://images.pexels.com/photos/14580623/pexels-photo-14580623.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  grid: "https://images.pexels.com/photos/5184955/pexels-photo-5184955.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  flag: "https://images.pexels.com/photos/9212237/pexels-photo-9212237.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  stone: "https://images.pexels.com/photos/6414010/pexels-photo-6414010.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  drop: "https://images.pexels.com/photos/59831/water-drop-rain-falling-pouring-59831.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  sun: "https://images.pexels.com/photos/3429347/pexels-photo-3429347.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  clay: "https://images.pexels.com/photos/11998662/pexels-photo-11998662.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  ink: "https://images.pexels.com/photos/35155219/pexels-photo-35155219.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  pine: "https://images.pexels.com/photos/8325941/pexels-photo-8325941.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  wave: "https://images.pexels.com/photos/37609532/pexels-photo-37609532/free-photo-of-ancient-stone-temple-in-hampi-karnataka-india.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  plum: "https://images.pexels.com/photos/9366096/pexels-photo-9366096.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  sand: "https://images.pexels.com/photos/5717723/pexels-photo-5717723.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  rose: "https://images.pexels.com/photos/1125776/pexels-photo-1125776.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
};

const SUBJECT_COVER: Record<string, string> = {
  science: "leaf",
  mathematics: "grid",
  maths: "grid",
  english: "river",
  kannada: "wave",
  hindi: "rose",
  history: "stone",
  geography: "wave",
  "social science": "stone",
  "environmental science": "leaf",
};

export function getBookCoverPhoto(cover: string, subject: string): string {
  const subjectCover = SUBJECT_COVER[subject.toLowerCase()];
  return COVER_PHOTO[cover] ?? COVER_PHOTO[subjectCover ?? ""] ?? COVER_PHOTO.teal;
}

export function getDisplayBookTitle(
  title: string,
  subject: string,
  classLabel: string
): string {
  if (/^[a-z]{2,}\d+[a-z0-9]*$/i.test(title.trim())) {
    return `${subject} ${classLabel} Reader`;
  }
  return title;
}

export function getDisplayChapterTitle(title: string, index: number): string {
  return /^[a-z]{2,}\d+[a-z0-9]*$/i.test(title.trim())
    ? `Chapter ${index + 1}`
    : title;
}

export default function BookCard({
  slug,
  title,
  author,
  language,
  subject,
  classLabel,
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
  const photo = getBookCoverPhoto(cover, subject);
  const displayTitle = getDisplayBookTitle(title, subject, classLabel);
  return (
    <div className="card book-card" style={{ height: "100%" }}>
      <div className="book-cover book-cover-photo">
        <img
          className="cover-photo"
          src={photo}
          alt=""
          width={128}
          height={192}
          loading="lazy"
          decoding="async"
        />
        <span className="cover-class">{classLabel}</span>
        <h3 className="cover-title">{displayTitle}</h3>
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
