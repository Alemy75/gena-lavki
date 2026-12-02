import { auth } from "@/auth";
import { catalogItemInclude } from "@/lib/catalog-item-include";
import { deleteUploadedImageIfLocal } from "@/lib/delete-uploaded-image";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

type RouteContext = { params: Promise<{ id: string; colorId: string }> };

/** Удалить образец цвета. В отличие от фото, можно удалить и последний: цвета необязательны. */
export async function DELETE(_request: Request, context: RouteContext) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: rawItemId, colorId: rawColorId } = await context.params;
  const itemId = Number.parseInt(rawItemId, 10);
  const colorId = Number.parseInt(rawColorId, 10);
  if (!Number.isFinite(itemId) || itemId < 1 || !Number.isFinite(colorId) || colorId < 1) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const row = await prisma.catalogItemColor.findFirst({
    where: { id: colorId, catalogItemId: itemId },
  });
  if (!row) {
    return NextResponse.json({ error: "Не найдено" }, { status: 404 });
  }

  await deleteUploadedImageIfLocal(row.url);
  await prisma.catalogItemColor.delete({ where: { id: colorId } });

  const item = await prisma.catalogItem.findUnique({
    where: { id: itemId },
    include: catalogItemInclude,
  });
  return NextResponse.json(item);
}
