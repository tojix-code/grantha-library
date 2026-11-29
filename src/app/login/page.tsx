"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Login failed.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  function fillDemo(role: "student" | "teacher" | "admin") {
    const map = {
      student: "aditya@grantha.local",
      teacher: "teacher@grantha.local",
      admin: "admin@grantha.local",
    } as const;
    const pass = {
      student: "student123",
      teacher: "teacher123",
      admin: "admin123",
    } as const;
    setEmail(map[role]);
    setPassword(pass[role]);
  }

  return (
    <div className="card form">
      <h1>Log in</h1>
      <p className="muted">Welcome back to Grantha Library.</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <p style={{ marginTop: 16 }}>
          <button className="btn" disabled={busy} type="submit">
            {busy ? "Logging in…" : "Log in"}
          </button>
        </p>
      </form>
      <p className="small">
        No account yet? <Link href="/register">Create one</Link>
      </p>
      <div className="card" style={{ background: "#faf6ef", marginTop: 16 }}>
        <p className="small" style={{ marginTop: 0 }}>
          <b>Demo accounts</b> — tap to fill in:
        </p>
        <p>
          <button className="btn small ghost" type="button" onClick={() => fillDemo("student")}>
            Student · Aditya
          </button>{" "}
          <button className="btn small ghost" type="button" onClick={() => fillDemo("teacher")}>
            Teacher
          </button>{" "}
          <button className="btn small ghost" type="button" onClick={() => fillDemo("admin")}>
            Admin
          </button>
        </p>
      </div>
    </div>
  );
}
