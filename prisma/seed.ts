/**
 * Grantha Library seed — loads the real Slice 1 demo content into the DB.
 * Source: prisma/seed-data/ (copied from the Slice 1 Vercel demo):
 * 16 books (5 Kannada, 5 Hindi, 6 English, Classes 6-12),
 * a quiz for every book (83 questions), 8 YouTube videos,
 * demo student Aditya, and the demo leaderboard.
 * Nothing here is invented — every book, question and video comes from
 * the demo files. Run with: npx prisma db seed
 *
 * Demo passwords: NEVER hardcode them here. Each demo password comes from
 * DEMO_STUDENT_PASSWORD / DEMO_TEACHER_PASSWORD / DEMO_ADMIN_PASSWORD
 * when set; otherwise a strong random password is generated and printed
 * in the seed output (save it — it is not stored anywhere else).
 */
import "dotenv/config";
import { Role } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const SEED_DIR = path.join(__dirname, "seed-data");

type CatalogBook = {
  id: string;
  title: string;
  author: string;
  language: string;
  subject: string;
  classLabel: string;
  description: string;
  glyph: string;
  cover: string;
  hasQuiz: boolean;
};

type BookFile = CatalogBook & {
  chapters: { index: number; title: string; paragraphs: string[] }[];
  quiz: {
    bookTitle: string;
    questions: {
      id: number;
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
      topic: string;
    }[];
  };
};

type Catalog = {
  books: CatalogBook[];
  videos: {
    id: string;
    title: string;
    youtubeId: string;
    watchUrl: string;
    language: string;
    subject: string;
    classLabel: string;
    bookId: string;
  }[];
  student: { name: string; classLabel: string; school: string };
  leaderboard: { name: string; points: number; isYou: boolean }[];
  seed: { points: number; progress: Record<string, { chaptersRead: number[] }> };
};

const BADGES = [
  { id: "FIRST_READ", name: "First Chapter", description: "Read your first chapter", icon: "📖" },
  { id: "FIRST_QUIZ", name: "First Quiz", description: "Complete your first quiz", icon: "✏️" },
  { id: "PERFECT_SCORE", name: "Perfect Score", description: "Score 100% on any quiz", icon: "💯" },
  { id: "BOOKWORM", name: "Bookworm", description: "Finish all chapters of a book", icon: "🐛" },
  { id: "STREAK_3", name: "3-Day Streak", description: "Learn 3 days in a row", icon: "🔥" },
  { id: "STREAK_7", name: "7-Day Streak", description: "Learn 7 days in a row", icon: "🌟" },
  { id: "QUIZ_MASTER", name: "Quiz Master", description: "Complete 10 quizzes", icon: "🏆" },
];

function classNum(label: string): number {
  const m = label.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

// Typable characters only (no ambiguous 0/O, 1/l/I) so a generated
// password can be typed in by hand on a phone or keyboard.
const DEMO_PASSWORD_CHARS =
  "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generateDemoPassword(): string {
  const bytes = crypto.randomBytes(16);
  return Array.from(
    bytes,
    (b) => DEMO_PASSWORD_CHARS[b % DEMO_PASSWORD_CHARS.length]
  ).join("");
}

/**
 * Demo password for one role: from the named env var when set, otherwise
 * a fresh strong random password. The returned `generated` flag tells the
 * caller whether the password must be printed (env-supplied ones are the
 * operator's secret and are never printed).
 */
function resolveDemoPassword(
  envVar: string
): { password: string; generated: boolean } {
  const fromEnv = process.env[envVar];
  if (fromEnv) return { password: fromEnv, generated: false };
  return { password: generateDemoPassword(), generated: true };
}

async function ensureCredentialAccount(userId: string, hash: string) {
  // better-auth keeps passwords in Account (providerId "credential"),
  // not in User.password. The seed writes both so email login works
  // straight after a fresh seed. Idempotent: safe to re-run.
  const existing = await prisma.account.findFirst({
    where: { userId, providerId: "credential" },
  });
  if (!existing) {
    await prisma.account.create({
      data: {
        accountId: userId,
        providerId: "credential",
        userId,
        password: hash,
      },
    });
  }
}

async function main() {
  const catalog: Catalog = JSON.parse(
    fs.readFileSync(path.join(SEED_DIR, "catalog.json"), "utf-8")
  );

  // --- Badges ---
  for (const b of BADGES) {
    await prisma.badge.upsert({
      where: { id: b.id },
      update: {},
      create: b,
    });
  }

  // --- Demo accounts ---
  // No password is hardcoded here. Env vars win; anything unset gets a
  // fresh random password printed at the end of the seed output. Note:
  // upserts below only set the password on CREATE — re-seeding an
  // existing database does not change any existing user's password
  // (use prisma/rotate-demo-passwords.ts to rotate live passwords).
  const studentPw = resolveDemoPassword("DEMO_STUDENT_PASSWORD");
  const teacherPw = resolveDemoPassword("DEMO_TEACHER_PASSWORD");
  const adminPw = resolveDemoPassword("DEMO_ADMIN_PASSWORD");
  const studentHash = await bcrypt.hash(studentPw.password, 10);
  const teacherHash = await bcrypt.hash(teacherPw.password, 10);
  const adminHash = await bcrypt.hash(adminPw.password, 10);

  const aditya = await prisma.user.upsert({
    where: { email: "aditya@grantha.local" },
    update: { points: catalog.seed.points },
    create: {
      name: catalog.student.name,
      email: "aditya@grantha.local",
      password: studentHash,
      role: Role.STUDENT,
      classLabel: catalog.student.classLabel,
      school: catalog.student.school,
      points: catalog.seed.points,
    },
  });
  await ensureCredentialAccount(aditya.id, studentHash);

  const teacher = await prisma.user.upsert({
    where: { email: "teacher@grantha.local" },
    update: {},
    create: {
      name: "Demo Teacher",
      email: "teacher@grantha.local",
      password: teacherHash,
      role: Role.TEACHER,
      school: "Govt. High School",
    },
  });
  await ensureCredentialAccount(teacher.id, teacherHash);

  const admin = await prisma.user.upsert({
    where: { email: "admin@grantha.local" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@grantha.local",
      password: adminHash,
      role: Role.ADMIN,
      school: "Govt. High School",
    },
  });
  await ensureCredentialAccount(admin.id, adminHash);

  // Leaderboard students from the demo (names and points as in the demo).
  const emailFor = (name: string) =>
    name.toLowerCase().replace(/[^a-z]+/g, ".").replace(/^\.|\.$/g, "") +
    "@grantha.local";
  for (const entry of catalog.leaderboard) {
    if (entry.isYou) continue; // that's Aditya
    const lb = await prisma.user.upsert({
      where: { email: emailFor(entry.name) },
      update: { points: entry.points },
      create: {
        name: entry.name,
        email: emailFor(entry.name),
        password: studentHash,
        role: Role.STUDENT,
        classLabel: "Class 8",
        school: "Govt. High School",
        points: entry.points,
      },
    });
    await ensureCredentialAccount(lb.id, studentHash);
  }

  // --- Books, chapters, questions ---
  const bookIdBySlug = new Map<string, string>();
  for (const meta of catalog.books) {
    const file: BookFile = JSON.parse(
      fs.readFileSync(path.join(SEED_DIR, `${meta.id}.json`), "utf-8")
    );
    const book = await prisma.book.upsert({
      where: { slug: meta.id },
      update: {},
      create: {
        slug: meta.id,
        title: file.title,
        author: file.author,
        language: file.language,
        subject: file.subject,
        classNum: classNum(file.classLabel),
        classLabel: file.classLabel,
        description: file.description,
        glyph: file.glyph,
        cover: file.cover,
        status: "APPROVED",
      },
    });
    bookIdBySlug.set(meta.id, book.id);

    for (const ch of file.chapters) {
      await prisma.chapter.upsert({
        where: { bookId_index: { bookId: book.id, index: ch.index } },
        update: { title: ch.title, paragraphs: ch.paragraphs },
        create: {
          bookId: book.id,
          index: ch.index,
          title: ch.title,
          paragraphs: ch.paragraphs,
        },
      });
    }

    for (const q of file.quiz.questions) {
      await prisma.question.create({
        data: {
          bookId: book.id,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          topic: q.topic,
          subject: file.subject,
          classNum: classNum(file.classLabel),
          language: file.language,
          status: "APPROVED",
        },
      });
    }
  }

  // --- Videos ---
  for (const v of catalog.videos) {
    await prisma.video.upsert({
      where: { id: v.id },
      update: {},
      create: {
        id: v.id,
        title: v.title,
        youtubeId: v.youtubeId,
        watchUrl: v.watchUrl,
        language: v.language,
        subject: v.subject,
        classNum: classNum(v.classLabel),
        classLabel: v.classLabel,
        bookId: bookIdBySlug.get(v.bookId) ?? null,
        status: "APPROVED",
      },
    });
  }

  // --- Teacher's Picks (curation of real demo books by the demo teacher) ---
  const picks: { slug: string; note: string }[] = [
    {
      slug: "light-class-8",
      note: "Start here — the chapter behind our first quiz.",
    },
    {
      slug: "panchatantra-tales",
      note: "Stories that teach — read one every evening.",
    },
    {
      slug: "indian-economy-intro",
      note: "New for Class 11 — how India earns and spends.",
    },
  ];
  for (const p of picks) {
    const bookId = bookIdBySlug.get(p.slug);
    if (!bookId) continue;
    await prisma.teacherPick.upsert({
      where: { bookId_teacherId: { bookId, teacherId: teacher.id } },
      update: { note: p.note },
      create: { bookId, teacherId: teacher.id, note: p.note },
    });
  }

  // --- Exam Prep practice sets (built from the real question bank) ---
  const lightQs = await prisma.question.findMany({
    where: { book: { slug: "light-class-8" } },
    select: { id: true },
  });
  const mathsQs = await prisma.question.findMany({
    where: { book: { slug: "fractions-decimals" } },
    select: { id: true },
  });
  const sets = [
    {
      title: "Class 8 Science — Practice Set",
      subject: "Science",
      classNum: 8,
      language: "English",
      questionIds: lightQs.map((q) => q.id),
      timeLimitMin: 30,
    },
    {
      title: "Class 7 Maths — Practice Set",
      subject: "Mathematics",
      classNum: 7,
      language: "English",
      questionIds: mathsQs.map((q) => q.id),
      timeLimitMin: 20,
    },
  ];
  for (const s of sets) {
    const existing = await prisma.examSet.findFirst({
      where: { title: s.title },
    });
    if (!existing) {
      await prisma.examSet.create({
        data: { ...s, status: "APPROVED", authorId: teacher.id },
      });
    }
  }

  // --- Aditya's seeded progress from the demo ---
  for (const [slug, prog] of Object.entries(catalog.seed.progress)) {
    const bookId = bookIdBySlug.get(slug);
    if (!bookId) continue;
    await prisma.readingProgress.upsert({
      where: { userId_bookId: { userId: aditya.id, bookId } },
      update: {
        chaptersRead: prog.chaptersRead,
        lastChapter: Math.max(...prog.chaptersRead, 0),
      },
      create: {
        userId: aditya.id,
        bookId,
        chaptersRead: prog.chaptersRead,
        lastChapter: Math.max(...prog.chaptersRead, 0),
      },
    });
  }

  const counts = {
    books: await prisma.book.count(),
    chapters: await prisma.chapter.count(),
    questions: await prisma.question.count(),
    videos: await prisma.video.count(),
    users: await prisma.user.count(),
  };
  console.log("Seed complete:", counts);
  // Generated demo passwords are printed here and nowhere else — save
  // them now. Passwords supplied via env vars are not printed.
  const generated: [string, string, { password: string; generated: boolean }][] = [
    ["Student", "aditya@grantha.local", studentPw],
    ["Teacher", "teacher@grantha.local", teacherPw],
    ["Admin", "admin@grantha.local", adminPw],
  ];
  for (const [label, email, pw] of generated) {
    if (pw.generated) {
      console.log(`Demo password (generated) — ${label} (${email}): ${pw.password}`);
    } else {
      console.log(`Demo password — ${label} (${email}): from env var, not printed`);
    }
  }
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
