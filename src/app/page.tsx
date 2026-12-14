import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import BookCard, { coverPhotoFor } from "@/components/BookCard";
import { FocusCards } from "@/components/ui/focus-cards";
import NumberTicker from "@/components/NumberTicker";
import BookCarousel from "@/components/BookCarousel";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

const HERO_PHOTO =
  "https://images.pexels.com/photos/8500652/pexels-photo-8500652.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop";

const AUDIENCE_ITEMS = [
  {
    title: "For students",
    description:
      "Read e-books by class and subject, watch video lessons, take quizzes linked to each book, track your progress, earn points and badges, and keep a daily reading streak.",
    link: "/library",
    linkLabel: "Browse the library",
  },
  {
    title: "For teachers",
    description:
      "Add books, notes and videos, build quiz questions in the Question Bank, pick books for your class on the Teacher's Picks shelf, and share material with other schools.",
    link: "/teacher",
    linkLabel: "Open the teacher area",
  },
  {
    title: "For admins",
    description:
      "Approve teacher-submitted content, see users, most-read books and language-wise usage across schools.",
    link: "/admin",
    linkLabel: "Open the admin area",
  },
  {
    title: "Exam Prep",
    description:
      "Timed practice sets by subject and class — mock-test style, with per-question review after you finish.",
    link: "/exam-prep",
    linkLabel: "Start practising",
  },
];

function Icon({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  return (
    <span className="stat-icon" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{label}</span>
    </span>
  );
}

export default async function HomePage() {
  // The signed-in user and the library counts do not depend on each
  // other, so start the user lookup now and let it run while the
  // counts load, instead of waiting for it first.
  const userPromise = getCurrentUser();
  let bookCount = 16;
  let questionCount = 83;
  let videoCount = 8;
  let languageCount = 3;
  let featuredBooks: Array<{
    id: string;
    slug: string;
    title: string;
    author: string;
    language: string;
    subject: string;
    classLabel: string;
    glyph: string;
    cover: string;
    _count: { chapters: number; questions: number };
  }> = [];
  let classCounts: Record<number, number> = {};

  try {
    const [books, questions, videos, languages, recentBooks, byClass] =
      await Promise.all([
        prisma.book.count({ where: { status: "APPROVED" } }),
        prisma.question.count({ where: { status: "APPROVED" } }),
        prisma.video.count({ where: { status: "APPROVED" } }),
        prisma.book.findMany({
          where: { status: "APPROVED" },
          select: { language: true },
          distinct: ["language"],
        }),
        prisma.book.findMany({
          where: { status: "APPROVED" },
          include: { _count: { select: { chapters: true, questions: true } } },
          orderBy: { createdAt: "desc" },
          take: 4,
        }),
        prisma.book.groupBy({
          by: ["classNum"],
          where: { status: "APPROVED" },
          _count: { _all: true },
        }),
      ]);

    bookCount = books;
    questionCount = questions;
    videoCount = videos;
    languageCount = languages.length;
    featuredBooks = recentBooks;
    classCounts = Object.fromEntries(
      byClass.map((row) => [row.classNum, row._count._all])
    );
  } catch (error) {
    console.error("[home] Failed to load library overview", error);
  }

  const currentUser = await userPromise;

  const homeStats = [
    {
      icon: (
        <Icon label="Books">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </Icon>
      ),
      value: bookCount,
      label: "books · Classes 6–12",
    },
    {
      icon: (
        <Icon label="Quiz questions">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </Icon>
      ),
      value: questionCount,
      label: "quiz questions",
    },
    {
      icon: (
        <Icon label="Video lessons">
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" />
        </Icon>
      ),
      value: videoCount,
      label: "video lessons",
    },
    {
      icon: (
        <Icon label="Languages">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </Icon>
      ),
      value: languageCount,
      label: "languages",
    },
  ];

  // FocusCards needs a real photo per card; fall back to the BookCard grid
  // if any featured book has no photo (e.g. a teacher-added cover key).
  const focusCards = featuredBooks.map((book) => ({
    title: book.title,
    src: coverPhotoFor(book.slug, book.cover),
    href: `/library/${book.slug}`,
  }));
  const allHavePhotos = focusCards.every((c) => Boolean(c.src));

  return (
    <div>
      <div className="card hero">
        <div className="hero-text">
          <h1 style={{ fontSize: "2rem" }}>
            {currentUser
              ? `Welcome back, ${currentUser.name.split(" ")[0]}`
              : "Grantha Library"}
          </h1>
          <p style={{ fontSize: "1.1rem" }}>
            Digital Library and Knowledge Sharing Platform for Government
            Schools
          </p>
          <p>
            E-books, educational videos and quizzes in Kannada, Hindi and
            English — for Classes 6 to 12. Teachers share their own material
            across schools, and admins see what is being read.
          </p>
          <p>
            {currentUser ? (
              <>
                <Link href="/dashboard" className="btn amber">
                  Go to Dashboard
                </Link>{" "}
                <Link
                  href="/library"
                  className="btn ghost"
                  style={{ color: "#fff", borderColor: "#fff" }}
                >
                  Browse the Library
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn amber">
                  Log in to start reading
                </Link>{" "}
                <Link
                  href="/register"
                  className="btn ghost"
                  style={{ color: "#fff", borderColor: "#fff" }}
                >
                  Create an account
                </Link>
              </>
            )}
          </p>
        </div>
        <Image
          className="hero-photo"
          src={HERO_PHOTO}
          alt="School children reading books in a library"
          width={640}
          height={480}
          priority
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {homeStats.map((s) => (
          <Card key={s.label} className="py-4 stat-card">
            <CardContent className="px-4 text-center">
              {s.icon}
              <div className="text-2xl font-bold"><NumberTicker value={s.value} /></div>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <section aria-labelledby="browse-class-title" style={{ marginTop: 40 }}>
        <div className="section-heading">
          <div>
            <p className="eyebrow">One tap to your books</p>
            <h2 id="browse-class-title">Browse by class</h2>
          </div>
        </div>
        <div className="class-tiles">
          {[6, 7, 8, 9, 10, 11, 12].map((n) => (
            <Link
              key={n}
              href={`/library?classNum=${n}`}
              className="class-tile"
              aria-label={`Class ${n} books`}
            >
              <span className="class-num">{n}</span>
              <span className="class-name">Class {n}</span>
              <span className="class-count">
                {classCounts[n] ?? 0} book{(classCounts[n] ?? 0) === 1 ? "" : "s"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {featuredBooks.length > 0 && (
        <section className="featured-section" aria-labelledby="featured-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Explore the library</p>
              <h2 id="featured-title">Recently added books</h2>
            </div>
            <Link href="/library" className="btn ghost small">
              View all books
            </Link>
          </div>
          {allHavePhotos ? (
            <FocusCards
              cards={focusCards.map((c) => ({
                title: c.title,
                src: c.src as string,
                href: c.href,
              }))}
            />
          ) : (
            <BookCarousel>
              {featuredBooks.map((book) => (
                <BookCard
                  key={book.id}
                  slug={book.slug}
                  title={book.title}
                  author={book.author}
                  language={book.language}
                  subject={book.subject}
                  classLabel={book.classLabel}
                  glyph={book.glyph}
                  cover={book.cover}
                  chapterCount={book._count.chapters}
                  questionCount={book._count.questions}
                />
              ))}
            </BookCarousel>
          )}
        </section>
      )}

      <div className="bento-grid">
        {AUDIENCE_ITEMS.map((item, i) => (
          <Link
            key={item.title}
            href={item.link}
            className={`bento-card${i === 0 || i === 3 ? " wide" : ""}`}
          >
            <h3>{item.title}</h3>
            <p>{item.description}</p>
            {item.linkLabel && <p className="bento-link">{item.linkLabel} →</p>}
          </Link>
        ))}
      </div>

    </div>
  );
}
