// One-off fix (Dec 2026): make the legacy User.password column nullable.
//
// better-auth stores new passwords in the Account table and never fills
// the legacy User.password column, but the column was still NOT NULL, so
// every new sign-up failed with "Failed to create user". The Prisma
// schema now marks the column optional; this script applies the matching
// change to the live database. Run once via the Vercel build command,
// then revert the build command. Safe to re-run: DROP NOT NULL on an
// already-nullable column is a no-op.
const pg = require("pg");

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("[fix-password-nullable] no DIRECT_URL or DATABASE_URL set");
  process.exit(1);
}

const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
});

client
  .connect()
  .then(async () => {
    await client.query(
      'ALTER TABLE "User" ALTER COLUMN "password" DROP NOT NULL'
    );
    console.log("[fix-password-nullable] User.password is now nullable");
    await client.end();
  })
  .catch((e) => {
    console.error("[fix-password-nullable] ALTER failed:", e.message);
    process.exit(1);
  });
