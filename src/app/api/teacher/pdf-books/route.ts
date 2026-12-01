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

/** A teacher-uploaded PDF becomes one book whose single chapter is the PDF. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only teachers can add PDF books." }, { status: 403 });
  }

  let body: {
    title?: string;
    author?: string;
    language?: string;
    subject?: string;
    classNum?: number;
    description?: string;
    pdfUrl?: string;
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
  const pdfUrl = (body.pdfUrl ?? "").trim();

  if (!title || !author || !language || !subject || !description) {
    return NextResponse.json({ error: "Title, author, language, subject and description are required." }, { status: 400 });
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }

  // Only PDFs stored in this project's own Blob store are accepted.
  let pdf: URL;
  try {
    pdf = new URL(pdfUrl);
  } catch {
    return NextResponse.json({ error: "Invalid PDF address." }, { status: 400 });
  }
  const isBlobPdf =
    pdf.protocol === "https:" &&
    pdf.hostname.endsWith(".public.blob.vercel-storage.com") &&
    pdf.pathname.toLowerCase().endsWith(".pdf");
  if (!isBlobPdf) {
    return NextResponse.json({ error: "The PDF must be an uploaded file." }, { status: 400 });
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
        create: [{ index: 0, title, paragraphs: [], pdfUrl }],
      },
    },
    select: { id: true, slug: true, title: true, status: true },
  });

  return NextResponse.json({ book }, { status: 201 });
}
