"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const { error } = await authClient.signIn.email({ email, password });
    setBusy(false);
    if (error) {
      setError(error.message ?? "Login failed.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function signInWithGoogle() {
    setError("");
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/dashboard",
    });
  }

  return (
    <div className="card form">
      <h1>Log in</h1>
      <p className="muted">Welcome back to Grantha Library.</p>
      {error && <div className="error">{error}</div>}
      {googleEnabled && (
        <p style={{ marginTop: 16 }}>
          <button className="btn" type="button" onClick={signInWithGoogle} style={{ width: "100%" }}>
            Continue with Google
          </button>
        </p>
      )}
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
    </div>
  );
}
