-- Explicit deployment approval is required before applying knowledge migrations.
ALTER TABLE "knowledge_entry_versions" ADD COLUMN "review_note" TEXT;
