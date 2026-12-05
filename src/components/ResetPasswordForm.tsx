"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is incomplete. Request a new one.");
      return;
    }
    if (password.length < 6) {
      setError("Use at least 6 characters for your new password.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        setError("This reset link may have expired. Request a new one and try again.");
        return;
      }
      router.replace("/login?passwordReset=1");
    } catch {
      setError("We could not reset your password. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="card form">
        <h1>Reset link unavailable</h1>
        <p className="muted">Request a new link to reset your password.</p>
        <Link href="/forgot-password" className="btn">Request a new link</Link>
      </div>
    );
  }

  return (
    <div className="card form">
      <h1>Choose a new password</h1>
      <p className="muted">Use at least 6 characters.</p>
      {error && <div className="error" role="alert">{error}</div>}
      <form onSubmit={submit} noValidate>
        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          className="input"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <label htmlFor="confirm-password">Confirm new password</label>
        <input
          id="confirm-password"
          className="input"
          type="password"
          autoComplete="new-password"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          required
        />
        <p style={{ marginTop: 16 }}>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Updating password…" : "Update password"}
          </button>
        </p>
      </form>
    </div>
  );
}
