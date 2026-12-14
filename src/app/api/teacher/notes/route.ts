import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only teachers can add study notes." }, { status: 403 });
  }

  let body: {
    title?: string;
    body?: string;
    subject?: string;
    classNum?: number;
    language?: string;
    fileUrl?: string;
    fileName?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const title = (body.title ?? "").trim();
  const noteBody = (body.body ?? "").trim();
  const subject = (body.subject ?? "").trim();
  const language = (body.language ?? "").trim();
  const classNum = Number(body.classNum);

  // Optional attachment: only files from this project's Blob store,
  // only document types. A note needs written text, a file, or both.
  const fileUrl = (() => {
    const raw = (body.fileUrl ?? "").trim();
    if (!raw) return null;
    try {
      const u = new URL(raw);
      if (
        u.protocol === "https:" &&
        u.hostname.endsWith(".public.blob.vercel-storage.com") &&
        /\.(pdf|pptx?|docx?)$/i.test(u.pathname)
      ) {
        return raw;
      }
    } catch {
      // fall through to null
    }
    return null;
  })();
  const fileName = fileUrl
    ? (body.fileName ?? "").trim().slice(0, 160) || "Attached file"
    : null;

  if (!title || !subject || !language) {
    return NextResponse.json({ error: "Title, subject and language are required." }, { status: 400 });
  }
  if (!noteBody && !fileUrl) {
    return NextResponse.json(
      { error: "Write the note, attach a PDF/PPT file, or both." },
      { status: 400 }
    );
  }
  if (!Number.isInteger(classNum) || classNum < 6 || classNum > 12) {
    return NextResponse.json({ error: "Class must be from 6 to 12." }, { status: 400 });
  }

  const note = await prisma.studyNote.create({
    data: {
      title,
      body: noteBody,
      fileUrl,
      fileName,
      subject,
      classNum,
      language,
      status: "PENDING",
      authorId: user.id,
    },
    select: { id: true, title: true, status: true },
  });

  return NextResponse.json({ note }, { status: 201 });
}
