import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import QuizRunner from "@/components/QuizRunner";
import { getDisplayBookTitle } from "@/components/BookCard";


export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await requireUser();
  const { slug } = await params;

  const book = await prisma.book.findUnique({
    where: { slug },
    include: {
      questions: {
        where: { status: "APPROVED" },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          question: true,
          options: true,
          correctIndex: true,
          explanation: true,
          topic: true,
        },
      },
    },
  });
  if (!book || book.status !== "APPROVED") notFound();
  const displayTitle = getDisplayBookTitle(
    book.title,
    book.subject,
    book.classLabel
  );

  return (
    <div>
      <p>
        <Link href={`/library/${slug}`}>← Back to {displayTitle}</Link>
      </p>
      <h1>Quiz: {displayTitle}</h1>
      <p className="muted">
        {book.questions.length} question
        {book.questions.length === 1 ? "" : "s"} · {book.classLabel} ·{" "}
        {book.subject} · 10 points for each correct answer
      </p>
      <QuizRunner
        bookTitle={displayTitle}
        bookSlug={book.slug}
        questions={book.questions}
      />
    </div>
  );
}
