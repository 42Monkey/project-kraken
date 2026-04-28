/*
  Warnings:

  - The values [OCTOPUS] on the enum `Coalition` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `corrected_id` on the `ScaleTeam` table. All the data in the column will be lost.
  - You are about to drop the column `corrector_id` on the `ScaleTeam` table. All the data in the column will be lost.
  - You are about to drop the column `level` on the `Student` table. All the data in the column will be lost.
  - Added the required column `evaluatee_id` to the `ScaleTeam` table without a default value. This is not possible if the table is not empty.
  - Added the required column `evaluator_id` to the `ScaleTeam` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "StudentStatus" AS ENUM ('ACTIVE', 'ALUMNI', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ProjectCategory" AS ENUM ('PISCINE_SHELL', 'PISCINE_C', 'PISCINE_RUSH', 'PISCINE_EXAM', 'CORE', 'CPP', 'EXAM', 'OUTER_SYSTEM', 'OUTER_NETWORK', 'OUTER_GRAPHICS', 'OUTER_WEB', 'OUTER_SECURITY');

-- AlterEnum
BEGIN;
CREATE TYPE "Coalition_new" AS ENUM ('NARWHALS', 'DRAGONFLIES', 'CROCODILES', 'SCORPIONS', 'ELEPHANTS', 'OCTOPUSES');
ALTER TABLE "Student" ALTER COLUMN "coalition" TYPE "Coalition_new" USING ("coalition"::text::"Coalition_new");
ALTER TYPE "Coalition" RENAME TO "Coalition_old";
ALTER TYPE "Coalition_new" RENAME TO "Coalition";
DROP TYPE "public"."Coalition_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "ScaleTeam" DROP CONSTRAINT "ScaleTeam_corrected_id_fkey";

-- DropForeignKey
ALTER TABLE "ScaleTeam" DROP CONSTRAINT "ScaleTeam_corrector_id_fkey";

-- DropForeignKey
ALTER TABLE "StudentProject" DROP CONSTRAINT "StudentProject_student_id_fkey";

-- DropIndex
DROP INDEX "Student_is_online_idx";

-- DropIndex
DROP INDEX "Student_level_idx";

-- DropIndex
DROP INDEX "StudentProject_slug_validated_created_at_idx";

-- AlterTable
ALTER TABLE "ScaleTeam" DROP COLUMN "corrected_id",
DROP COLUMN "corrector_id",
ADD COLUMN     "evaluatee_id" INTEGER NOT NULL,
ADD COLUMN     "evaluator_id" INTEGER NOT NULL,
ADD COLUMN     "feedback" TEXT;

-- AlterTable
ALTER TABLE "Student" DROP COLUMN "level",
ADD COLUMN     "alumni" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cadet_level" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "is_cadet" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "piscine_level" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "pool_month" TEXT,
ADD COLUMN     "pool_year" TEXT,
ADD COLUMN     "status" "StudentStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "wallet" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "weekly_logtime" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ProjectCatalog" (
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "ProjectCategory" NOT NULL,
    "parent_slug" TEXT,

    CONSTRAINT "ProjectCatalog_pkey" PRIMARY KEY ("slug")
);

-- CreateIndex
CREATE INDEX "ProjectCatalog_category_idx" ON "ProjectCatalog"("category");

-- CreateIndex
CREATE INDEX "ProjectCatalog_parent_slug_idx" ON "ProjectCatalog"("parent_slug");

-- CreateIndex
CREATE INDEX "ScaleTeam_evaluatee_id_idx" ON "ScaleTeam"("evaluatee_id");

-- CreateIndex
CREATE INDEX "ScaleTeam_evaluator_id_idx" ON "ScaleTeam"("evaluator_id");

-- CreateIndex
CREATE INDEX "ScaleTeam_begin_at_idx" ON "ScaleTeam"("begin_at");

-- CreateIndex
CREATE INDEX "ScaleTeam_project_slug_flag_idx" ON "ScaleTeam"("project_slug", "flag");

-- CreateIndex
CREATE INDEX "Student_is_cadet_cadet_level_idx" ON "Student"("is_cadet", "cadet_level" DESC);

-- CreateIndex
CREATE INDEX "Student_is_cadet_piscine_level_idx" ON "Student"("is_cadet", "piscine_level" DESC);

-- CreateIndex
CREATE INDEX "Student_last_seen_idx" ON "Student"("last_seen");

-- CreateIndex
CREATE INDEX "Student_status_idx" ON "Student"("status");

-- CreateIndex
CREATE INDEX "Student_pool_month_pool_year_idx" ON "Student"("pool_month", "pool_year");

-- CreateIndex
CREATE INDEX "Student_pool_year_pool_month_status_idx" ON "Student"("pool_year", "pool_month", "status");

-- CreateIndex
CREATE INDEX "Student_weekly_logtime_idx" ON "Student"("weekly_logtime" DESC);

-- CreateIndex
CREATE INDEX "StudentProject_slug_idx" ON "StudentProject"("slug");

-- CreateIndex
CREATE INDEX "StudentProject_slug_validated_idx" ON "StudentProject"("slug", "validated");

-- CreateIndex
CREATE INDEX "StudentProject_student_id_validated_idx" ON "StudentProject"("student_id", "validated");

-- CreateIndex
CREATE INDEX "StudentProject_is_first_blood_idx" ON "StudentProject"("is_first_blood");

-- CreateIndex
CREATE INDEX "StudentProject_is_perfect_idx" ON "StudentProject"("is_perfect");

-- AddForeignKey
ALTER TABLE "ProjectCatalog" ADD CONSTRAINT "ProjectCatalog_parent_slug_fkey" FOREIGN KEY ("parent_slug") REFERENCES "ProjectCatalog"("slug") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentProject" ADD CONSTRAINT "StudentProject_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScaleTeam" ADD CONSTRAINT "ScaleTeam_evaluatee_id_fkey" FOREIGN KEY ("evaluatee_id") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScaleTeam" ADD CONSTRAINT "ScaleTeam_evaluator_id_fkey" FOREIGN KEY ("evaluator_id") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
