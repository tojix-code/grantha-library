import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BookCard from "@/components/BookCard";

const HERO_PHOTO =
  "https://images.pexels.com/photos/8500652/pexels-photo-8500652.jpeg?auto=compress&cs=tinysrgb&w=1200&h=800&fit=crop";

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
  let bookCount: number | null = null;
  let questionCount: number | null = null;
  let videoCount: number | null = null;
  let languageCount: number | null = null;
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

  try {
    const [books, questions, videos, languages, recentBooks] =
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
      ]);

    bookCount = books;
    questionCount = questions;
    videoCount = videos;
    languageCount = languages.length;
    featuredBooks = recentBooks;
  } catch (error) {
    console.error("[home] Failed to load library overview", error);
  }

  return (
    <div>
      <div className="card hero">
        <div className="hero-text">
          <h1 style={{ fontSize: "2rem" }}>Grantha Library</h1>
          <p style={{ fontSize: "1.1rem" }}>
            Digital Library and Knowledge Sharing Platform for Government
            Schools
          </p>
          <p>
            E-books, educational videos and quizzes in Kannada, Hindi and
            English for Classes 6 to 12. Teachers share their own material
            across schools, and admins see what is being read.
          </p>
          <p>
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
          </p>
        </div>
        <img
          className="hero-photo"
          src={HERO_PHOTO}
          alt="School children reading books in a library"
          width={1200}
          height={800}
          fetchPriority="high"
          decoding="async"
        />
      </div>

      <div className="stat-grid">
        <div className="stat">
          <Icon label="Books">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
            <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
          </Icon>
          <b>{bookCount ?? "Unavailable"}</b>
          <span>books · Classes 6-12</span>
        </div>
        <div className="stat">
          <Icon label="Quiz questions">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </Icon>
          <b>{questionCount ?? "Unavailable"}</b>
          <span>quiz questions</span>
        </div>
        <div className="stat">
          <Icon label="Video lessons">
            <polygon points="23 7 16 12 23 17 23 7" />
            <rect x="1" y="5" width="15" height="14" rx="2" />
          </Icon>
          <b>{videoCount ?? "Unavailable"}</b>
          <span>video lessons</span>
        </div>
        <div className="stat">
          <Icon label="Languages">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </Icon>
          <b>{languageCount ?? "Unavailable"}</b>
          <span>languages</span>
        </div>
      </div>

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
          <div className="grid grid-2">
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
          </div>
        </section>
      )}

      <div className="grid grid-2">
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </span>
          <h2>For students</h2>
          <p>
            Read e-books by class and subject, watch video lessons, take
            quizzes linked to each book, track your progress, earn points and
            badges, and keep a daily reading streak.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <h2>For teachers</h2>
          <p>
            Add books, notes and videos, build quiz questions in the Question
            Bank, pick books for your class on the Teacher&apos;s Picks shelf,
            and share material with other schools.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="20" x2="12" y2="10" />
              <line x1="18" y1="20" x2="18" y2="4" />
              <line x1="6" y1="20" x2="6" y2="16" />
            </svg>
          </span>
          <h2>For admins</h2>
          <p>
            Approve teacher-submitted content, see users, most-read books and
            language-wise usage across schools.
          </p>
        </div>
        <div className="card">
          <span className="audience-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <h2>Exam Prep</h2>
          <p>
            Timed practice sets by subject and class in mock-test style, with
            per-question review after you finish.
          </p>
        </div>
      </div>

      <div className="card">
        <h2>Demo accounts</h2>
        <p className="small muted">
          Seeded by the demo data. Use these to explore every role.
        </p>
        <table className="table">
          <thead>
            <tr>
              <th>Role</th>
              <th>Email</th>
              <th>Password</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <span className="role-badge">Student</span> Aditya
              </td>
              <td>aditya@grantha.local</td>
              <td>student123</td>
            </tr>
            <tr>
              <td>
                <span className="role-badge">Teacher</span>
              </td>
              <td>teacher@grantha.local</td>
              <td>teacher123</td>
            </tr>
            <tr>
              <td>
                <span className="role-badge">Admin</span>
              </td>
              <td>admin@grantha.local</td>
              <td>admin123</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
