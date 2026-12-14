CREATE TABLE "catalog_tracks" (
  "id" UUID NOT NULL,
  "slug" VARCHAR(100) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "description" VARCHAR(2000) NOT NULL DEFAULT '',
  "published" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "catalog_tracks_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "catalog_tracks_slug_key" ON "catalog_tracks"("slug");

CREATE TABLE "catalog_track_courses" (
  "track_id" UUID NOT NULL,
  "course_id" UUID NOT NULL,
  "position" INTEGER NOT NULL,
  CONSTRAINT "catalog_track_courses_pkey" PRIMARY KEY ("track_id", "course_id")
);

CREATE UNIQUE INDEX "catalog_track_courses_track_id_position_key" ON "catalog_track_courses"("track_id", "position");
ALTER TABLE "catalog_track_courses" ADD CONSTRAINT "catalog_track_courses_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "catalog_tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "catalog_track_courses" ADD CONSTRAINT "catalog_track_courses_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
