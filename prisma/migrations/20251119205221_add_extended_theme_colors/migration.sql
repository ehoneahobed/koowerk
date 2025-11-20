-- AlterTable
ALTER TABLE "siteSettings" ADD COLUMN     "brandColorAccent" TEXT NOT NULL DEFAULT '#10b981',
ADD COLUMN     "brandColorBorder" TEXT NOT NULL DEFAULT '#e5e7eb',
ADD COLUMN     "brandColorDestructive" TEXT NOT NULL DEFAULT '#ef4444',
ADD COLUMN     "brandColorMuted" TEXT NOT NULL DEFAULT '#f3f4f6',
ALTER COLUMN "brandColorPrimary" SET DEFAULT '#3b82f6',
ALTER COLUMN "brandColorSecondary" SET DEFAULT '#8b5cf6';
