import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "book";
}

/** Parse the chapters textarea: first line = title, rest = paragraphs, "---" line splits chapters. */
function parseChapters(raw: string): { title: string; paragraphs: string[] }[] {
  const blocks = raw.split(/^\s*---\s*$/m).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block) => {
    const lines = block.split("\n").map((l) => l.trim());
    const title = lines[0] ?? "Chapter";
    const paragraphs = lines.slice(1).filter(Boolean);
    return { title, paragraphs };
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only teachers can add books." }, { status: 403 });
  }

  let body: {
    title?: string;
    author?: string;
    language?: string;
    subject?: string;
    classNum?: number;
    description?: string;
    chapters?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const title = (body.title ?? "").trim();
  const author = (body.author ?? "").trim();
  const language = (body.language ?? "").trim();
  const subject = (body.subject ?? "").trim();
  const classNum = Number(body.classNum);
  const description = (body.description ?? "").trim();
  const chapters = parseChapters(body.chapters ?? "");

  if (!title || !author || !language || !subject || !description) {
    return NextResponse.json({ error: "Title, author, language, subject and description are required." }, { status: 400 });
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }
  if (chapters.length === 0) {
    return NextResponse.json({ error: "Add at least one chapter." }, { status: 400 });
  }

  let slug = slugify(title);
  const base = slug;
  let n = 2;
  while (await prisma.book.findUnique({ where: { slug } })) {
    slug = `${base}-${n}`;
    n += 1;
  }

  const book = await prisma.book.create({
    data: {
      slug,
      title,
      author,
      language,
      subject,
      classNum,
      classLabel: `Class ${classNum}`,
      description,
      cover: "plain",
      status: "PENDING",
      createdById: user.id,
      chapters: {
        create: chapters.map((c, i) => ({ index: i, title: c.title, paragraphs: c.paragraphs })),
      },
    },
    select: { id: true, slug: true, title: true, status: true },
  });

  return NextResponse.json({ book }, { status: 201 });
}
