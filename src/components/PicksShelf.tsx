import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BookCard from "./BookCard";

export default async function PicksShelf() {
  const picks = await prisma.teacherPick.findMany({
    include: {
      book: {
        include: {
          _count: { select: { chapters: true, questions: true } },
        },
      },
      teacher: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  if (picks.length === 0) return null;
  return (
    <div className="card">
      <h2>⭐ Teacher&apos;s Picks</h2>
      <p className="muted small">
        Books your teachers chose for the class this week.
      </p>
      <div className="grid grid-3">
        {picks.map((p) => (
          <div key={p.id}>
            <BookCard
              slug={p.book.slug}
              title={p.book.title}
              author={p.book.author}
              language={p.book.language}
              subject={p.book.subject}
              classLabel={p.book.classLabel}
              glyph={p.book.glyph}
              cover={p.book.cover}
              chapterCount={p.book._count.chapters}
              questionCount={p.book._count.questions}
            />
            {p.note && <p className="small">“{p.note}” — {p.teacher.name}</p>}
          </div>
        ))}
      </div>
      <p>
        <Link href="/library">Browse the full library →</Link>
      </p>
    </div>
  );
}
