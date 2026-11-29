"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ApproveButtons({ type, id }: { type: string; id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function decide(action: "APPROVED" | "REJECTED") {
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, id, action }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not update this item.");
      return;
    }
    router.refresh();
  }

  return (
    <span>
      <button className="btn small" type="button" disabled={busy} onClick={() => decide("APPROVED")}>
        Approve
      </button>{" "}
      <button className="btn small danger" type="button" disabled={busy} onClick={() => decide("REJECTED")}>
        Reject
      </button>
      {error && <span className="small" style={{ color: "#b91c1c" }}> {error}</span>}
    </span>
  );
}

export function RoleSelect({
  userId,
  currentRole,
  disabled,
}: {
  userId: string;
  currentRole: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [role, setRole] = useState(currentRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change(next: string) {
    setRole(next);
    setBusy(true);
    setError("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role: next }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error ?? "Could not change the role.");
      setRole(currentRole);
      return;
    }
    router.refresh();
  }

  return (
    <span>
      <select
        className="input"
        style={{ width: "auto", padding: "6px 10px" }}
        value={role}
        disabled={busy || disabled}
        onChange={(e) => change(e.target.value)}
        aria-label="Change role"
      >
        <option value="STUDENT">STUDENT</option>
        <option value="TEACHER">TEACHER</option>
        <option value="ADMIN">ADMIN</option>
      </select>
      {error && <span className="small" style={{ color: "#b91c1c" }}> {error}</span>}
    </span>
  );
}
