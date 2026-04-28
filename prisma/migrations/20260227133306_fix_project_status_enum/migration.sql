-- CreateEnum
CREATE TYPE "Coalition" AS ENUM ('SCORPIONS', 'ELEPHANTS', 'OCTOPUS');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('registered', 'searching_a_group', 'creating_group', 'in_progress', 'waiting_for_correction', 'finished');

-- CreateEnum
CREATE TYPE "AuditFlag" AS ENUM ('NONE', 'OK', 'CHEAT', 'NORME', 'INCOMPLETE', 'OFFENSIVE', 'UNFINISHED');

-- CreateTable
CREATE TABLE "Student" (
    "id" INTEGER NOT NULL,
    "login" TEXT NOT NULL,
    "display_name" TEXT,
    "image_url" TEXT,
    "level" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "correction_pts" INTEGER NOT NULL DEFAULT 0,
    "location" TEXT,
    "is_online" BOOLEAN NOT NULL DEFAULT false,
    "last_seen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "coalition" "Coalition",
    "logTime" INTEGER NOT NULL DEFAULT 0,
    "lastLogSync" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentProject" (
    "id" SERIAL NOT NULL,
    "student_id" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "final_mark" INTEGER,
    "occurrence" INTEGER NOT NULL DEFAULT 0,
    "status" "ProjectStatus" NOT NULL DEFAULT 'in_progress',
    "validated" BOOLEAN NOT NULL DEFAULT false,
    "is_first_blood" BOOLEAN NOT NULL DEFAULT false,
    "is_perfect" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentProject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScaleTeam" (
    "id" INTEGER NOT NULL,
    "corrected_id" INTEGER NOT NULL,
    "corrector_id" INTEGER NOT NULL,
    "project_slug" TEXT NOT NULL,
    "final_mark" INTEGER,
    "comment" TEXT,
    "flag" "AuditFlag" NOT NULL DEFAULT 'NONE',
    "begin_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScaleTeam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemMeta" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemMeta_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Student_login_key" ON "Student"("login");

-- CreateIndex
CREATE INDEX "Student_is_online_idx" ON "Student"("is_online");

-- CreateIndex
CREATE INDEX "Student_location_idx" ON "Student"("location");

-- CreateIndex
CREATE INDEX "Student_level_idx" ON "Student"("level" DESC);

-- CreateIndex
CREATE INDEX "Student_coalition_idx" ON "Student"("coalition");

-- CreateIndex
CREATE INDEX "StudentProject_slug_validated_created_at_idx" ON "StudentProject"("slug", "validated", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "StudentProject_student_id_slug_key" ON "StudentProject"("student_id", "slug");

-- CreateIndex
CREATE INDEX "ScaleTeam_project_slug_idx" ON "ScaleTeam"("project_slug");

-- CreateIndex
CREATE INDEX "ScaleTeam_flag_idx" ON "ScaleTeam"("flag");

-- AddForeignKey
ALTER TABLE "StudentProject" ADD CONSTRAINT "StudentProject_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScaleTeam" ADD CONSTRAINT "ScaleTeam_corrected_id_fkey" FOREIGN KEY ("corrected_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScaleTeam" ADD CONSTRAINT "ScaleTeam_corrector_id_fkey" FOREIGN KEY ("corrector_id") REFERENCES "Student"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
