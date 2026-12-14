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
    // Optional cover image the teacher uploaded (Blob URL). Stored
    // in the book's cover field; without it the book gets the plain
    // colour tile cover.
    coverUrl?: string;
    // NCERT import: chapters as PDF links instead of typed text.
    // Each entry is one chapter. A chapter is either an NCERT link
    // (the reader shows it in the viewer) or a PDF the teacher
    // downloaded from NCERT and uploaded here (the reader opens it
    // in 3D, from this project's own Blob store).
    pdfChapters?: { title?: string; pdfUrl?: string }[];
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
  // NCERT import: chapters as {title, pdfUrl} pairs. A chapter URL
  // is either an NCERT (ncert.nic.in) PDF link, a KTBS
  // (textbooks.karnataka.gov.in) PDF link, or a PDF in this
  // project's own Blob store, uploaded by the teacher. Only those
  // three are accepted, so a teacher cannot smuggle an arbitrary URL
  // into the reader through this field.
  const pdfChapters = Array.isArray(body.pdfChapters)
    ? body.pdfChapters
        .map((c) => ({
          title: (c?.title ?? "").trim(),
          pdfUrl: (c?.pdfUrl ?? "").trim(),
        }))
        .filter((c) => {
          if (!c.title) return false;
          if (
            /^https:\/\/ncert\.nic\.in\/textbook\/pdf\/[^/]+\.pdf$/i.test(
              c.pdfUrl
            )
          )
            return true;
          try {
            const u = new URL(c.pdfUrl);
            if (
              u.protocol === "https:" &&
              u.hostname.toLowerCase() ===
                "textbooks.karnataka.gov.in" &&
              u.pathname.toLowerCase().startsWith("/uploads/") &&
              u.pathname.toLowerCase().endsWith(".pdf")
            )
              return true;
            return (
              u.protocol === "https:" &&
              u.hostname.endsWith(".public.blob.vercel-storage.com") &&
              u.pathname.toLowerCase().endsWith(".pdf")
            );
          } catch {
            return false;
          }
        })
    : [];

  // Optional cover image: only an image in this project's own Blob
  // store is accepted, so the cover field can never point at an
  // arbitrary external image. Anything else falls back to the
  // plain colour tile.
  const cover = (() => {
    const raw = (body.coverUrl ?? "").trim();
    if (!raw) return "plain";
    try {
      const u = new URL(raw);
      if (
        u.protocol === "https:" &&
        u.hostname.endsWith(".public.blob.vercel-storage.com") &&
        /\.(jpe?g|png|webp)$/i.test(u.pathname)
      ) {
        return raw;
      }
    } catch {
      // fall through to the plain tile
    }
    return "plain";
  })();

  if (!title || !author || !language || !subject || !description) {
    return NextResponse.json({ error: "Title, author, language, subject and description are required." }, { status: 400 });
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }
  if (pdfChapters.length === 0 && chapters.length === 0) {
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
      cover,
      status: "PENDING",
      createdById: user.id,
      chapters: {
        create:
          pdfChapters.length > 0
            ? pdfChapters.map((c, i) => ({
                index: i,
                title: c.title,
                paragraphs: [],
                pdfUrl: c.pdfUrl,
              }))
            : chapters.map((c, i) => ({ index: i, title: c.title, paragraphs: c.paragraphs })),
      },
    },
    select: { id: true, slug: true, title: true, status: true },
  });

  return NextResponse.json({ book }, { status: 201 });
}
