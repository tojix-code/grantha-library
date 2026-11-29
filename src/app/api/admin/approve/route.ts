import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const TYPES = ["book", "video", "note", "question", "examset"] as const;
type ApproveType = (typeof TYPES)[number];

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admins can approve content." }, { status: 403 });
  }

  let body: { type?: string; id?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const type = body.type as ApproveType | undefined;
  const id = (body.id ?? "").trim();
  const action = body.action;

  if (!type || !TYPES.includes(type)) {
    return NextResponse.json({ error: "Type must be book, video, note, question or examset." }, { status: 400 });
  }
  if (!id) return NextResponse.json({ error: "Item id is required." }, { status: 400 });
  if (action !== "APPROVED" && action !== "REJECTED") {
    return NextResponse.json({ error: "Action must be APPROVED or REJECTED." }, { status: 400 });
  }

  const status = action === "APPROVED" ? "APPROVED" : "REJECTED";
  try {
    switch (type) {
      case "book": {
        const item = await prisma.book.update({ where: { id }, data: { status }, select: { id: true, title: true, status: true } });
        return NextResponse.json({ item });
      }
      case "video": {
        const item = await prisma.video.update({ where: { id }, data: { status }, select: { id: true, title: true, status: true } });
        return NextResponse.json({ item });
      }
      case "note": {
        const item = await prisma.studyNote.update({ where: { id }, data: { status }, select: { id: true, title: true, status: true } });
        return NextResponse.json({ item });
      }
      case "question": {
        const item = await prisma.question.update({ where: { id }, data: { status }, select: { id: true, question: true, status: true } });
        return NextResponse.json({ item });
      }
      case "examset": {
        const item = await prisma.examSet.update({ where: { id }, data: { status }, select: { id: true, title: true, status: true } });
        return NextResponse.json({ item });
      }
    }
  } catch {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
}
