ALTER TABLE "knowledge_entry_versions"
ADD COLUMN "relations" JSONB NOT NULL DEFAULT '[]';
