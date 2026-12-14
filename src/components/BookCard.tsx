import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import Progress from "@/components/ui/progress";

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

export const COVER_CLASS: Record<string, string> = {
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

// A photo chosen by a book's slug wins over the cover-key photo. Used for
// books whose cover key is shared with another book (the two NCERT PDFs
// uploaded by a teacher both default to "teal", so they would otherwise show
// the same sunlight photo as Light).
const COVER_PHOTO_BY_SLUG: Record<string, string> = {
  fepr101:
    "https://images.pexels.com/photos/6929278/pexels-photo-6929278.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
  fepr1ps:
    "https://images.pexels.com/photos/6157214/pexels-photo-6157214.jpeg?auto=compress&cs=tinysrgb&w=600&h=900&fit=crop",
};
// Real photographs (Pexels) for the 16 seeded books, one per cover key.
// A cover key with no photo here falls back to the plain colour tile.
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

export function coverPhotoFor(slug: string, cover: string): string | undefined {
  // A teacher-uploaded cover image is stored in the cover field as
  // its Blob URL. It wins over the stock photos, and the cover box
  // crops it to the 2:3 cover shape (object-fit: cover).
  if (/^https:\/\//i.test(cover)) return cover;
  return COVER_PHOTO_BY_SLUG[slug] ?? COVER_PHOTO[cover];
}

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
  const photo = coverPhotoFor(slug, cover);
  return (
    <Card className="h-full book-card-shell">
      <CardContent className="flex-1 px-6">
        <div className="book-card" style={{ height: "100%" }}>
          <div
            className={`book-cover ${photo ? "book-cover-photo" : COVER_CLASS[cover] ?? "cover-teal"}`}
          >
            {photo && (
              <Image className="cover-photo" src={photo} alt="" width={256} height={384} loading="lazy" />
            )}
            <span className="cover-class">{classLabel}</span>
            <h3 className="cover-title">{title}</h3>
            {!photo && (
              <span className="cover-glyph" aria-hidden="true">
                {glyph}
              </span>
            )}
          </div>
          <div className="book-info">
            <h3 className="book-info-title">{title}</h3>
            <p className="small muted">{author}</p>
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
                <Progress value={progressPct} label={`${progressPct}% read`} />
                <p className="small muted">{progressPct}% read</p>
              </div>
            )}
            <p className="btn-row">
              <Link href={`/library/${slug}`} className="btn small">
                Open book
              </Link>{" "}
              {questionCount > 0 && (
                <Link href={`/quiz/${slug}`} className="btn small outline-amber">
                  Take quiz
                </Link>
              )}
            </p>
            {note && (
              <p className="small pick-note">&ldquo;{note}&rdquo;</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
