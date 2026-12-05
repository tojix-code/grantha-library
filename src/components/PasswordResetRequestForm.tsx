"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function PasswordResetRequestForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setEmailError("");
    setSuccess(false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setBusy(true);
    try {
      const { error: requestError } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (requestError) {
        setError("We could not send a reset link. Check your email and try again.");
        return;
      }
      setSuccess(true);
    } catch {
      setError("We could not send a reset link. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card form">
      <h1>Reset your password</h1>
      <p className="muted">
        Enter the email address on your account and we will send a reset link.
      </p>
      {error && <div className="error" role="alert">{error}</div>}
      {success && (
        <p className="success-message" role="status">
          If an account exists for that email, a password reset link has been sent.
        </p>
      )}
      <form onSubmit={submit} noValidate>
        <label htmlFor="reset-email">Email</label>
        <input
          id="reset-email"
          className="input"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
          }}
          aria-invalid={Boolean(emailError)}
          aria-describedby={emailError ? "reset-email-error" : undefined}
          required
        />
        {emailError && <p className="field-error" id="reset-email-error">{emailError}</p>}
        <p style={{ marginTop: 16 }}>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Sending link…" : "Send reset link"}
          </button>
        </p>
      </form>
      <p className="small">
        <Link href="/login">Back to log in</Link>
      </p>
    </div>
  );
}
