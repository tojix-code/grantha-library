import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import ExamRunner from "@/components/ExamRunner";


export default async function ExamPrepDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // The sign-in check and the set lookup do not depend on each other,
  // so run them at the same time. The questions still wait for the set,
  // because they come from its question list.
  const [, set] = await Promise.all([
    requireUser(),
    prisma.examSet.findUnique({
      where: { id },
      include: { author: { select: { name: true } } },
    }),
  ]);

  if (!set || set.status !== "APPROVED") {
    return (
      <div className="card">
        <h1>Exam Prep</h1>
        <p>This practice set is not available.</p>
        <Link href="/exam-prep" className="btn">
          Back to Exam Prep
        </Link>
      </div>
    );
  }

  const found = await prisma.question.findMany({
    where: { id: { in: set.questionIds }, status: "APPROVED" },
  });
  const byId = new Map(found.map((q) => [q.id, q]));
  // Keep the set's own question order, and never send answers to the client.
  const questions = set.questionIds
    .map((qid) => byId.get(qid))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .map((q) => ({
      id: q.id,
      question: q.question,
      options: q.options,
      topic: q.topic,
    }));

  if (questions.length === 0) {
    return (
      <div className="card">
        <h1>{set.title}</h1>
        <p>This practice set is not available.</p>
        <Link href="/exam-prep" className="btn">
          Back to Exam Prep
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1>{set.title}</h1>
      <p className="muted">
        <span className="chip">{set.subject}</span>
        <span className="chip amber">Class {set.classNum}</span>
        <span className="chip">{set.language}</span>
      </p>
      <p className="small muted">
        {questions.length} questions · {set.timeLimitMin} minutes
        {set.author ? ` · by ${set.author.name}` : ""}
      </p>
      <ExamRunner
        examSetId={set.id}
        title={set.title}
        timeLimitMin={set.timeLimitMin}
        questions={questions}
      />
    </div>
  );
}
