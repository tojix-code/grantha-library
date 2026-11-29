import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import type { Role } from "@prisma/client";

// Registration is open for students and teachers. Admin accounts are
// created by the seed / by an admin — never through this route.
export async function POST(req: Request) {
  let body: {
    name?: string;
    email?: string;
    password?: string;
    role?: string;
    classLabel?: string;
    school?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const name = (body.name ?? "").trim();
  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const role: Role = body.role === "TEACHER" ? "TEACHER" : "STUDENT";
  if (!name || !email || password.length < 6) {
    return NextResponse.json(
      { error: "Name, a valid email and a password of 6+ characters are required." },
      { status: 400 }
    );
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists. Log in instead." },
      { status: 409 }
    );
  }
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: await hashPassword(password),
      role,
      classLabel: (body.classLabel ?? "").trim() || null,
      school: (body.school ?? "").trim() || null,
    },
  });
  await createSession(user.id, user.role);
  return NextResponse.json({
    ok: true,
    user: { id: user.id, name: user.name, role: user.role },
  });
}
