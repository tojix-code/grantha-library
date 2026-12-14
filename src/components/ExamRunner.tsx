"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Progress from "@/components/ui/progress";
import Link from "next/link";

export type ExamQuestion = {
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

type Result = {
  attemptId: string;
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

function formatTime(totalSeconds: number) {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export default function ExamRunner({
  examSetId,
  title,
  timeLimitMin,
  questions,
}: {
  examSetId: string;
  title: string;
  timeLimitMin: number;
  questions: ExamQuestion[];
}) {
  const totalSeconds = Math.max(1, timeLimitMin) * 60;
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => questions.map(() => null)
  );
  const [remaining, setRemaining] = useState(totalSeconds);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const submittedRef = useRef(false);
  const remainingRef = useRef(totalSeconds);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submit = useCallback(
    async (finalAnswers: (number | null)[], secondsUsed: number) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setError("");
      try {
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            examSetId,
            answers: finalAnswers.map((a) => (a === null ? -1 : a)),
            seconds: secondsUsed,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          submittedRef.current = false;
          setError(data?.error ?? "Could not submit the test. Try again.");
          return;
        }
        setResult(data as Result);
      } catch {
        submittedRef.current = false;
        setError("Could not submit the test. Check your connection and try again.");
      } finally {
        setSubmitting(false);
      }
    },
    [examSetId]
  );

  // Countdown timer; auto-submits at 0.
  useEffect(() => {
    if (result) return;
    const timer = setInterval(() => {
      remainingRef.current = Math.max(0, remainingRef.current - 1);
      setRemaining(remainingRef.current);
      if (remainingRef.current <= 0) {
        clearInterval(timer);
        void submit(answersRef.current, totalSeconds);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [result, submit, totalSeconds]);

  function pick(optionIndex: number) {
    if (result || submitting) return;
    setAnswers((prev) =>
      prev.map((a, i) => (i === current ? optionIndex : a))
    );
  }

  function handleSubmitClick() {
    const unanswered = answers.filter((a) => a === null).length;
    if (unanswered > 0) {
      setConfirming(true);
    } else {
      void submit(answers, totalSeconds - remainingRef.current);
    }
  }

  if (result) {
    const pct =
      result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    return (
      <div>
        <div className="card">
          <h2>Your result — {title}</h2>
          <div className="stat-grid">
            <div className="stat">
              <b>{pct}%</b>
              <span>Score</span>
            </div>
            <div className="stat">
              <b>
                {result.score}/{result.total}
              </b>
              <span>Correct answers</span>
            </div>
            <div className="stat">
              <b>{formatTime(result.seconds)}</b>
              <span>Time used</span>
            </div>
            <div className="stat">
              <b>+{result.pointsEarned}</b>
              <span>Points earned</span>
            </div>
          </div>
          <Progress value={pct} label={`Score ${pct}%`} style={{ margin: "12px 0" }} />
          <p className="small muted">
            Attempt {result.attemptsUsed} of {result.attemptLimit}
            {result.attemptsLeft > 0
              ? ` · ${result.attemptsLeft} attempt${result.attemptsLeft === 1 ? "" : "s"} left`
              : " · no attempts left"}
          </p>
        </div>

        {Object.keys(result.topics).length > 0 && (
          <div className="card">
            <h3>Topic-wise score</h3>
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
          </div>
        )}

        {!result.answersRevealed ? (
          <div className="card">
            <h2>Review</h2>
            <p>
              Correct answers and explanations will be revealed after your
              final attempt. You have {result.attemptsLeft} attempt
              {result.attemptsLeft === 1 ? "" : "s"} left.
            </p>
            {result.review.map((item, i) => (
              <div key={i}>
                <p className="small muted">
                  Question {i + 1} · {item.topic}
                </p>
                <p>
                  <b>{item.question}</b>
                </p>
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
            <h2>Review</h2>
            {result.review.map((item, i) => (
              <div key={i} className="card">
                <p className="small muted">
                  Question {i + 1} · {item.topic}
                </p>
                <p>
                  <b>{item.question}</b>
                </p>
                {item.options.map((opt, oi) => {
                  let cls = "quiz-option";
                  if (oi === item.correctIndex) cls += " correct";
                  else if (oi === item.chosenIndex) cls += " wrong";
                  return (
                    <div key={oi} className={cls}>
                      {opt}
                      {oi === item.chosenIndex && oi !== item.correctIndex
                        ? " — your answer"
                        : ""}
                      {oi === item.correctIndex ? " — correct answer" : ""}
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

        <Link href="/exam-prep" className="btn">
          Back to Exam Prep
        </Link>
      </div>
    );
  }

  const q = questions[current];
  const answeredCount = answers.filter((a) => a !== null).length;
  const lowTime = remaining <= 60;

  return (
    <div>
      <div className="card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <p style={{ margin: 0 }}>
            <b>Time left: {formatTime(remaining)}</b>
            {lowTime && (
              <span className="chip amber" style={{ marginLeft: 8 }}>
                Hurry up!
              </span>
            )}
          </p>
          <p className="small muted" style={{ margin: 0 }}>
            Answered {answeredCount} of {questions.length}
          </p>
        </div>
        <Progress
          value={(answeredCount / questions.length) * 100}
          label={`${answeredCount} of ${questions.length} answered`}
          style={{ marginTop: 10 }}
        />
      </div>

      <div className="card">
        <p className="small muted">
          Question {current + 1} of {questions.length} · {q.topic}
        </p>
        <p>
          <b>{q.question}</b>
        </p>
        {q.options.map((opt, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={answers[current] === i}
            className={
              "quiz-option" + (answers[current] === i ? " selected" : "")
            }
            onClick={() => pick(i)}
          >
            {opt}
          </button>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button
            className="btn ghost small"
            disabled={current === 0}
            onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          >
            Previous
          </button>
          {current < questions.length - 1 ? (
            <button
              className="btn small"
              onClick={() =>
                setCurrent((c) => Math.min(questions.length - 1, c + 1))
              }
            >
              Next
            </button>
          ) : (
            <button
              className="btn amber small"
              disabled={submitting}
              onClick={handleSubmitClick}
            >
              {submitting ? "Submitting…" : "Submit test"}
            </button>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Questions</h3>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {questions.map((item, i) => (
            <button
              key={item.id}
              onClick={() => setCurrent(i)}
              className="btn small"
              style={{
                background:
                  i === current
                    ? "#1e3a2e"
                    : answers[i] !== null
                      ? "#b78400"
                      : "#e5e7eb",
                color:
                  i === current
                    ? "#fff"
                    : answers[i] !== null
                      ? "#1f2937"
                      : "#111827",
                minWidth: 40,
                padding: "6px 10px",
              }}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 10 }}>
          Amber numbers are answered. Tap any number to jump to that question.
        </p>
      </div>

      {confirming && (
        <div className="card">
          <h3>Submit your test?</h3>
          <p>
            You have not answered{" "}
            {answers.filter((a) => a === null).length} question
            {answers.filter((a) => a === null).length === 1 ? "" : "s"}. You
            cannot change answers after submitting.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn amber"
              disabled={submitting}
              onClick={() => {
                setConfirming(false);
                void submit(answers, totalSeconds - remainingRef.current);
              }}
            >
              {submitting ? "Submitting…" : "Yes, submit"}
            </button>
            <button
              className="btn ghost"
              onClick={() => setConfirming(false)}
            >
              Keep answering
            </button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </div>
  );
}
