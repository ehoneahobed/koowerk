-- CreateTable
CREATE TABLE "menuItem" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "href" TEXT,
    "type" TEXT NOT NULL DEFAULT 'link',
    "target" TEXT DEFAULT '_self',
    "icon" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "parentId" TEXT,
    "megaMenu" BOOLEAN NOT NULL DEFAULT false,
    "megaMenuColumns" INTEGER,
    "megaMenuContent" JSONB,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "menuItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "menuItem_parentId_idx" ON "menuItem"("parentId");

-- CreateIndex
CREATE INDEX "menuItem_order_idx" ON "menuItem"("order");

-- CreateIndex
CREATE INDEX "menuItem_visible_idx" ON "menuItem"("visible");

-- AddForeignKey
ALTER TABLE "menuItem" ADD CONSTRAINT "menuItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "menuItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
