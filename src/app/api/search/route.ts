import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/search?q=science — instant book search for the command
 * palette. Approved books only, matched on title or author.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ books: [] });

  const books = await prisma.book.findMany({
    where: {
      status: "APPROVED",
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { author: { contains: q, mode: "insensitive" } },
        { subject: { contains: q, mode: "insensitive" } },
      ],
    },
    select: {
      slug: true,
      title: true,
      author: true,
      classLabel: true,
      language: true,
      subject: true,
    },
    orderBy: { title: "asc" },
    take: 8,
  });

  return NextResponse.json({ books });
}
