import Link from "next/link";
import { prisma } from "@/lib/prisma";
import BookCard from "./BookCard";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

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
    <Card className="mb-4">
      <CardHeader>
        <CardTitle>⭐ Teacher&apos;s Picks</CardTitle>
        <CardDescription>
          Books your teachers chose for the class this week.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-2">
          {picks.map((p) => (
            <BookCard
              key={p.id}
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
              note={p.note ? `${p.note} — ${p.teacher.name}` : undefined}
            />
          ))}
        </div>
        <p>
          <Link href="/library">Browse the full library →</Link>
        </p>
      </CardContent>
    </Card>
  );
}
