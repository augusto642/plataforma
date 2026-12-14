ALTER TABLE "catalog_track_courses" ADD COLUMN "level" VARCHAR(16);
ALTER TABLE "catalog_track_courses" ADD CONSTRAINT "catalog_track_courses_level_check"
  CHECK ("level" IS NULL OR "level" IN ('beginner', 'junior', 'mid'));
