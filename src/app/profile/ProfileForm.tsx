"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { authClient } from "@/lib/auth-client";
import { toast } from "@/components/Toaster";
import { resizeImage } from "@/lib/resize-image";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

export default function ProfileForm({
  user,
}: {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
    role: "STUDENT" | "TEACHER" | "ADMIN";
    points: number;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  // What the avatar shows right now: a newly picked photo first, then
  // the saved photo, then the first letter of the name.
  const shownImage = preview ?? (removed ? null : user.image);
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setError("");
    if (!picked) return;
    if (!ACCEPTED_TYPES.includes(picked.type)) {
      setError("Please choose a JPG, PNG or WebP photo.");
      return;
    }
    if (picked.size > MAX_BYTES) {
      setError("The photo must be smaller than 2 MB.");
      return;
    }
    setFile(picked);
    setRemoved(false);
    setPreview(URL.createObjectURL(picked));
  }

  function removePhoto() {
    setFile(null);
    setPreview(null);
    setRemoved(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("");
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Please enter your name.");
      return;
    }
    setBusy(true);
    try {
      let image: string | null | undefined;
      if (file) {
        setStatus("Uploading the photo…");
        const resized = await resizeImage(file, 512);
        const blob = await upload(
          `profile-pictures/${user.id}-${Date.now()}-${resized.name}`,
          resized,
          { access: "public", handleUploadUrl: "/api/profile-picture-upload" }
        );
        image = blob.url;
      } else if (removed) {
        image = null;
      }
      // Only send the fields that changed, so an unchanged name is not
      // rewritten and a photo that was not touched stays as it is.
      const patch: { name?: string; image?: string | null } = {};
      if (cleanName !== user.name) patch.name = cleanName;
      if (image !== undefined) patch.image = image;
      if (Object.keys(patch).length === 0) {
        setStatus("Nothing to change.");
        setBusy(false);
        return;
      }
      setStatus("Saving…");
      const { error: updateError } = await authClient.updateUser(patch);
      if (updateError) {
        setError(updateError.message ?? "Could not save your profile.");
        setStatus("");
        setBusy(false);
        return;
      }
      setStatus("Saved.");
      toast("Profile saved");
      setBusy(false);
      // A full reload, not router.refresh(): the sidebar lives in the
      // root layout, and a soft refresh does not reliably re-render it
      // with the new name and photo. The reload is the confirmation.
      setTimeout(() => window.location.reload(), 600);
    } catch {
      setError("The upload failed. Please try again.");
      setStatus("");
      setBusy(false);
    }
  }

  const roleLabel =
    user.role === "ADMIN" ? "Admin" : user.role === "TEACHER" ? "Teacher" : "Student";

  return (
    <form onSubmit={submit} className="profile-form">
      <div className="profile-head">
        {shownImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shownImage} alt="Your profile photo" className="profile-avatar" />
        ) : (
          <span className="avatar profile-avatar profile-avatar-letter" aria-hidden="true">
            {initial}
          </span>
        )}
        <div className="profile-head-text">
          <h1>{name.trim() || user.name}</h1>
          <p className="muted" style={{ margin: "2px 0 8px" }}>
            {user.email}
          </p>
          <p style={{ margin: 0 }}>
            <span className="chip amber">{roleLabel}</span>{" "}
            <span className="chip">{user.points} points</span>
          </p>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {status && <p className="small muted">{status}</p>}

      <label>Profile photo</label>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <label htmlFor="photo" className="btn ghost small" style={{ cursor: "pointer" }}>
          Choose a photo
        </label>
        <input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={pickFile}
          // Visually hidden but still in the layout: a display:none
          // file input cannot be triggered by its label in some
          // browsers, and automation cannot target it either.
          style={{ position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" }}
        />
        {shownImage && (
          <button type="button" className="btn ghost small" onClick={removePhoto}>
            Remove photo
          </button>
        )}
        <span className="small muted">JPG, PNG or WebP, up to 2 MB.</span>
      </div>

      <label htmlFor="name">Name</label>
      <input
        id="name"
        className="input"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        maxLength={100}
      />

      <label htmlFor="email">Email</label>
      <input id="email" className="input" value={user.email} disabled />

      <div className="profile-actions">
        <button type="submit" className="btn amber" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}
