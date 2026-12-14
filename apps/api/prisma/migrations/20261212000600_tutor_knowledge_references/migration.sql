ALTER TABLE "ai_chat_messages"
ADD COLUMN "knowledge_references" JSONB NOT NULL DEFAULT '[]';
