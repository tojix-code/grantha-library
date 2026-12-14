"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const CLASSES = ["Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"];

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [classLabel, setClassLabel] = useState("Class 8");
  const [school, setSchool] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await authClient.signUp.email({
      name,
      email,
      password,
      role,
      classLabel: role === "STUDENT" ? classLabel : "",
      school,
    });
    setBusy(false);
    if (error) {
      setError(error.message ?? "Could not create the account.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="card form">
      <h1>Create an account</h1>
      <p className="muted">Students and teachers can register. Admin accounts are created by the school admin.</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit}>
        <label htmlFor="name">Full name</label>
        <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        <label htmlFor="email">Email</label>
        <input id="email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label htmlFor="password">
          Password (6+ characters){" "}
          <button
            type="button"
            className="small muted"
            style={{
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              textDecoration: "underline",
              fontWeight: 400,
            }}
            onClick={() => setShowPassword((s) => !s)}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </label>
        <input
          id="password"
          className="input"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />
        <label htmlFor="role">I am a…</label>
        <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value as "STUDENT" | "TEACHER")}>
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
        </select>
        {role === "STUDENT" && (
          <>
            <label htmlFor="classLabel">Class</label>
            <select id="classLabel" className="input" value={classLabel} onChange={(e) => setClassLabel(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </>
        )}
        <label htmlFor="school">School (optional)</label>
        <input id="school" className="input" value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Govt. High School" />
        <p style={{ marginTop: 16 }}>
          <button className="btn" disabled={busy} type="submit">
            {busy ? "Creating…" : "Create account"}
          </button>
        </p>
      </form>
      <p className="small">
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}
