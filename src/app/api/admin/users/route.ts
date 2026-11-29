import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const ROLES = ["STUDENT", "TEACHER", "ADMIN"] as const;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Only admins can change roles." }, { status: 403 });
  }

  let body: { userId?: string; role?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const userId = (body.userId ?? "").trim();
  const role = body.role;
  if (!userId) return NextResponse.json({ error: "User id is required." }, { status: 400 });
  if (!role || !(ROLES as readonly string[]).includes(role)) {
    return NextResponse.json({ error: "Role must be STUDENT, TEACHER or ADMIN." }, { status: 400 });
  }
  if (userId === user.id) {
    return NextResponse.json({ error: "You cannot change your own role." }, { status: 400 });
  }

  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: role as (typeof ROLES)[number] },
      select: { id: true, name: true, email: true, role: true },
    });
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }
}
