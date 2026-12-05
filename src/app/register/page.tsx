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
  const [role, setRole] = useState<"STUDENT" | "TEACHER">("STUDENT");
  const [classLabel, setClassLabel] = useState("Class 8");
  const [school, setSchool] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const nextErrors: typeof fieldErrors = {};
    if (!name.trim()) nextErrors.name = "Enter your full name.";
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (password.length < 6) {
      nextErrors.password = "Use at least 6 characters for your password.";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy(true);
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        classLabel: role === "STUDENT" ? classLabel : "",
        school,
      });
      if (error) {
        setError(
          error.message?.toLowerCase().includes("already")
            ? "An account with this email already exists. Try logging in instead."
            : "We could not create your account. Check your details and try again."
        );
        return;
      }
      router.replace("/auth/redirect");
      router.refresh();
    } catch {
      setError("Account creation could not be completed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card form">
      <h1>Create an account</h1>
      <p className="muted">Students and teachers can register. Admin accounts are created by the school admin.</p>
      {error && <div className="error">{error}</div>}
      <form onSubmit={submit} noValidate>
        <label htmlFor="name">Full name</label>
        <input
          id="name"
          className="input"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setFieldErrors((current) => ({ ...current, name: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
        />
        {fieldErrors.name && <p className="field-error" id="register-name-error">{fieldErrors.name}</p>}
        <label htmlFor="email">Email</label>
        <input
          id="email"
          className="input"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setFieldErrors((current) => ({ ...current, email: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
        />
        {fieldErrors.email && <p className="field-error" id="register-email-error">{fieldErrors.email}</p>}
        <label htmlFor="password">Password (6+ characters)</label>
        <input
          id="password"
          className="input"
          type="password"
          value={password}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
          onChange={(e) => {
            setPassword(e.target.value);
            setFieldErrors((current) => ({ ...current, password: undefined }));
          }}
        />
        {fieldErrors.password && <p className="field-error" id="register-password-error">{fieldErrors.password}</p>}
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
