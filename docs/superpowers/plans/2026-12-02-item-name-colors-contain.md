# Редактирование названия, цвета позиций и фото без обрезки — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Название позиции редактируется после создания; у позиции появляются свои фото-образцы цветов под галереей; фото позиций вписываются целиком (`object-contain`).

**Architecture:** Название — новое поле в существующем `PATCH /api/catalog-items/[id]` и в панели редактирования админки, БД не меняется. Цвета — новая таблица `catalog_item_color` (копия устройства `catalog_item_image`), роуты `POST/DELETE /api/catalog-items/[id]/colors[/colorId]`, ряд «Цвета» в строке позиции админки, серверный компонент образцов на странице товара. Общий `include` для позиции выносится в один модуль, чтобы `colors` не потерялись ни в одном ответе API.

**Tech Stack:** Next.js 16.2.3 (App Router), React 19, Prisma 6 + PostgreSQL, NextAuth 5 beta, Tailwind 4.

**Спека:** [docs/superpowers/specs/2026-12-02-item-name-colors-contain-design.md](../specs/2026-12-02-item-name-colors-contain-design.md)

## Global Constraints

- **В проекте нет тест-раннера** (ни vitest/jest, ни `*.test.*`); добавлять не в этом плане. Верификация: `pnpm typecheck`, `pnpm lint` и конкретные проверки через `curl` / браузер против локального стека.
- **Локальный стек:** `docker compose up -d db`, `pnpm exec prisma migrate deploy`, `pnpm dev` (порт 3000). Админ — из сида (`pnpm db:seed`, учётка из `.env`). Авторизованные запросы проверять из залогиненной вкладки браузера через `fetch`, неавторизованные — `curl` (ожидается 401).
- **Лимиты файлов** — как у фото: `validateImageFile` / `saveUploadedImageFile` из `lib/save-uploaded-image.ts` (JPEG/PNG/WebP/GIF, до 5 МБ). Новую валидацию не писать.
- **Название:** после `trim` не пустое, до **200** символов. Ошибки: `"Укажите название"`, `"Название слишком длинное (до 200 символов)"`.
- **Тексты интерфейса, комментарии, коммиты — по-русски**, префиксы `feat:` / `fix:` / `docs:`.
- **Картинки — нативный `<img>`** с `{/* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */}`.
- **Next 16** (AGENTS.md): перед правкой файловых конвенций сверяться с `node_modules/next/dist/docs/`. В этом плане новые только route handlers по существующему образцу.

## Review Focus

1. **Пробельное название** (`"   "`) в PATCH → 400 `"Укажите название"`, название в БД не меняется. Проверка — Task 1, шаг 3.
2. **Удаление позиции с цветами** → файлы образцов исчезают из `public/uploads`, сиротских файлов нет. Проверка — Task 2, шаг 6.
3. **Не-картинка или файл > 5 МБ как цвет** → 400 с русским сообщением, ни строки, ни файла не создано. Проверка — Task 2, шаг 5.
4. **Цвета не просачиваются в фото:** у позиции с цветами галерея, обложка карточки и OG-картинки — только фото; удаление фото до одного не делает образец обложкой. Проверка — Task 4, шаг 3.
5. **Позиция без цветов** → на странице товара нет подписи «Цвета» и пустой сетки. Проверка — Task 4, шаг 3.

---

### Task 1: Редактирование названия

**Files:**
- Modify: `app/api/catalog-items/[id]/route.ts` (PATCH, блок разбора полей ~строки 36–80)
- Modify: `app/admin/(dashboard)/items/page.tsx` (состояние редактирования, `saveItemContent`, панель редактирования)

**Interfaces:**
- Produces: `PATCH /api/catalog-items/[id]` принимает `{ name?: string, description?: string, specs?: string, categoryId?: number | null }`.

- [ ] **Step 1: PATCH принимает `name`**

В объект `data` добавить `name?: string`. Если `"name" in body`: не строка → 400 `"Некорректное название"`; `trim()` пустой → 400 `"Укажите название"`; длина после trim > 200 → 400 `"Название слишком длинное (до 200 символов)"`; иначе `data.name = trimmed`.

- [ ] **Step 2: Поле «Название» в панели редактирования**

Состояние `editingName: string`, заполняется `item.name` при открытии панели, очищается там же, где `editingDesc`. В панели первым — `<input type="text">` с подписью «Название» (стиль как у поля названия в форме создания, `id={`edit-name-${item.id}`}` + `<label htmlFor>`). `saveItemContent` шлёт `{ name: editingName, description: editingDesc, specs: editingSpecs }`. Кнопка «Сохранить» `disabled`, если `editingName.trim() === ""`. Подпись кнопки раскрытия: `"Редактировать"` / `"Свернуть"`.

- [ ] **Step 3: Проверить API**

Неавторизованно: `curl -s -o /dev/null -w '%{http_code}' -X PATCH -H 'Content-Type: application/json' -d '{"name":"x"}' localhost:3000/api/catalog-items/1` → `401`.
Из залогиненной вкладки `fetch('/api/catalog-items/1', {method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({name: X})})`:
- `X = "   "` → 400, `error === "Укажите название"`, повторный GET — название прежнее;
- `X = "а".repeat(201)` → 400, `error === "Название слишком длинное (до 200 символов)"`;
- `X = "  Скамья тест  "` → 200, `name === "Скамья тест"`.

- [ ] **Step 4: Проверить в браузере**

В `/admin/items` переименовать позицию через панель → в списке новое название. Старый адрес товара (`/catalog/<id>-<старый-слаг>`) отвечает 308 на `/catalog/<id>-<новый-слаг>`: `curl -s -o /dev/null -w '%{http_code} %{redirect_url}' localhost:3000/catalog/<id>-old`.

- [ ] **Step 5: typecheck, lint, коммит**

Run: `pnpm typecheck && pnpm lint` → без ошибок.

```bash
git add app/api/catalog-items/[id]/route.ts "app/admin/(dashboard)/items/page.tsx"
git commit -m "feat: название позиции редактируется в админке"
```

---

### Task 2: Модель и API цветов

**Files:**
- Modify: `prisma/schema.prisma`
- Create: `prisma/migrations/<timestamp>_catalog_item_color/migration.sql` (генерирует `pnpm db:migrate --name catalog_item_color`)
- Create: `lib/catalog-item-include.ts`
- Create: `app/api/catalog-items/[id]/colors/route.ts`
- Create: `app/api/catalog-items/[id]/colors/[colorId]/route.ts`
- Modify: `app/api/catalog-items/route.ts`, `app/api/catalog-items/[id]/route.ts`, `app/api/catalog-items/[id]/images/route.ts`, `app/api/catalog-items/[id]/images/[imageId]/route.ts`

**Interfaces:**
- Produces: модель `CatalogItemColor { id, catalogItemId, url, sortOrder }` (`@@map("catalog_item_color")`, `onDelete: Cascade`, `@@index([catalogItemId])`), связь `CatalogItem.colors` — ровно как в спеке.
- Produces: `export const catalogItemInclude` в `lib/catalog-item-include.ts` = `{ category: true, images: { orderBy: { sortOrder: "asc" } }, colors: { orderBy: { sortOrder: "asc" } } } satisfies Prisma.CatalogItemInclude` (`satisfies`, а не аннотация — чтобы Prisma вывела точный тип результата с `colors`).
- Produces: `POST /api/catalog-items/[id]/colors` (multipart, поле `colors`, несколько файлов) → 200, позиция с `catalogItemInclude`; `DELETE /api/catalog-items/[id]/colors/[colorId]` → 200, позиция с `catalogItemInclude`. Все ответы позиции в API (GET-список, POST, PATCH, роуты фото) содержат `colors`.

- [ ] **Step 1: Модель и миграция**

Добавить модель и связь в `schema.prisma`, запустить `pnpm db:migrate --name catalog_item_color`. Ожидается: новая папка миграции только с `CREATE TABLE "catalog_item_color"`, индексом и FK; `pnpm db:generate` проходит.

- [ ] **Step 2: Общий include**

Создать `lib/catalog-item-include.ts`, заменить им локальные `imagesInclude` в трёх роутах и inline-include в PATCH.

- [ ] **Step 3: Роуты цветов**

`colors/route.ts` POST — по образцу `images/route.ts`: `auth()` → 401; `parseId` → 400; позиция не найдена → 404; файлы `formData.getAll("colors")` (только `File` с `size > 0`), пусто → 400 `"Выберите хотя бы один файл цвета"`; `validateImageFile` на каждый → 400 с его сообщением **до** сохранения любого файла; `sortOrder` от `_max + 1`; создание в `$transaction`.
`colors/[colorId]/route.ts` DELETE — по образцу `images/[imageId]/route.ts`, но **без** запрета удалять последний и без пересчёта обложки: найти строку по `id` + `catalogItemId` (нет → 404), `deleteUploadedImageIfLocal(row.url)`, удалить строку.

- [ ] **Step 4: Создание и удаление позиции**

`POST /api/catalog-items`: необязательные файлы `formData.getAll("colors")` — валидировать вместе с фото до сохранения, сохранить, создать `colors: { create: urls.map((url, sortOrder) => ({ url, sortOrder })) }`. `DELETE /api/catalog-items/[id]`: `include: { images: true, colors: true }` и `deleteUploadedImageIfLocal` для каждого `color.url`.

- [ ] **Step 5: Проверить загрузку и валидацию**

`curl -s -o /dev/null -w '%{http_code}' -X POST localhost:3000/api/catalog-items/1/colors` → `401`.
Из залогиненной вкладки, `FormData` с `colors`:
- PNG-картинка → 200, `colors.length` вырос на 1, файл `public/uploads/<имя из url>` существует;
- текстовый файл `new File(["x"], "a.txt", {type:"text/plain"})` → 400 `"Допустимы только JPEG, PNG, WebP, GIF"`, `ls public/uploads | wc -l` не изменился;
- PNG + текстовый файл в одном запросе → 400, ни один файл не сохранён.

- [ ] **Step 6: Проверить удаление**

`DELETE .../colors/<id>` единственного цвета → 200, `colors` пустой, файл удалён с диска. Создать позицию с фото и двумя цветами через `POST /api/catalog-items`, удалить её `DELETE /api/catalog-items/<id>` → файлы и фото, и цветов исчезли из `public/uploads`; `SELECT count(*) FROM catalog_item_color WHERE "catalogItemId" = <id>` → 0.

- [ ] **Step 7: typecheck, lint, коммит**

Run: `pnpm typecheck && pnpm lint` → без ошибок.

```bash
git add prisma lib/catalog-item-include.ts app/api/catalog-items
git commit -m "feat: модель и API цветов позиции"
```

---

### Task 3: Цвета в админке

**Files:**
- Modify: `app/admin/(dashboard)/types.ts`
- Modify: `app/admin/(dashboard)/items/page.tsx`

**Interfaces:**
- Consumes: роуты и поле `colors` из Task 2.
- Produces: тип `CatalogItemColor = { id: number; catalogItemId: number; url: string; sortOrder: number }`, `CatalogItem.colors?: CatalogItemColor[]`.

- [ ] **Step 1: Ряд «Цвета» в строке позиции**

В левой колонке строки, под кнопкой «+ фото»: подпись «Цвета» (`text-xs text-muted-foreground`), список превью `size-7 rounded object-cover ring-1 ring-border` с кнопкой × (как у фото, `title="Удалить цвет"`), кнопка-label «+ цвет» с скрытым `<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif">`. Функции `addColorsToItem(itemId: number, fileList: FileList | null)` и `deleteItemColor(itemId: number, colorId: number)` — по образцу `addPhotosToItem` / `deleteItemImage`, ошибки — в общий `message`. Нет цветов — только подпись и «+ цвет».

- [ ] **Step 2: Поле «Цвета» в форме создания**

Состояние `colorFiles: File[]`; необязательный `<input type="file" multiple>` с подписью «Цвета (необязательно)» после «Изображения»; в `handleSubmit` каждый файл — `formData.append("colors", f)`; сброс после успеха.

- [ ] **Step 3: Проверить в браузере**

В `/admin/items`: добавить два цвета позиции → появились два превью; удалить один → остался один; удалить последний → ряд пуст, ошибки нет. Создать позицию с фото и цветом через форму → в списке у неё один цвет. Ошибка сервера при загрузке цвета показывается красным в общем сообщении (валидация проверена в Task 2, шаг 5).

- [ ] **Step 4: typecheck, lint, коммит**

Run: `pnpm typecheck && pnpm lint` → без ошибок.

```bash
git add "app/admin/(dashboard)/types.ts" "app/admin/(dashboard)/items/page.tsx"
git commit -m "feat: цвета позиции в админке"
```

---

### Task 4: Образцы на странице товара

**Files:**
- Create: `components/catalog-item-colors.tsx`
- Modify: `app/catalog/[id]/page.tsx` (`getItem` include, правая колонка ~строки 1190–1193)

**Interfaces:**
- Consumes: связь `CatalogItem.colors` из Task 2.
- Produces: `export function CatalogItemColors({ urls }: { urls: string[] })` — серверный компонент; при `urls.length === 0` возвращает `null`.

- [ ] **Step 1: Компонент**

Разметка: `<div className="mt-4">`, `<p>` «Цвета» (`mb-2 text-sm font-medium text-foreground`), `<ul aria-label="Доступные цвета" className="grid grid-cols-6 gap-1.5 sm:gap-2">`, в `<li className="aspect-square min-w-0">` — `<img alt="" loading="lazy" decoding="async" className="h-full w-full rounded-md object-cover ring-1 ring-border">`. Не кнопки, без обработчиков.

- [ ] **Step 2: Подключить на странице**

В `getItem` добавить `colors: { orderBy: { sortOrder: "asc" } }`. Вставить `<CatalogItemColors urls={item.colors.map((c) => c.url)} />` между `CatalogItemGallery` и `ProductContactButton`. `galleryUrls`, OG-картинки и JSON-LD по-прежнему строятся только из `item.images` / `item.image`.

- [ ] **Step 3: Проверить в браузере**

- Позиция с 2 фото и 3 цветами: под миниатюрами галереи — «Цвета» и 3 квадрата; клик по образцу не меняет главное фото; в галерее 2 миниатюры.
- `curl -s localhost:3000/catalog/<id>-<slug> | grep -o 'og:image" content="[^"]*'` — только URL фото, ни одного URL цвета.
- Удалить фото этой позиции до одного → карточка на главной показывает оставшееся фото, не образец.
- Позиция без цветов: на странице нет текста «Цвета» (`get_page_text` / `grep -c 'Доступные цвета'` → 0).

- [ ] **Step 4: typecheck, lint, коммит**

Run: `pnpm typecheck && pnpm lint` → без ошибок.

```bash
git add components/catalog-item-colors.tsx app/catalog/[id]/page.tsx
git commit -m "feat: образцы цветов под галереей на странице товара"
```

---

### Task 5: Фото позиций без обрезки

**Files:**
- Modify: `components/catalog-grid.tsx:37`
- Modify: `components/catalog-item-gallery.tsx:32,48-56`
- Modify: `app/admin/(dashboard)/items/page.tsx` (превью обложки `size-10` и миниатюры фото `size-7`)

**Interfaces:** нет.

- [ ] **Step 1: Заменить `object-cover` на `object-contain`**

Карточка каталога и главное фото галереи — фон `bg-muted` у контейнера уже есть. Кнопкам-миниатюрам галереи и превью фото в админке добавить `bg-muted`. Образцы цветов (Task 3–4), логотип в шапке и в «Данных компании» не трогать.

- [ ] **Step 2: Проверить в браузере**

На главной и странице товара фото с непропорциональной стороной (например, горизонтальное) видно целиком, по краям — серый фон в светлой и тёмной теме; миниатюры галереи тоже вписаны. `grep -n "object-cover" components/catalog-grid.tsx components/catalog-item-gallery.tsx` → пусто.

- [ ] **Step 3: typecheck, lint, коммит**

Run: `pnpm typecheck && pnpm lint` → без ошибок.

```bash
git add components/catalog-grid.tsx components/catalog-item-gallery.tsx "app/admin/(dashboard)/items/page.tsx"
git commit -m "feat: фото позиций вписываются целиком, без обрезки"
```

---

## Проверка целиком перед PR

- [ ] `pnpm typecheck && pnpm lint && pnpm build` — без ошибок.
- [ ] Пройти Review Focus 1–5 на одном прогоне `pnpm dev`.
- [ ] Скриншоты страницы товара (с цветами) и главной в светлой и тёмной теме, мобильная ширина 375px — сетка образцов не вылезает за колонку.
