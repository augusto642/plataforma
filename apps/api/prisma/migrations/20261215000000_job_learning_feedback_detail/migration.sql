CREATE TABLE "job_learning_feedback" (
  "id" UUID NOT NULL,
  "job_id" UUID NOT NULL,
  "activity_id" UUID NOT NULL,
  "skill" TEXT NOT NULL,
  "helpful" BOOLEAN NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "job_learning_feedback_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "job_learning_feedback_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "job_learning_feedback_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "activities"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "job_learning_feedback_created_at_idx" ON "job_learning_feedback"("created_at");
CREATE INDEX "job_learning_feedback_job_id_activity_id_created_at_idx" ON "job_learning_feedback"("job_id", "activity_id", "created_at");
