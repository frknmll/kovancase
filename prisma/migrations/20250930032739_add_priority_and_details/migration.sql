-- AlterTable
ALTER TABLE "public"."audit_logs" ADD COLUMN     "details" TEXT;

-- AlterTable
ALTER TABLE "public"."items" ADD COLUMN     "priority" TEXT NOT NULL DEFAULT 'MEDIUM';
