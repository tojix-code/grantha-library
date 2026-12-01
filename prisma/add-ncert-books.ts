/**
 * One-off script: add the real NCERT textbooks as PDF books.
 *
 * Each chapter is an official NCERT chapter PDF (ncert.nic.in), read in
 * the 3D flip reader. The books are upserted by slug and the chapters by
 * (book, index), so re-running this is safe — it never duplicates rows
 * and never touches questions, users, or the demo content.
 *
 * Run on Vercel with the temp build command (DATABASE_URL="$DIRECT_URL"
 * npx tsx prisma/add-ncert-books.ts), then revert the build command.
 * Run with: DATABASE_URL=... npx tsx prisma/add-ncert-books.ts
 */
import { prisma } from "../src/lib/prisma";

// Where a chapter PDF lives inside this app. One code per chapter, e.g.
// hecu101 = Class 8 Science "Curiosity", chapter 1. The files sit in
// public/ncert-pdfs/ (put there by the "Fetch NCERT PDFs" workflow).
// They are the official NCERT chapter PDFs from
// https://ncert.nic.in/textbook/pdf/<code>.pdf — the site cannot fetch
// that address itself at runtime (Vercel's servers get a 502 from
// NCERT), so the PDFs are hosted with the app instead.
function ncertUrl(code: string): string {
  return `/ncert-pdfs/${code}.pdf`;
}

type NcertChapter = { index: number; title: string; code: string };
type NcertBook = {
  slug: string;
  title: string;
  author: string;
  language: string;
  subject: string;
  classNum: number;
  classLabel: string;
  description: string;
  glyph: string;
  cover: string;
  chapters: NcertChapter[];
};

const BOOKS: NcertBook[] = [
  {
    slug: "curiosity-class-8-science",
    title: "Curiosity",
    author: "NCERT",
    language: "English",
    subject: "Science",
    classNum: 8,
    classLabel: "Class 8",
    description:
      "The official NCERT Class 8 Science textbook. Read the real chapters in 3D — diagrams, activities and all.",
    glyph: "C",
    cover: "leaf",
    chapters: [
      { index: 0, title: "Exploring the Investigative World of Science", code: "hecu101" },
      { index: 1, title: "The Invisible Living World: Beyond Our Naked Eye", code: "hecu102" },
      { index: 2, title: "Health: The Ultimate Treasure", code: "hecu103" },
      { index: 3, title: "Electricity: Magnetic and Heating Effects", code: "hecu104" },
      { index: 4, title: "Exploring Forces", code: "hecu105" },
      { index: 5, title: "Pressure, Winds, Storms, and Cyclones", code: "hecu106" },
      { index: 6, title: "Particulate Nature of Matter", code: "hecu107" },
      { index: 7, title: "Nature of Matter: Elements, Compounds, and Mixtures", code: "hecu108" },
      { index: 8, title: "The Amazing World of Solutes, Solvents, and Solutions", code: "hecu109" },
      { index: 9, title: "Light: Mirrors and Lenses", code: "hecu110" },
      { index: 10, title: "Keeping Time with the Skies", code: "hecu111" },
      { index: 11, title: "How Nature Works in Harmony", code: "hecu112" },
      { index: 12, title: "Our Home: Earth, a Unique Life Sustaining Planet", code: "hecu113" },
    ],
  },
  {
    slug: "ganita-prakash-part-1-class-8",
    title: "Ganita Prakash Part I",
    author: "NCERT",
    language: "English",
    subject: "Mathematics",
    classNum: 8,
    classLabel: "Class 8",
    description:
      "The official NCERT Class 8 Mathematics textbook, Part I. Read the real chapters in 3D.",
    glyph: "G",
    cover: "grid",
    chapters: [
      { index: 0, title: "A Square And A Cube", code: "hegp101" },
      { index: 1, title: "Power Play", code: "hegp102" },
      { index: 2, title: "A Story Of Numbers", code: "hegp103" },
      { index: 3, title: "A Carpenter's Problem", code: "hegp104" },
      { index: 4, title: "Number Play", code: "hegp105" },
      { index: 5, title: "We Distribute, Yet Things Multiply", code: "hegp106" },
      { index: 6, title: "Proportional Reasoning-1", code: "hegp107" },
    ],
  },
  {
    slug: "poorvi-class-8-english",
    title: "Poorvi",
    author: "NCERT",
    language: "English",
    subject: "English",
    classNum: 8,
    classLabel: "Class 8",
    description:
      "The official NCERT Class 8 English textbook. Read the real lessons in 3D.",
    glyph: "P",
    cover: "rose",
    chapters: [
      { index: 0, title: "Unit 1: Wit and Wisdom", code: "hepr101" },
      { index: 1, title: "Unit 2: Values and Dispositions", code: "hepr102" },
      { index: 2, title: "Mystery And Magic", code: "hepr103" },
      { index: 3, title: "Unit 4: Environment", code: "hepr104" },
      { index: 4, title: "Unit 5: Science and Curiosity", code: "hepr105" },
    ],
  },
];

async function main() {
  let books = 0;
  let chapters = 0;
  for (const b of BOOKS) {
    const book = await prisma.book.upsert({
      where: { slug: b.slug },
      update: {
        title: b.title,
        author: b.author,
        language: b.language,
        subject: b.subject,
        classNum: b.classNum,
        classLabel: b.classLabel,
        description: b.description,
        glyph: b.glyph,
        cover: b.cover,
        status: "APPROVED",
      },
      create: {
        slug: b.slug,
        title: b.title,
        author: b.author,
        language: b.language,
        subject: b.subject,
        classNum: b.classNum,
        classLabel: b.classLabel,
        description: b.description,
        glyph: b.glyph,
        cover: b.cover,
        status: "APPROVED",
      },
    });
    books++;
    for (const ch of b.chapters) {
      await prisma.chapter.upsert({
        where: { bookId_index: { bookId: book.id, index: ch.index } },
        update: { title: ch.title, paragraphs: [], pdfUrl: ncertUrl(ch.code) },
        create: {
          bookId: book.id,
          index: ch.index,
          title: ch.title,
          paragraphs: [],
          pdfUrl: ncertUrl(ch.code),
        },
      });
      chapters++;
    }
  }
  console.log(`NCERT books added: ${books} books, ${chapters} PDF chapters`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
