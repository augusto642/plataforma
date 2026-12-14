-- Explicit deployment approval is required before applying knowledge migrations.
ALTER TABLE "knowledge_entry_versions" ADD COLUMN "linked_slugs" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
