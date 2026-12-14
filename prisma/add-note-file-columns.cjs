// One-off: add StudyNote.fileUrl / fileName columns to the live
// database during the Vercel build (this VM cannot reach Supabase
// directly). Idempotent, safe to run more than once.
const { Client } = require("pg");

async function main() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    console.log("No DATABASE_URL, skipping note file columns.");
    return;
  }
  const client = new Client({ connectionString });
  await client.connect();
  await client.query(
    'ALTER TABLE "StudyNote" ADD COLUMN IF NOT EXISTS "fileUrl" TEXT, ADD COLUMN IF NOT EXISTS "fileName" TEXT'
  );
  await client.end();
  console.log("StudyNote file columns ready.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
