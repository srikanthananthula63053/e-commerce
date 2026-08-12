// One-off backfill: the seed script's upsert only sets images on first creation
// (`update: {}`), so switching to category-relevant image URLs doesn't retroactively
// touch already-seeded products. This updates every existing product's primary image
// to match its category. Safe to re-run — it's a pure overwrite, not additive.
import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { buildProductImageUrl } from '../src/utils/productImageUrl';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const products = await prisma.product.findMany({
    select: { id: true, name: true, category: { select: { name: true } } },
    orderBy: { createdAt: 'asc' },
  });

  console.log(`Backfilling images for ${products.length} products...`);

  for (const product of products) {
    const url = buildProductImageUrl(product.category.name, product.name);
    await prisma.productImage.updateMany({
      where: { productId: product.id, position: 0 },
      data: { url },
    });
  }

  console.log('Backfill complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
