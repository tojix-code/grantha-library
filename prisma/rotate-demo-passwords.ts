/**
 * One-off demo-password rotation — run ONCE against the live database,
 * then delete or keep for future rotations (it never stores passwords).
 *
 * Replaces the publicly known weak demo passwords on ONLY the three
 * demo accounts:
 * aditya@grantha.local (Student), teacher@grantha.local (Teacher),
 * admin@grantha.local (Admin). Both password stores are updated, so
 * login keeps working: the legacy User.password hash AND the
 * better-auth credential Account row (providerId "credential") that
 * actually checks passwords at login (see src/lib/auth.ts).
 *
 * Passwords are generated fresh with crypto.randomBytes on every run,
 * unless DEMO_STUDENT_PASSWORD / DEMO_TEACHER_PASSWORD /
 * DEMO_ADMIN_PASSWORD are set in the environment — in that case those
 * values are used, so a pre-generated set of passwords can be applied
 * exactly. Either way the three new passwords are printed to stdout
 * ONLY and are never written to any file. Save them when they print.
 *
 * Run with: DATABASE_URL="<live pooler URL>" npx tsx prisma/rotate-demo-passwords.ts
 */
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";

// Typable characters only (no ambiguous 0/O, 1/l/I) so a password can be
// typed in by hand on a phone or keyboard.
const PASSWORD_CHARS =
  "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";

function generatePassword(): string {
  const bytes = crypto.randomBytes(16);
  return Array.from(
    bytes,
    (b) => PASSWORD_CHARS[b % PASSWORD_CHARS.length]
  ).join("");
}

const DEMO_USERS = [
  {
    label: "Student",
    email: "aditya@grantha.local",
    envVar: "DEMO_STUDENT_PASSWORD",
  },
  {
    label: "Teacher",
    email: "teacher@grantha.local",
    envVar: "DEMO_TEACHER_PASSWORD",
  },
  {
    label: "Admin",
    email: "admin@grantha.local",
    envVar: "DEMO_ADMIN_PASSWORD",
  },
] as const;

async function main() {
  const rotated: { label: string; email: string; password: string }[] = [];
  let failures = 0;

  for (const demo of DEMO_USERS) {
    const password = process.env[demo.envVar] ?? generatePassword();
    const user = await prisma.user.findUnique({
      where: { email: demo.email },
    });
    if (!user) {
      console.error(`  ! not found, skipping: ${demo.email}`);
      failures++;
      continue;
    }
    const hash = await bcrypt.hash(password, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hash },
    });
    const account = await prisma.account.findFirst({
      where: { userId: user.id, providerId: "credential" },
    });
    if (account) {
      await prisma.account.update({
        where: { id: account.id },
        data: { password: hash },
      });
    } else {
      await prisma.account.create({
        data: {
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: hash,
        },
      });
    }
    rotated.push({ label: demo.label, email: demo.email, password });
    console.log(`  + rotated ${demo.label} (${demo.email})`);
  }

  if (failures > 0) {
    throw new Error(
      `${failures} demo user(s) not found in the database — no password was printed for them.`
    );
  }

  console.log("Demo passwords rotated. New passwords (save these now —");
  console.log("they are printed here only and stored nowhere else):");
  for (const r of rotated) {
    console.log(`  ${r.label} (${r.email}): ${r.password}`);
  }
}

main()
  .catch((e) => {
    console.error("Rotation failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
