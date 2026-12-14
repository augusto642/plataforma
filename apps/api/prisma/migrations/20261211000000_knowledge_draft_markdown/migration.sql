-- Explicit deployment approval is required before applying knowledge migrations.
ALTER TABLE "knowledge_entry_versions" ADD COLUMN "content_markdown" TEXT;
ALTER TABLE "knowledge_entry_versions" ADD COLUMN "base_version" INTEGER;
