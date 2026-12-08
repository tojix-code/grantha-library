import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const note = await prisma.studyNote.findUnique({
    where: { id },
    include: { author: { select: { name: true } } },
  });

  if (!note || note.status !== "APPROVED") {
    return (
      <div className="card">
        <h1>Study notes</h1>
        <p>This study note is not available.</p>
        <Link href="/notes" className="btn">
          Back to Study notes
        </Link>
      </div>
    );
  }

  return (
    <div>
      <p>
        <Link href="/notes">&larr; All study notes</Link>
      </p>
      <h1>{note.title}</h1>
      <p>
        <span className="chip">{note.language}</span>
        <span className="chip">{note.subject}</span>
        <span className="chip amber">Class {note.classNum}</span>
      </p>
      <p className="small muted">
        by {note.author.name} · {note.createdAt.toLocaleDateString("en-IN")}
      </p>
      <div className="card">
        <p style={{ whiteSpace: "pre-wrap" }}>{note.body}</p>
      </div>
    </div>
  );
}
