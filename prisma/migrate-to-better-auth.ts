/**
 * One-off better-auth migration — run ONCE on the Vercel build after the
 * better-auth tables are created (see the temporary build command).
 *
 * better-auth keeps passwords in the Account table (providerId
 * "credential", accountId = the user's id). The old login kept the bcrypt
 * hash in User.password. This script copies each user's existing hash
 * into a credential Account row, so every account keeps working with its
 * current password — nobody needs to reset anything.
 *
 * Idempotent: users who already have a credential Account row are
 * skipped, so re-running it is safe.
 *
 * Run with: DATABASE_URL="$DIRECT_URL" npx tsx prisma/migrate-to-better-auth.ts
 */
import { prisma } from "../src/lib/prisma";

async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, password: true },
  });
  let created = 0;
  for (const u of users) {
    const existing = await prisma.account.findFirst({
      where: { userId: u.id, providerId: "credential" },
    });
    if (existing) continue;
    await prisma.account.create({
      data: {
        accountId: u.id,
        providerId: "credential",
        userId: u.id,
        password: u.password,
      },
    });
    created++;
    console.log(`  + credential account for ${u.email}`);
  }
  console.log(
    `better-auth migration done: ${created} credential accounts created out of ${users.length} users.`
  );
}

main()
  .catch((e) => {
    console.error("Migration failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
