import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PicksManager from "./PicksManager";


export default async function PicksPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "ADMIN") {
    return (
      <div className="card">
        <h1>Teacher&apos;s Picks</h1>
        <p>This page is for teachers/admins.</p>
        <p>
          <Link href="/">Back to the library</Link>
        </p>
      </div>
    );
  }

  const [picks, books] = await Promise.all([
    prisma.teacherPick.findMany({
      where: { teacherId: user.id },
      include: { book: { select: { title: true, slug: true, language: true, classNum: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.book.findMany({
      where: { status: "APPROVED" },
      orderBy: { title: "asc" },
      select: { slug: true, title: true, language: true, classNum: true },
    }),
  ]);

  return (
    <div>
      <p>
        <Link className="btn small ghost" href="/teacher">← Back to Teacher</Link>
      </p>
      <h1>Teacher&apos;s Picks</h1>
      <p className="muted">
        Recommend books to students. Your picks show on the student dashboard.
      </p>
      <PicksManager picks={picks} books={books} />
    </div>
  );
}
