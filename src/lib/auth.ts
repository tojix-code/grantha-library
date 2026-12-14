// Grantha Library — auth via better-auth.
//
// Sessions and passwords live in better-auth's own tables (Session and
// Account, see prisma/schema.prisma). Passwords are bcrypt hashes — the
// same bcrypt the old hand-made login used — so every existing account
// (including the three demo accounts) keeps working with its current
// password. The legacy User.password column is only read by the one-off
// migration script (prisma/migrate-to-better-auth.ts).
//
// Google sign-in is switched on only when GOOGLE_CLIENT_ID and
// GOOGLE_CLIENT_SECRET are set (Vercel, Production). Email + password
// always works.

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";
import type { Role } from "@prisma/client";

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

function secret(): string {
  const s = process.env.BETTER_AUTH_SECRET ?? process.env.SESSION_SECRET;
  if (s) return s;
  // Dev fallback only. Set BETTER_AUTH_SECRET in .env / Vercel for real use.
  console.warn(
    "[auth] BETTER_AUTH_SECRET is not set — using an insecure dev fallback. Set it in .env."
  );
  return "grantha-dev-secret-change-me";
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: secret(),
  baseURL:
    process.env.BETTER_AUTH_URL ??
    "https://grantha-library-tojix-codes-projects.vercel.app",
  // The site answers on two addresses (the short grantha-library.vercel.app
  // and the long tojix-codes-projects one), plus localhost in dev.
  // better-auth only trusts baseURL by default, so a login from the other
  // address was rejected with "Invalid origin". Trust all three.
  trustedOrigins: [
    "https://grantha-library.vercel.app",
    "https://grantha-library-tojix-codes-projects.vercel.app",
    "http://localhost:3000",
  ],
  emailAndPassword: {
    enabled: true,
    // The old register form allowed 6+ characters; keep that rule.
    minPasswordLength: 6,
    password: {
      hash: (password: string) => bcrypt.hash(password, 10),
      verify: ({ password, hash }: { password: string; hash: string }) =>
        bcrypt.compare(password, hash),
    },
  },
  session: {
    // Log out after about 30 minutes without use. While the user is
    // active, the expiry keeps moving forward (checked every 5
    // minutes), so nobody is kicked out mid-work; but a login left
    // idle, for example on a shared school computer, ends on its own
    // instead of staying signed in for days.
    expiresIn: 60 * 30, // 30 minutes
    updateAge: 60 * 5, // refresh the expiry when active
  },
  socialProviders: {
    ...(googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : {}),
  },
  user: {
    additionalFields: {
      // Only STUDENT or TEACHER can be chosen at sign-up. ADMIN is not
      // in the list, so nobody can register as an admin.
      role: {
        type: ["STUDENT", "TEACHER"],
        required: false,
        defaultValue: "STUDENT",
        input: true,
      },
      classLabel: { type: "string", required: false, input: true },
      school: { type: "string", required: false, input: true },
    },
  },
  account: {
    // Let a Google sign-in join the account a user already made with the
    // same email and a password. Google verifies the email itself, so the
    // local account does not need a verified email first; without this,
    // Google sign-in fails with "account not linked" for anyone who
    // registered with email and password first (Dec 2026).
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      requireLocalEmailVerified: false,
    },
  },
});

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  classLabel: string | null;
  school: string | null;
  points: number;
};

/**
 * Returns the logged-in user, or null. Safe to call in server components.
 *
 * Wrapped in React cache() so the layout and the page share one lookup
 * per request instead of each doing the session check and the user
 * query again. The memo lasts for one request only, so the data is
 * never stale across requests or shared between users.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id;
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role,
    classLabel: user.classLabel,
    school: user.school,
    points: user.points,
  };
});

/** Throws a redirect to /login when nobody is signed in. Use in pages. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
