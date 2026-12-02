-- CreateTable
CREATE TABLE "catalog_item_color" (
    "id" SERIAL NOT NULL,
    "catalogItemId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "catalog_item_color_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "catalog_item_color_catalogItemId_idx" ON "catalog_item_color"("catalogItemId");

-- AddForeignKey
ALTER TABLE "catalog_item_color" ADD CONSTRAINT "catalog_item_color_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "catalog_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
