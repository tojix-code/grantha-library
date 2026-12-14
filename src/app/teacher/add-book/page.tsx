import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import BookForm from "./BookForm";


export default async function AddBookPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Add a book</h1>
        <p>This page is for teachers/admins.</p>
        <p>
          <Link href="/">Back to the library</Link>
        </p>
      </div>
    );
  }
  return (
    <div className="card form-narrow">
      <p>
        <Link className="btn small ghost" href="/teacher">← Back to Teacher</Link>
      </p>
      <h1>Add a book</h1>
      <p className="muted">Add a new book for students. An admin will check it before it goes live.</p>
      <BookForm />
    </div>
  );
}
