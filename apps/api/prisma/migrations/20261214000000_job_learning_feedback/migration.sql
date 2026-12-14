ALTER TABLE "knowledge_feedback" DROP CONSTRAINT "knowledge_feedback_kind_check";
ALTER TABLE "knowledge_feedback" ADD CONSTRAINT "knowledge_feedback_kind_check"
  CHECK ("kind" IN ('search', 'recommendation', 'job_recommendation'));
