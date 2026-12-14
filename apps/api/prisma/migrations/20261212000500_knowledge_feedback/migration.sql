CREATE TABLE "knowledge_feedback" (
    "id" UUID NOT NULL,
    "kind" VARCHAR(24) NOT NULL,
    "helpful" BOOLEAN NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "knowledge_feedback_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "knowledge_feedback_kind_check" CHECK ("kind" IN ('search', 'recommendation'))
);

CREATE INDEX "knowledge_feedback_kind_created_at_idx" ON "knowledge_feedback"("kind", "created_at");
CREATE INDEX "knowledge_feedback_created_at_idx" ON "knowledge_feedback"("created_at");
