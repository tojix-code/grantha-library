import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import PdfUploadForm from "./PdfUploadForm";

export default async function AddPdfPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Upload a PDF</h1>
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
      <h1>Upload a PDF</h1>
      <p className="muted">
        Upload a PDF textbook or chapter. It becomes a book students read in the 3D reader. An admin will check it before it goes live.
      </p>
      <PdfUploadForm />
    </div>
  );
}
