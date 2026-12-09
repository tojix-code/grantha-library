"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type QotdState = {
  question: {
    id: string;
    question: string;
    options: string[];
    topic: string;
    subject: string | null;
    bookTitle: string | null;
  } | null;
  answered: { correct: boolean; questionId: string } | null;
};

export default function QotdCard() {
  const [state, setState] = useState<QotdState | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{
    correct: boolean;
    correctIndex: number;
    explanation: string;
    points: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/qotd")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setState(d))
      .catch(() => {});
  }, []);

  if (!state) return null;
  const q = state.question;
  if (!q) return null;

  async function answer(optionIndex: number) {
    if (busy || result || state?.answered) return;
    setPicked(optionIndex);
    setBusy(true);
    const res = await fetch("/api/qotd", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionIndex }),
    });
    const data = await res.json();
    setBusy(false);
    if (res.ok) setResult(data);
  }

  const answered = Boolean(result || state.answered);
  const correctIndex = result?.correctIndex;

  return (
    <Card className="qotd mb-4">
      <CardHeader>
        <CardTitle>☀️ Question of the Day</CardTitle>
        <CardDescription>
          {q.topic}
          {q.subject ? ` · ${q.subject}` : ""}
          {q.bookTitle ? ` · from “${q.bookTitle}”` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>
          <b>{q.question}</b>
        </p>
        {q.options.map((opt, i) => {
          let cls = "quiz-option";
          if (answered) {
            if (i === correctIndex) cls += " correct";
            else if (i === picked) cls += " wrong";
          } else if (i === picked) cls += " selected";
          return (
            <button
              key={i}
              className={cls}
              disabled={answered || busy}
              onClick={() => answer(i)}
            >
              {opt}
            </button>
          );
        })}
        {result && (
          <div className={result.correct ? "success" : "error"}>
            {result.correct
              ? `Correct! +${result.points} points.`
              : "Not quite — the correct answer is highlighted above."}{" "}
            {result.explanation}
          </div>
        )}
        {state.answered && !result && (
          <p className="small muted">
            You already answered today — come back tomorrow for a new question.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
