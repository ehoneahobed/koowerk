-- CreateTable
CREATE TABLE "siteSettings" (
    "id" TEXT NOT NULL,
    "brandColorPrimary" TEXT NOT NULL DEFAULT 'oklch(0.205 0 0)',
    "brandColorSecondary" TEXT NOT NULL DEFAULT 'oklch(0.97 0 0)',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "siteSettings_pkey" PRIMARY KEY ("id")
);
