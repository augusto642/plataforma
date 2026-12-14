-- Explicit deployment approval is required before applying knowledge migrations.
ALTER TABLE "knowledge_entries" ADD COLUMN "archive_reason" TEXT;
