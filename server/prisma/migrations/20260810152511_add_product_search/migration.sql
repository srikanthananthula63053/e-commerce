-- Hand-written migration: Postgres full-text search on Product.
-- Not represented in schema.prisma (see the comment at the top of that file).
--
-- Deliberately trigger-maintained rather than a GENERATED ALWAYS AS ... STORED column:
-- Phase 3 tried the generated-column approach and Prisma's migrate diff kept flagging
-- it (and its GIN index) as drift, proposing to drop them, even when declared
-- `Unsupported` in schema.prisma. A trigger-maintained plain column carries no
-- default/generation expression in Postgres's own column catalog, which is what
-- Prisma's diff engine was tripping over — so this should be diff-safe. Verified via
-- `prisma migrate dev --create-only` after applying (see PR/commit notes).

ALTER TABLE "Product" ADD COLUMN "search" tsvector;

CREATE FUNCTION product_search_trigger() RETURNS trigger AS $$
BEGIN
  NEW.search :=
    setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

CREATE TRIGGER product_search_update
  BEFORE INSERT OR UPDATE OF name, description ON "Product"
  FOR EACH ROW EXECUTE FUNCTION product_search_trigger();

-- Backfill existing rows.
UPDATE "Product" SET search =
  setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(description, '')), 'B');

CREATE INDEX "Product_search_idx" ON "Product" USING GIN ("search");
