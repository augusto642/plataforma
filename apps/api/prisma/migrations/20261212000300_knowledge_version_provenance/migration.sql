ALTER TABLE "knowledge_entry_versions"
  ADD COLUMN "provenance" JSONB NOT NULL DEFAULT '{}'::jsonb;
