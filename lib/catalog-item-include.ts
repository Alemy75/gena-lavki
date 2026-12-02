import type { Prisma } from "@prisma/client";

/**
 * Что отдаёт API вместе с позицией: категория, фото и образцы цветов по порядку.
 * Один объект на все роуты — иначе новое поле (как colors) теряется в части ответов.
 */
export const catalogItemInclude = {
  category: true,
  images: { orderBy: { sortOrder: "asc" } },
  colors: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.CatalogItemInclude;
