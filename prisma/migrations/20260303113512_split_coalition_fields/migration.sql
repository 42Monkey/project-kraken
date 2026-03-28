/*
  Warnings:

  - The values [ALUMNI] on the enum `StudentStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `coalition` on the `Student` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "StudentStatus_new" AS ENUM ('ACTIVE', 'INACTIVE');
ALTER TABLE "public"."Student" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Student" ALTER COLUMN "status" TYPE "StudentStatus_new" USING ("status"::text::"StudentStatus_new");
ALTER TYPE "StudentStatus" RENAME TO "StudentStatus_old";
ALTER TYPE "StudentStatus_new" RENAME TO "StudentStatus";
DROP TYPE "public"."StudentStatus_old";
ALTER TABLE "Student" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
COMMIT;

-- DropIndex
DROP INDEX "Student_coalition_idx";

-- AlterTable
ALTER TABLE "Student" DROP COLUMN "coalition",
ADD COLUMN     "coalition_cadet" "Coalition",
ADD COLUMN     "coalition_piscine" "Coalition";

-- CreateIndex
CREATE INDEX "Student_coalition_cadet_idx" ON "Student"("coalition_cadet");

-- CreateIndex
CREATE INDEX "Student_coalition_piscine_idx" ON "Student"("coalition_piscine");
