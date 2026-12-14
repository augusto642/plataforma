CREATE TABLE "knowledge_integration_secrets" (
  "name" TEXT PRIMARY KEY,
  "ciphertext" TEXT NOT NULL,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
