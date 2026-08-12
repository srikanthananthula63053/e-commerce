-- Hand-written migration: adds a Postgres-native CHECK constraint that Prisma's
-- schema DSL can't express. Not represented in schema.prisma (Prisma doesn't
-- track CHECK constraints in its migration diffing, so this is safe from drift).
--
-- Full-text search (tsvector column + GIN index) was tried here too, but Prisma's
-- diff engine flags generated columns and unmanaged indexes as drift on every
-- subsequent `migrate dev`, even when declared `Unsupported` in schema.prisma —
-- it repeatedly proposed dropping them. Deferred to Phase 6, where the search
-- endpoint is actually built, so it can be implemented and tested in one pass.

ALTER TABLE "Product"
  ADD CONSTRAINT "product_price_nonnegative" CHECK ("price" >= 0);
