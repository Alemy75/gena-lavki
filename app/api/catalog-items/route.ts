import { auth } from "@/auth";
import { catalogItemInclude } from "@/lib/catalog-item-include";
import { deleteUploadedImageIfLocal } from "@/lib/delete-uploaded-image";
import { prisma } from "@/lib/prisma";
import { saveUploadedImageFile, validateImageFile } from "@/lib/save-uploaded-image";
import { NextResponse } from "next/server";

function collectImageFiles(formData: FormData): File[] {
  const fromImages = formData.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
  if (fromImages.length > 0) {
    return fromImages;
  }
  const single = formData.get("image");
  if (single instanceof File && single.size > 0) {
    return [single];
  }
  return [];
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const categoryParam = url.searchParams.get("categoryId");
    let categoryIdFilter: number | undefined;
    if (categoryParam !== null && categoryParam !== "") {
      const n = Number.parseInt(categoryParam, 10);
      if (!Number.isFinite(n) || n < 1) {
        return NextResponse.json({ error: "Некорректный categoryId" }, { status: 400 });
      }
      categoryIdFilter = n;
    }

    const items = await prisma.catalogItem.findMany({
      where:
        categoryIdFilter !== undefined ? { categoryId: categoryIdFilter } : undefined,
      orderBy: { id: "asc" },
      include: catalogItemInclude,
    });
    return NextResponse.json(items);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to read from database" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Некорректное тело запроса" }, { status: 400 });
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const specs = String(formData.get("specs") ?? "").trim();
  const categoryIdRaw = formData.get("categoryId");
  const files = collectImageFiles(formData);
  // Образцы цветов необязательны
  const colorFiles = formData
    .getAll("colors")
    .filter((f): f is File => f instanceof File && f.size > 0);

  let categoryId: number | null = null;
  if (categoryIdRaw !== null && String(categoryIdRaw).trim() !== "") {
    const n = Number.parseInt(String(categoryIdRaw), 10);
    if (!Number.isFinite(n) || n < 1) {
      return NextResponse.json({ error: "Некорректная категория" }, { status: 400 });
    }
    const exists = await prisma.category.findUnique({ where: { id: n } });
    if (!exists) {
      return NextResponse.json({ error: "Категория не найдена" }, { status: 400 });
    }
    categoryId = n;
  }

  if (!name) {
    return NextResponse.json({ error: "Укажите название" }, { status: 400 });
  }
  // Тот же лимит, что в PATCH: иначе позицию с длинным названием потом не сохранить
  if (name.length > 200) {
    return NextResponse.json(
      { error: "Название слишком длинное (до 200 символов)" },
      { status: 400 },
    );
  }

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Выберите хотя бы одно изображение" },
      { status: 400 },
    );
  }

  // Фото и цвета проверяем вместе до сохранения первого файла
  for (const file of [...files, ...colorFiles]) {
    const err = validateImageFile(file);
    if (err) {
      return NextResponse.json({ error: err }, { status: 400 });
    }
  }

  let publicPaths: string[];
  let colorPaths: string[];
  try {
    [publicPaths, colorPaths] = await Promise.all([
      Promise.all(files.map((f) => saveUploadedImageFile(f))),
      Promise.all(colorFiles.map((f) => saveUploadedImageFile(f))),
    ]);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Ошибка загрузки файла";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const coverUrl = publicPaths[0]!;

  try {
    const item = await prisma.catalogItem.create({
      data: {
        name,
        description,
        specs,
        image: coverUrl,
        categoryId,
        images: {
          create: publicPaths.map((url, sortOrder) => ({ url, sortOrder })),
        },
        colors: {
          create: colorPaths.map((url, sortOrder) => ({ url, sortOrder })),
        },
      },
      include: catalogItemInclude,
    });
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error(error);
    // Позиция не создалась — уже сохранённые файлы фото и цветов иначе остались бы сиротами
    await Promise.all(
      [...publicPaths, ...colorPaths].map((url) => deleteUploadedImageIfLocal(url)),
    );
    return NextResponse.json(
      { error: "Не удалось сохранить" },
      { status: 500 },
    );
  }
}
