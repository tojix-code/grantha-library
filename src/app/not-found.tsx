import Link from "next/link";
import { BookMark } from "@/components/HeaderClient";

export default function NotFound() {
  return (
    <div className="card empty-state" style={{ marginTop: 32 }}>
      <div className="empty-icon" aria-hidden="true">
        <BookMark />
      </div>
      <h1 style={{ marginBottom: 6 }}>This page is not on the shelf</h1>
      <p className="muted">
        The page you are looking for does not exist, or it may have been
        moved. Every book in the library is still here.
      </p>
      <p style={{ marginTop: 16 }}>
        <Link href="/library" className="btn">
          Browse the library
        </Link>{" "}
        <Link href="/" className="btn ghost">
          Go home
        </Link>
      </p>
    </div>
  );
}
