"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
};

type ReviewItem = {
  question: string;
  options: string[];
  correctIndex: number;
  chosenIndex: number;
  explanation: string;
  topic: string;
};

type QuizResult = {
  score: number;
  total: number;
  seconds: number;
  pointsEarned: number;
  review: ReviewItem[];
  topics: Record<string, { correct: number; total: number }>;
};

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function QuizRunner({
  bookTitle,
  bookSlug,
  questions,
}: {
  bookTitle: string;
  bookSlug: string;
  questions: QuizQuestion[];
}) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() =>
    questions.map(() => -1)
  );
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<QuizResult | null>(null);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    if (result) return;
    const startTime = startedAt.current ?? Date.now();
    startedAt.current = startTime;
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [result]);

  if (questions.length === 0) {
    return (
      <div className="card">
        <p>No quiz questions for this book yet.</p>
        <p>
          <Link href={`/library/${bookSlug}`} className="btn ghost">
            Back to the book
          </Link>
        </p>
      </div>
    );
  }

  function retake() {
    setIndex(0);
    setAnswers(questions.map(() => -1));
    setElapsed(0);
    setResult(null);
    setError("");
    startedAt.current = Date.now();
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const startTime = startedAt.current ?? Date.now();
      const seconds = Math.floor((Date.now() - startTime) / 1000);
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookSlug, answers, seconds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit your quiz. Please try again.");
        return;
      }
      setResult(data as QuizResult);
    } catch {
      setError("Could not submit your quiz. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const pct =
      result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    return (
      <div>
        <div className="card">
          <h2>Your result: {bookTitle}</h2>
          <div className="stat-grid">
            <div className="stat">
              <b>{pct}%</b>
              <span>score</span>
            </div>
            <div className="stat">
              <b>
                {result.score}/{result.total}
              </b>
              <span>correct answers</span>
            </div>
            <div className="stat">
              <b>{formatTime(result.seconds)}</b>
              <span>time taken</span>
            </div>
            <div className="stat">
              <b>+{result.pointsEarned}</b>
              <span>points earned</span>
            </div>
          </div>
          <h3>Score by topic</h3>
          <table className="table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Correct</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(result.topics).map(([topic, t]) => (
                <tr key={topic}>
                  <td>{topic}</td>
                  <td>{t.correct}</td>
                  <td>{t.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <button className="btn amber" type="button" onClick={retake}>
              Retake quiz
            </button>{" "}
            <Link href="/results" className="btn ghost">
              See my results
            </Link>{" "}
            <Link href={`/library/${bookSlug}`} className="btn ghost">
              Back to the book
            </Link>
          </p>
        </div>

        <h2>Review your answers</h2>
        {result.review.map((item, i) => (
          <div className="card" key={i}>
            <p>
              <b>
                Q{i + 1}. {item.question}
              </b>
            </p>
            <p className="small muted">{item.topic}</p>
            {item.options.map((opt, oi) => {
              let cls = "quiz-option";
              if (oi === item.correctIndex) cls += " correct";
              else if (oi === item.chosenIndex) cls += " wrong";
              return (
                <div key={oi} className={cls}>
                  {opt}
                  {oi === item.correctIndex ? " ✓" : ""}
                  {oi === item.chosenIndex && oi !== item.correctIndex
                    ? " (your answer)"
                    : ""}
                </div>
              );
            })}
            {item.chosenIndex === -1 && (
              <p className="small muted">You did not answer this question.</p>
            )}
            <p className="small">{item.explanation}</p>
          </div>
        ))}
      </div>
    );
  }

  const q = questions[index];
  const answeredCount = answers.filter((a) => a !== -1).length;
  const selectedAnswer = answers[index];
  const hasAnswered = selectedAnswer !== -1;
  const correct = selectedAnswer === q.correctIndex;

  return (
    <div>
      <div className="card">
        <p className="muted small">
          Question {index + 1} of {questions.length} · {answeredCount} answered
          · Time {formatTime(elapsed)}
        </p>
        <div className="progress-bar" style={{ marginBottom: 12 }}>
          <div
            style={{ width: `${((index + 1) / questions.length) * 100}%` }}
          />
        </div>
        <h2>{q.question}</h2>
        <p className="small muted">{q.topic}</p>
        {q.options.map((opt, oi) => {
          const isCorrectOption = hasAnswered && oi === q.correctIndex;
          const isSelectedWrong =
            hasAnswered && oi === selectedAnswer && !correct;
          return (
            <button
              key={oi}
              type="button"
              disabled={hasAnswered}
              className={`quiz-option${selectedAnswer === oi ? " selected" : ""}${isCorrectOption ? " correct" : ""}${isSelectedWrong ? " wrong" : ""}`}
              onClick={() =>
                setAnswers((prev) => {
                  const next = [...prev];
                  next[index] = oi;
                  return next;
                })
              }
            >
              {opt}
            </button>
          );
        })}
        {hasAnswered && (
          <div
            className={`quiz-feedback ${correct ? "quiz-feedback-correct" : "quiz-feedback-wrong"}`}
            aria-live="polite"
          >
            <strong>{correct ? "Correct!" : "Not quite."}</strong>
            <p>{q.explanation}</p>
          </div>
        )}
        {error && <div className="error">{error}</div>}
        <p style={{ marginTop: 16 }}>
          <button
            className="btn ghost"
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            ← Previous
          </button>{" "}
          {index < questions.length - 1 ? (
            <button
              className="btn"
              type="button"
              disabled={!hasAnswered}
              onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              Next question
            </button>
          ) : (
            <button
              className="btn amber"
              type="button"
              disabled={busy || !hasAnswered}
              onClick={submit}
            >
              {busy ? "Submitting…" : "Submit quiz"}
            </button>
          )}
        </p>
        {index === questions.length - 1 && answeredCount < questions.length && (
          <p className="small muted">
            You have {questions.length - answeredCount} unanswered question
            {questions.length - answeredCount === 1 ? "" : "s"}. You can still
            submit, or go back to answer them.
          </p>
        )}
      </div>
    </div>
  );
}
