"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginForm({
  googleEnabled,
  passwordReset,
}: {
  googleEnabled: boolean;
  passwordReset: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const nextErrors: typeof fieldErrors = {};
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!password) nextErrors.password = "Enter your password.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy(true);
    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError("We could not sign you in. Check your email and password, then try again.");
        return;
      }
      router.replace("/auth/redirect");
      router.refresh();
    } catch {
      setError("Login could not be completed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setError("");
    setGoogleBusy(true);
    try {
      const { error: signInError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/auth/redirect",
      });
      if (signInError) {
        setError("Google sign-in could not be started. Try again in a moment.");
        setGoogleBusy(false);
      }
    } catch {
      setError("Google sign-in could not be completed. Try again.");
      setGoogleBusy(false);
    }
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
      {passwordReset && (
        <p className="success-message" role="status">
          Your password has been updated. Log in with your new password.
        </p>
      )}
      {error && <div className="error">{error}</div>}
      <p className="small">
        <Link href="/forgot-password">Forgot your password?</Link>
      </p>
      {googleEnabled && (
        <p style={{ marginTop: 16 }}>
          <button className="btn" type="button" onClick={signInWithGoogle} disabled={busy || googleBusy} style={{ width: "100%" }}>
            {googleBusy ? "Signing in with Google…" : "Continue with Google"}
          </button>
        </p>
      )}
      <form onSubmit={submit} noValidate>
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
          aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
        />
        {fieldErrors.email && <p className="field-error" id="login-email-error">{fieldErrors.email}</p>}
        <label htmlFor="password">Password</label>
        <input
          id="password"
          className="input"
          type="password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setFieldErrors((current) => ({ ...current, password: undefined }));
          }}
          aria-invalid={Boolean(fieldErrors.password)}
          aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
        />
        {fieldErrors.password && <p className="field-error" id="login-password-error">{fieldErrors.password}</p>}
        <p style={{ marginTop: 16 }}>
          <button className="btn" disabled={busy || googleBusy} type="submit">
            {busy ? "Logging in…" : "Log in"}
          </button>
        </p>
      </form>
      <p className="small">
        No account yet? <Link href="/register">Create one</Link>
      </p>
      <div className="card demo-accounts" style={{ marginTop: 16 }}>
        <p className="small" style={{ marginTop: 0 }}>
          <b>Demo accounts</b>. Tap to fill in:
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
