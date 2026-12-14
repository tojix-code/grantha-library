"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Progress from "@/components/ui/progress";
import { toast } from "./Toaster";

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  topic: string;
};

type ReviewItem = {
  question: string;
  options: string[];
  // null until the final (3rd) attempt, when answers are revealed.
  correctIndex: number | null;
  chosenIndex: number;
  explanation: string | null;
  topic: string;
};

type QuizResult = {
  score: number;
  total: number;
  seconds: number;
  pointsEarned: number;
  answersRevealed: boolean;
  attemptsUsed: number;
  attemptsLeft: number;
  attemptLimit: number;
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
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (result) return;
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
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
      const seconds = Math.floor((Date.now() - startedAt.current) / 1000);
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
      toast("Quiz submitted");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (result) {
    const pct =
      result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    return (
      <div>
        <div className="card">
          <h2>Your result — {bookTitle}</h2>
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
          <p className="small muted">
            Attempt {result.attemptsUsed} of {result.attemptLimit}
            {result.attemptsLeft > 0
              ? ` · ${result.attemptsLeft} attempt${result.attemptsLeft === 1 ? "" : "s"} left`
              : " · no attempts left"}
          </p>
          <p>
            {result.attemptsLeft > 0 ? (
              <button className="btn amber" type="button" onClick={retake}>
                Retake quiz
              </button>
            ) : (
              <span className="small muted">
                You have used all {result.attemptLimit} attempts for this quiz.
              </span>
            )}{" "}
            <Link href="/results" className="btn ghost">
              See my results
            </Link>{" "}
            <Link href={`/library/${bookSlug}`} className="btn ghost">
              Back to the book
            </Link>
          </p>
        </div>

        {!result.answersRevealed ? (
          <div className="card">
            <h2>Review your answers</h2>
            <p>
              Correct answers and explanations will be revealed after your
              final attempt. You have {result.attemptsLeft} attempt
              {result.attemptsLeft === 1 ? "" : "s"} left.
            </p>
            {result.review.map((item, i) => (
              <div key={i}>
                <p>
                  <b>
                    Q{i + 1}. {item.question}
                  </b>
                </p>
                <p className="small muted">{item.topic}</p>
                {item.options.map((opt, oi) => (
                  <div
                    key={oi}
                    className={`quiz-option${oi === item.chosenIndex ? " selected" : ""}`}
                  >
                    {opt}
                    {oi === item.chosenIndex ? " — your answer" : ""}
                  </div>
                ))}
                {item.chosenIndex === -1 && (
                  <p className="small muted">
                    You did not answer this question.
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <>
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
                        ? " — your answer"
                        : ""}
                    </div>
                  );
                })}
                {item.chosenIndex === -1 && (
                  <p className="small muted">
                    You did not answer this question.
                  </p>
                )}
                {item.explanation && <p className="small">{item.explanation}</p>}
              </div>
            ))}
          </>
        )}
      </div>
    );
  }

  const q = questions[index];
  const answeredCount = answers.filter((a) => a !== -1).length;

  return (
    <div>
      <div className="card">
        <p className="muted small">
          Question {index + 1} of {questions.length} · {answeredCount} answered
          · Time {formatTime(elapsed)}
        </p>
        <Progress
          value={((index + 1) / questions.length) * 100}
          label={`Question ${index + 1} of ${questions.length}`}
          style={{ marginBottom: 12 }}
        />
        <h2>{q.question}</h2>
        <p className="small muted">{q.topic}</p>
        {q.options.map((opt, oi) => (
          <button
            key={oi}
            type="button"
            aria-pressed={answers[index] === oi}
            className={`quiz-option${answers[index] === oi ? " selected" : ""}`}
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
        ))}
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
              onClick={() => setIndex((i) => Math.min(questions.length - 1, i + 1))}
            >
              Next →
            </button>
          ) : (
            <button
              className="btn amber"
              type="button"
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              {busy ? "Submitting…" : "Submit quiz"}
            </button>
          )}
        </p>
        {index === questions.length - 1 && answeredCount < questions.length && (
          <p className="small muted">
            You have {questions.length - answeredCount} unanswered question
            {questions.length - answeredCount === 1 ? "" : "s"} — you can still
            submit, or go back to answer them.
          </p>
        )}
      </div>
      {confirming && (
        <div
          className="dialog-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) setConfirming(false);
          }}
        >
          <div className="dialog-box" role="dialog" aria-modal="true" aria-labelledby="submit-quiz-title">
            <h2 id="submit-quiz-title">Submit this quiz?</h2>
            <p className="muted">
              You answered {answeredCount} of {questions.length} questions
              {answeredCount < questions.length
                ? `, so ${questions.length - answeredCount} will count as wrong`
                : ""}
              . Once submitted, this attempt is used and answers cannot be
              changed.
            </p>
            <div className="dialog-actions">
              <button
                className="btn ghost"
                type="button"
                disabled={busy}
                onClick={() => setConfirming(false)}
              >
                Keep answering
              </button>
              <button
                className="btn amber"
                type="button"
                disabled={busy}
                autoFocus
                onClick={submit}
              >
                {busy ? "Submitting…" : "Yes, submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
