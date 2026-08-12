// Runs once before the whole E2E suite (Playwright starts this after webServer readiness,
// before any test file). Makes every run start from the exact same known state:
//   1. create the ecommerce_e2e database if it doesn't exist yet
//   2. apply all migrations
//   3. wipe every table (a previous run's checkout test decrements real stock — without
//      this, repeated runs would eventually seed-drift into "out of stock" failures)
//   4. re-seed the standard catalog + admin/customer accounts
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import {
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
  DB_MAINTENANCE_URL,
  E2E_DATABASE_URL,
} from './env';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = path.resolve(__dirname, '../server');

async function ensureDatabaseExists(): Promise<void> {
  const client = new Client({ connectionString: DB_MAINTENANCE_URL });
  await client.connect();
  try {
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [
      DB_NAME,
    ]);
    if (rowCount === 0) {
      // Identifier, not a value — can't be parameterized. DB_NAME is our own hardcoded
      // constant (e2e/env.ts), never user input.
      await client.query(`CREATE DATABASE "${DB_NAME}"`);
      console.log(`[e2e:global-setup] created database "${DB_NAME}"`);
    }
  } finally {
    await client.end();
  }
}

async function truncateAllTables(): Promise<void> {
  const client = new Client({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });
  await client.connect();
  try {
    await client.query(`
      TRUNCATE TABLE
        "OrderItem", "Payment", "Order", "CartItem", "Cart", "Wishlist", "Review",
        "ProductVariant", "ProductImage", "Product", "Category", "Address",
        "RefreshToken", "PasswordResetToken", "User"
      RESTART IDENTITY CASCADE;
    `);
  } finally {
    await client.end();
  }
}

function runInServer(args: string[]): void {
  execFileSync('npm', args, {
    cwd: SERVER_DIR,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    stdio: 'inherit',
    shell: true,
  });
}

export default async function globalSetup(): Promise<void> {
  console.log('[e2e:global-setup] preparing ecommerce_e2e database...');
  await ensureDatabaseExists();
  runInServer(['run', 'prisma:generate']);
  execFileSync('npx', ['prisma', 'migrate', 'deploy', '--schema=prisma/schema.prisma'], {
    cwd: SERVER_DIR,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL },
    stdio: 'inherit',
    shell: true,
  });
  await truncateAllTables();
  runInServer(['run', 'prisma:seed']);
  console.log('[e2e:global-setup] database ready.');
}
