CREATE TABLE "pipeline_daily_budgets" (
  "day" DATE PRIMARY KEY,
  "used" INTEGER NOT NULL DEFAULT 0 CHECK ("used" >= 0)
);

CREATE TABLE "pipeline_call_reservations" (
  "id" UUID PRIMARY KEY,
  "day" DATE NOT NULL REFERENCES "pipeline_daily_budgets"("day") ON DELETE RESTRICT,
  "purpose" VARCHAR(64) NOT NULL,
  "provider" VARCHAR(64) NOT NULL,
  "model" VARCHAR(120) NOT NULL,
  "outcome" VARCHAR(16) NOT NULL DEFAULT 'reserved'
    CHECK ("outcome" IN ('reserved', 'success', 'error', 'cancelled')),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "finished_at" TIMESTAMP(3)
);
CREATE INDEX "pipeline_call_reservations_day_purpose_idx" ON "pipeline_call_reservations"("day", "purpose");

CREATE TABLE "content_pipeline_tracks" (
  "slug" VARCHAR(100) PRIMARY KEY,
  "goal" VARCHAR(500) NOT NULL,
  "plan" JSONB NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "content_pipeline_revisions" (
  "id" UUID PRIMARY KEY,
  "track_slug" VARCHAR(100) NOT NULL REFERENCES "content_pipeline_tracks"("slug") ON DELETE RESTRICT,
  "stage_slug" VARCHAR(100) NOT NULL,
  "version" INTEGER NOT NULL CHECK ("version" > 0),
  "position" INTEGER NOT NULL CHECK ("position" > 0),
  "title" VARCHAR(200) NOT NULL,
  "status" VARCHAR(16) NOT NULL DEFAULT 'planned'
    CHECK ("status" IN ('planned', 'generating', 'draft', 'failed', 'published')),
  "payload" JSONB NOT NULL,
  "report" JSONB NOT NULL,
  "content_hash" VARCHAR(64),
  "error" TEXT,
  "course_id" UUID UNIQUE REFERENCES "courses"("id") ON DELETE RESTRICT,
  "approved_by" UUID REFERENCES "users"("id") ON DELETE RESTRICT,
  "published_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  UNIQUE ("track_slug", "stage_slug", "version")
);
CREATE INDEX "content_pipeline_revisions_track_slug_position_version_idx"
  ON "content_pipeline_revisions"("track_slug", "position", "version");

ALTER TABLE "knowledge_lessons" ALTER COLUMN "drive_file_id" DROP NOT NULL;
ALTER TABLE "knowledge_lessons" ADD COLUMN "source_reference" TEXT, ADD COLUMN "provenance" JSONB;

CREATE FUNCTION protect_validated_course_content() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  course_uuid UUID;
BEGIN
  course_uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.course_id ELSE NEW.course_id END;
  PERFORM id FROM courses WHERE id = course_uuid FOR UPDATE;
  IF TG_OP = 'UPDATE' AND NEW.course_id <> OLD.course_id THEN
    RAISE EXCEPTION 'immutable_course_content: copie a atividade em vez de mover'
      USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM content_pipeline_revisions WHERE course_id = course_uuid AND status = 'published')
     OR EXISTS (
       SELECT 1 FROM catalog_track_courses cc JOIN catalog_tracks t ON t.id = cc.track_id
       WHERE cc.course_id = course_uuid AND t.published
     ) THEN
    RAISE EXCEPTION 'immutable_course_content: crie nova revisao ou despublique a trilha antes de editar'
      USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_validated_course_content
BEFORE INSERT OR UPDATE OR DELETE ON activities
FOR EACH ROW EXECUTE FUNCTION protect_validated_course_content();
