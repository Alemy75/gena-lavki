"use client";

import { useCallback, useEffect, useState } from "react";
import type { CatalogItem, CatalogItemImage, Category } from "../types";
import { MarkdownEditor } from "@/components/markdown-editor";

function sortedImages(item: CatalogItem): CatalogItemImage[] {
  const list = item.images;
  if (!list || list.length === 0) {
    return [];
  }
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder);
}

function coverUrl(item: CatalogItem): string {
  const imgs = sortedImages(item);
  return imgs[0]?.url ?? item.image;
}

export default function AdminItemsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [specs, setSpecs] = useState("");
  const [itemCategoryId, setItemCategoryId] = useState<string>("");
  const [files, setFiles] = useState<File[]>([]);
  const [colorFiles, setColorFiles] = useState<File[]>([]);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingDesc, setEditingDesc] = useState("");
  const [editingSpecs, setEditingSpecs] = useState("");
  const [savingDesc, setSavingDesc] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(
    null,
  );

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/categories");
      if (!res.ok) {
        throw new Error("Не удалось загрузить категории");
      }
      const data = (await res.json()) as Category[];
      setCategories(data);
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Ошибка категорий",
      });
    }
  }, []);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/catalog-items");
      if (!res.ok) {
        throw new Error("Не удалось загрузить список");
      }
      const data = (await res.json()) as CatalogItem[];
      setItems(data);
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Ошибка загрузки",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
    void loadItems();
  }, [loadCategories, loadItems]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // currentTarget обнуляется после await — запоминаем форму сразу
    const form = e.currentTarget;
    setMessage(null);
    if (files.length === 0) {
      setMessage({ type: "err", text: "Выберите хотя бы одно изображение" });
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("description", description.trim());
      formData.append("specs", specs.trim());
      for (const f of files) {
        formData.append("images", f);
      }
      for (const f of colorFiles) {
        formData.append("colors", f);
      }
      if (itemCategoryId !== "") {
        formData.append("categoryId", itemCategoryId);
      }
      const res = await fetch("/api/catalog-items", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      setName("");
      setDescription("");
      setSpecs("");
      setItemCategoryId("");
      setFiles([]);
      setColorFiles([]);
      // Файловые инпуты неконтролируемые: без reset они продолжают показывать
      // выбранные файлы, и следующая позиция молча создаётся без цветов
      form.reset();
      setMessage({ type: "ok", text: "Позиция добавлена" });
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Ошибка сохранения",
      });
    } finally {
      setSaving(false);
    }
  }

  async function addPhotosToItem(itemId: number, fileList: FileList | null) {
    if (!fileList?.length) {
      return;
    }
    setMessage(null);
    try {
      const formData = new FormData();
      for (const f of Array.from(fileList)) {
        formData.append("images", f);
      }
      const res = await fetch(`/api/catalog-items/${itemId}/images`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось добавить фото",
      });
    }
  }

  async function deleteItemImage(itemId: number, imageId: number) {
    setMessage(null);
    try {
      const res = await fetch(`/api/catalog-items/${itemId}/images/${imageId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось удалить фото",
      });
    }
  }

  async function addColorsToItem(itemId: number, fileList: FileList | null) {
    if (!fileList?.length) {
      return;
    }
    setMessage(null);
    try {
      const formData = new FormData();
      for (const f of Array.from(fileList)) {
        formData.append("colors", f);
      }
      const res = await fetch(`/api/catalog-items/${itemId}/colors`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось добавить цвет",
      });
    }
  }

  async function deleteItemColor(itemId: number, colorId: number) {
    setMessage(null);
    try {
      const res = await fetch(`/api/catalog-items/${itemId}/colors/${colorId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось удалить цвет",
      });
    }
  }

  async function deleteItem(itemId: number, itemName: string) {
    if (!window.confirm(`Удалить «${itemName}»? Действие необратимо.`)) {
      return;
    }
    setMessage(null);
    try {
      const res = await fetch(`/api/catalog-items/${itemId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      if (editingId === itemId) {
        setEditingId(null);
        setEditingName("");
        setEditingDesc("");
        setEditingSpecs("");
      }
      setMessage({ type: "ok", text: "Позиция удалена" });
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось удалить",
      });
    }
  }

  async function saveItemContent(itemId: number) {
    setMessage(null);
    setSavingDesc(true);
    // Название шлём, только если его поменяли: у старых позиций оно может быть
    // длиннее нынешнего лимита, и тогда не сохранилось бы даже описание
    const original = items.find((i) => i.id === itemId)?.name;
    const nameChanged = editingName.trim() !== original;
    try {
      const res = await fetch(`/api/catalog-items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...(nameChanged ? { name: editingName } : {}),
          description: editingDesc,
          specs: editingSpecs,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      setEditingId(null);
      setEditingName("");
      setEditingDesc("");
      setEditingSpecs("");
      setMessage({ type: "ok", text: "Сохранено" });
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось сохранить",
      });
    } finally {
      setSavingDesc(false);
    }
  }

  async function patchItemCategory(itemId: number, categoryId: string) {
    setMessage(null);
    try {
      const body =
        categoryId === ""
          ? { categoryId: null }
          : { categoryId: Number.parseInt(categoryId, 10) };
      const res = await fetch(`/api/catalog-items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? res.statusText);
      }
      await loadItems();
    } catch (e) {
      setMessage({
        type: "err",
        text: e instanceof Error ? e.message : "Не удалось сменить категорию",
      });
    }
  }

  return (
    <div>
      <h2 className="mb-2 text-lg font-medium text-foreground">Позиции</h2>
      <p className="mb-6 text-sm text-muted-foreground">
        Добавление: название, описание (необязательно), категория (необязательно) и одно или несколько
        изображений (до 5 МБ каждое, JPEG/PNG/WebP/GIF). Первое фото — обложка в списке.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mb-10 space-y-4 rounded-2xl border border-border bg-surface p-6 dark:shadow-sm"
      >
        <div>
          <label htmlFor="item-name" className="mb-1 block text-sm font-medium">
            Название
          </label>
          <input
            id="item-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border border-input-border bg-input px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="item-description" className="mb-1 block text-sm font-medium">
            Описание
          </label>
          <MarkdownEditor id="item-description" value={description} onChange={setDescription} />
        </div>
        <div>
          <label htmlFor="item-specs" className="mb-1 block text-sm font-medium">
            Характеристики
          </label>
          <MarkdownEditor id="item-specs" value={specs} onChange={setSpecs} />
        </div>
        <div>
          <label htmlFor="item-category" className="mb-1 block text-sm font-medium">
            Категория
          </label>
          <select
            id="item-category"
            value={itemCategoryId}
            onChange={(e) => setItemCategoryId(e.target.value)}
            className="select-caret w-full rounded-lg border border-input-border bg-input py-2 pl-3 text-sm"
          >
            <option value="">Без категории</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="item-image" className="mb-1 block text-sm font-medium">
            Изображения
          </label>
          <input
            id="item-image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            required
            onChange={(e) =>
              setFiles(e.target.files ? Array.from(e.target.files) : [])
            }
            className="w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-muted-strong file:px-3 file:py-1.5"
          />
        </div>
        <div>
          <label htmlFor="item-colors" className="mb-1 block text-sm font-medium">
            Цвета (необязательно)
          </label>
          <input
            id="item-colors"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(e) =>
              setColorFiles(e.target.files ? Array.from(e.target.files) : [])
            }
            className="w-full text-sm file:mr-3 file:rounded file:border-0 file:bg-muted-strong file:px-3 file:py-1.5"
          />
        </div>
        {message ? (
          <p
            className={
              message.type === "ok"
                ? "text-sm text-success"
                : "text-sm text-danger"
            }
            role="alert"
          >
            {message.text}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? "Сохранение…" : "Добавить"}
        </button>
      </form>

      <section>
        <h3 className="mb-3 flex flex-wrap items-center gap-2 text-base font-medium text-foreground">
          <span>Текущие позиции</span>
          <span className="text-muted-foreground">
            ({loading ? "…" : items.length})
          </span>
        </h3>
        {loading ? (
          <p className="text-sm text-muted-foreground">Загрузка списка…</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {items.map((item) => {
              const imgs = sortedImages(item);
              return (
              <li
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3 text-sm first:rounded-t-xl last:rounded-b-xl"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex shrink-0 flex-col gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverUrl(item)}
                    alt=""
                    className="size-10 rounded bg-muted object-contain"
                  />
                  {imgs.length > 1 ? (
                    <ul className="flex max-w-[140px] flex-wrap gap-1">
                      {imgs.map((im) => (
                        <li key={im.id} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={im.url}
                            alt=""
                            className="size-7 rounded bg-muted object-contain ring-1 ring-border"
                          />
                          <button
                            type="button"
                            title="Удалить фото"
                            onClick={() => void deleteItemImage(item.id, im.id)}
                            className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold leading-none text-primary-foreground dark:shadow disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <label className="inline-flex w-fit cursor-pointer items-center rounded-lg border border-input-border px-2 py-1 text-xs font-medium text-foreground-soft hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
                    + фото
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void addPhotosToItem(item.id, e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <p className="mt-1 text-xs text-muted-foreground">Цвета</p>
                  {item.colors && item.colors.length > 0 ? (
                    <ul className="flex max-w-[140px] flex-wrap gap-1">
                      {item.colors.map((c, i) => (
                        <li key={c.id} className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */}
                          <img
                            src={c.url}
                            alt=""
                            className="size-7 rounded object-cover ring-1 ring-border"
                          />
                          <button
                            type="button"
                            title="Удалить цвет"
                            aria-label={`Удалить цвет ${i + 1}`}
                            onClick={() => void deleteItemColor(item.id, c.id)}
                            className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-danger text-[10px] font-bold leading-none text-primary-foreground dark:shadow"
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <label className="inline-flex w-fit cursor-pointer items-center rounded-lg border border-input-border px-2 py-1 text-xs font-medium text-foreground-soft hover:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
                    + цвет
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        void addColorsToItem(item.id, e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{item.name}</span>
                  {item.description.trim() ? (
                    <span className="mt-0.5 line-clamp-2 block text-xs font-normal text-muted-foreground">
                      {item.description}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(editingId === item.id ? null : item.id);
                      setEditingName(item.name);
                      setEditingDesc(item.description);
                      setEditingSpecs(item.specs ?? "");
                    }}
                    className="mt-1.5 rounded-lg border border-input-border px-2 py-1 text-xs font-medium text-foreground-soft hover:bg-muted"
                  >
                    {editingId === item.id ? "Свернуть" : "Редактировать"}
                  </button>
                </span>
                <div className="flex shrink-0 items-center gap-2 sm:w-56 sm:self-center">
                  <label htmlFor={`cat-${item.id}`} className="sr-only">
                    Категория для {item.name}
                  </label>
                  <select
                    id={`cat-${item.id}`}
                    value={item.categoryId === null ? "" : String(item.categoryId)}
                    onChange={(e) => void patchItemCategory(item.id, e.target.value)}
                    className="select-caret w-full rounded-lg border border-input-border bg-input py-1.5 pl-2 text-xs"
                  >
                    <option value="">Без категории</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex shrink-0 items-center gap-3 self-center">
                  <button
                    type="button"
                    onClick={() => void deleteItem(item.id, item.name)}
                    className="rounded-lg border border-danger-border px-2 py-1 text-xs font-medium text-danger hover:bg-danger-surface"
                  >
                    Удалить
                  </button>
                  <span className="text-muted-foreground">#{item.id}</span>
                </div>
                </div>
                {editingId === item.id ? (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={`edit-name-${item.id}`}
                        className="mb-1 block text-xs font-medium text-muted-foreground"
                      >
                        Название
                      </label>
                      <input
                        id={`edit-name-${item.id}`}
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        maxLength={200}
                        className="w-full rounded-lg border border-input-border bg-input px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Описание</p>
                      <MarkdownEditor
                        value={editingDesc}
                        onChange={setEditingDesc}
                        rows={6}
                      />
                    </div>
                    <div>
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Характеристики</p>
                      <MarkdownEditor
                        value={editingSpecs}
                        onChange={setEditingSpecs}
                        rows={8}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={savingDesc || editingName.trim() === ""}
                        onClick={() => void saveItemContent(item.id)}
                        className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition hover:bg-primary-hover disabled:opacity-50"
                      >
                        {savingDesc ? "Сохранение…" : "Сохранить"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingName("");
                          setEditingDesc("");
                          setEditingSpecs("");
                        }}
                        className="rounded-lg border border-input-border px-3 py-1.5 text-xs font-medium text-foreground-soft hover:bg-muted"
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
