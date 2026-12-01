// Remove the three NCERT books that were added to the database on 1 Dec
// 2026. Their PDF files were never hosted (the GitHub workflow that was
// fetching them was stopped, and Vercel cannot fetch them from NCERT at
// runtime), so the books would open to an error. Teacher-uploaded PDFs
// replace them as the way real books get into the app. Run with:
//   DATABASE_URL=... npx tsx prisma/remove-ncert-books.ts
// Chapters and questions are removed by the onDelete: Cascade relations.
import { prisma } from "../src/lib/prisma";

const SLUGS = [
  "curiosity-class-8-science",
  "ganita-prakash-part-1-class-8",
  "poorvi-class-8-english",
];

async function main() {
  for (const slug of SLUGS) {
    const book = await prisma.book.findUnique({ where: { slug } });
    if (!book) {
      console.log(`not found, skipping: ${slug}`);
      continue;
    }
    await prisma.book.delete({ where: { slug } });
    console.log(`removed: ${book.title} (${slug})`);
  }
  console.log("NCERT cleanup done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
