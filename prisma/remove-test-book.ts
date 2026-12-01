// Remove the test book created while verifying the teacher PDF upload
// ("Light Test Chapter", slug light-test-chapter) so the Library is back
// to the 16 real books before Review II. Run with:
//   DATABASE_URL=... npx tsx prisma/remove-test-book.ts
import { prisma } from "../src/lib/prisma";

async function main() {
  const slug = "light-test-chapter";
  const book = await prisma.book.findUnique({ where: { slug } });
  if (!book) {
    console.log(`not found, skipping: ${slug}`);
    return;
  }
  await prisma.book.delete({ where: { slug } });
  console.log(`removed test book: ${book.title} (${slug})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
