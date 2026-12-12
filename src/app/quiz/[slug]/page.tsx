import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QuizRunner from "@/components/QuizRunner";


export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // The sign-in check and the book lookup do not depend on each other,
  // so run them at the same time.
  const [, book] = await Promise.all([
    requireUser(),
    prisma.book.findUnique({
      where: { slug },
      include: {
        questions: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "asc" },
          // Never send answers to the client: pick only the safe fields.
          select: {
            id: true,
            question: true,
            options: true,
            topic: true,
          },
        },
      },
    }),
  ]);
  if (!book || book.status !== "APPROVED") notFound();

  return (
    <div>
      <p>
        <Link href={`/library/${slug}`}>← Back to {book.title}</Link>
      </p>
      <h1>Quiz — {book.title}</h1>
      <p className="muted">
        {book.questions.length} question
        {book.questions.length === 1 ? "" : "s"} · {book.classLabel} ·{" "}
        {book.subject} · 10 points for each correct answer
      </p>
      <QuizRunner
        bookTitle={book.title}
        bookSlug={book.slug}
        questions={book.questions}
      />
    </div>
  );
}
