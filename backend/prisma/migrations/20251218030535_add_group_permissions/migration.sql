-- CreateEnum
CREATE TYPE "GroupPermission" AS ENUM ('READ_ONLY', 'MODIFY');

-- AlterTable
ALTER TABLE "GroupMember" ADD COLUMN     "permission" "GroupPermission" NOT NULL DEFAULT 'READ_ONLY';
