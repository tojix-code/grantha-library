"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type BankQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  subject: string | null;
  classNum: number | null;
  language: string | null;
  status: string;
  authorId: string | null;
  book: { title: string; slug: string } | null;
  author: { name: string } | null;
};

const LANGUAGES = ["Kannada", "Hindi", "English"];
const EMPTY = {
  question: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  explanation: "",
  topic: "",
  subject: "",
  classNum: 6,
  language: "English",
  bookSlug: "",
};

export default function QuestionBank({
  questions,
  userId,
}: {
  questions: BankQuestion[];
  userId: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [setTitle, setSetTitle] = useState("");
  const [setSubject, setSetSubject] = useState("");
  const [setClass, setSetClass] = useState(6);
  const [setLanguage, setSetLanguage] = useState("English");
  const [setTime, setSetTime] = useState(30);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function startEdit(q: BankQuestion) {
    setEditingId(q.id);
    setForm({
      question: q.question,
      options: [...q.options, "", "", "", ""].slice(0, 4),
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      topic: q.topic,
      subject: q.subject ?? "",
      classNum: q.classNum ?? 6,
      language: q.language ?? "English",
      bookSlug: q.book?.slug ?? "",
    });
    setError("");
    setMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY);
  }

  async function submitQuestion(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const payload = {
      ...form,
      bookSlug: form.bookSlug || undefined,
      subject: form.subject || undefined,
      classNum: form.classNum,
    };
    const res = await fetch("/api/teacher/questions", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { ...payload, id: editingId } : payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not save the question.");
      return;
    }
    setMessage(editingId ? "Question updated. It is PENDING approval again." : "Question saved. It is PENDING approval.");
    cancelEdit();
    router.refresh();
  }

  async function deleteQuestion(id: string) {
    if (!confirm("Delete this question?")) return;
    const res = await fetch("/api/teacher/questions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Could not delete the question.");
      return;
    }
    setSelected((s) => s.filter((x) => x !== id));
    router.refresh();
  }

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function buildSet(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    const res = await fetch("/api/teacher/exam-sets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: setTitle,
        subject: setSubject,
        classNum: setClass,
        language: setLanguage,
        timeLimitMin: setTime,
        questionIds: selected,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not build the exam set.");
      return;
    }
    setMessage(`Exam set "${setTitle}" created. It is PENDING approval.`);
    setSetTitle("");
    setSetSubject("");
    setSelected([]);
    router.refresh();
  }

  // Group the visible questions by class (ascending, no class last),
  // then by subject within each class (alphabetical, no subject last),
  // so the bank reads as categories instead of one long flat list.
  const groups = (() => {
    const byClass = new Map<number | null, Map<string, BankQuestion[]>>();
    for (const q of questions) {
      const subjectKey = q.subject?.trim() || "No subject";
      if (!byClass.has(q.classNum)) byClass.set(q.classNum, new Map());
      const bySubject = byClass.get(q.classNum)!;
      if (!bySubject.has(subjectKey)) bySubject.set(subjectKey, []);
      bySubject.get(subjectKey)!.push(q);
    }
    const classKeys = [...byClass.keys()].sort((a, b) =>
      a === null ? 1 : b === null ? -1 : a - b
    );
    return classKeys.map((classNum) => {
      const bySubject = byClass.get(classNum)!;
      const subjectKeys = [...bySubject.keys()].sort((a, b) =>
        a === "No subject" ? 1 : b === "No subject" ? -1 : a.localeCompare(b)
      );
      return {
        classNum,
        count: [...bySubject.values()].reduce((n, qs) => n + qs.length, 0),
        subjects: subjectKeys.map((subject) => ({
          subject,
          questions: bySubject.get(subject)!,
        })),
      };
    });
  })();

  function questionTable(rows: BankQuestion[]) {
    return (
      <table className="table">
        <thead>
          <tr>
            <th></th>
            <th>Question</th>
            <th>Topic</th>
            <th>Book</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={q.id}>
              <td>
                <input type="checkbox" checked={selected.includes(q.id)} onChange={() => toggle(q.id)} aria-label={`Select question ${q.question}`} />
              </td>
              <td>
                {q.question}
                <div className="small muted">
                  {q.options.map((o, i) => (
                    <span key={i}>
                      {i + 1}. {o}
                      {i === q.correctIndex ? " ✓" : ""}{" "}
                    </span>
                  ))}
                </div>
                <div className="small muted">by {q.author?.name ?? "Unknown"}</div>
              </td>
              <td>{q.topic}</td>
              <td>{q.book?.title ?? "—"}</td>
              <td>
                <span className="chip">{q.status}</span>
              </td>
              <td>
                {q.authorId === userId && (
                  <>
                    <button className="btn small ghost" type="button" onClick={() => startEdit(q)}>Edit</button>{" "}
                    <button className="btn small danger" type="button" onClick={() => deleteQuestion(q.id)}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <div>
      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}

      <div className="card">
        <h2>{editingId ? "Edit question" : "Add a question"}</h2>
        <form onSubmit={submitQuestion}>
          <label htmlFor="q-text">Question</label>
          <textarea id="q-text" className="input" rows={3} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required />
          {[0, 1, 2, 3].map((i) => (
            <div key={i}>
              <label htmlFor={`opt-${i}`}>
                Option {i + 1}{" "}
                <input
                  type="radio"
                  name="correct"
                  checked={form.correctIndex === i}
                  onChange={() => setForm({ ...form, correctIndex: i })}
                />{" "}
                <span className="small muted">correct</span>
              </label>
              <input
                id={`opt-${i}`}
                className="input"
                value={form.options[i]}
                onChange={(e) => {
                  const options = [...form.options];
                  options[i] = e.target.value;
                  setForm({ ...form, options });
                }}
                required
              />
            </div>
          ))}
          <label htmlFor="q-expl">Explanation</label>
          <textarea id="q-expl" className="input" rows={2} value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} required />
          <label htmlFor="q-topic">Topic</label>
          <input id="q-topic" className="input" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} required placeholder="e.g. Light and Shadows" />
          <label htmlFor="q-subject">Subject</label>
          <input id="q-subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Science" />
          <label htmlFor="q-class">Class</label>
          <select id="q-class" className="input" value={form.classNum} onChange={(e) => setForm({ ...form, classNum: Number(e.target.value) })}>
            {[6, 7, 8, 9, 10, 11, 12].map((n) => (
              <option key={n} value={n}>Class {n}</option>
            ))}
          </select>
          <label htmlFor="q-lang">Language</label>
          <select id="q-lang" className="input" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <label htmlFor="q-book">Book slug (optional)</label>
          <input id="q-book" className="input" value={form.bookSlug} onChange={(e) => setForm({ ...form, bookSlug: e.target.value })} placeholder="e.g. light-class-8-science" />
          <p style={{ marginTop: 16 }}>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Add question"}
            </button>{" "}
            {editingId && (
              <button className="btn ghost" type="button" onClick={cancelEdit}>Cancel edit</button>
            )}
          </p>
          <p className="small muted">New and edited questions are PENDING until an admin approves them.</p>
        </form>
      </div>

      <div className="card">
        <h2>Questions ({questions.length})</h2>
        {questions.length === 0 ? (
          <p className="muted">No questions match. Add one above, or clear the filters.</p>
        ) : (
          <>
            <p className="small muted">
              Grouped by class and subject. Click a class, then a subject, to open it.
              Tick questions to build an exam set from them.
            </p>
            {groups.map((group, gi) => (
              <details key={group.classNum ?? "no-class"} open={gi === 0} className="qgroup">
                <summary className="qgroup-summary">
                  {group.classNum ? `Class ${group.classNum}` : "No class"}{" "}
                  <span className="small muted">
                    ({group.count} question{group.count === 1 ? "" : "s"})
                  </span>
                </summary>
                {group.subjects.map((sg) => (
                  <details key={sg.subject} className="qgroup qgroup-sub">
                    <summary className="qgroup-summary qgroup-sub-summary">
                      {sg.subject}{" "}
                      <span className="small muted">
                        ({sg.questions.length} question{sg.questions.length === 1 ? "" : "s"})
                      </span>
                    </summary>
                    {questionTable(sg.questions)}
                  </details>
                ))}
              </details>
            ))}
          </>
        )}
      </div>

      <div className="card">
        <h2>Build an exam set</h2>
        <p className="muted">
          {selected.length} question{selected.length === 1 ? "" : "s"} picked.
        </p>
        <form onSubmit={buildSet}>
          <label htmlFor="set-title">Exam set title</label>
          <input id="set-title" className="input" value={setTitle} onChange={(e) => setSetTitle(e.target.value)} required />
          <label htmlFor="set-subject">Subject</label>
          <input id="set-subject" className="input" value={setSubject} onChange={(e) => setSetSubject(e.target.value)} required />
          <label htmlFor="set-class">Class</label>
          <select id="set-class" className="input" value={setClass} onChange={(e) => setSetClass(Number(e.target.value))}>
            {[6, 7, 8, 9, 10, 11, 12].map((n) => (
              <option key={n} value={n}>Class {n}</option>
            ))}
          </select>
          <label htmlFor="set-lang">Language</label>
          <select id="set-lang" className="input" value={setLanguage} onChange={(e) => setSetLanguage(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <label htmlFor="set-time">Time limit (minutes)</label>
          <input id="set-time" className="input" type="number" min={5} max={180} value={setTime} onChange={(e) => setSetTime(Number(e.target.value))} />
          <p style={{ marginTop: 16 }}>
            <button className="btn amber" type="submit" disabled={busy || selected.length === 0}>
              {busy ? "Building…" : "Build exam set"}
            </button>
          </p>
          <p className="small muted">The exam set will be PENDING until an admin approves it.</p>
        </form>
      </div>
    </div>
  );
}
