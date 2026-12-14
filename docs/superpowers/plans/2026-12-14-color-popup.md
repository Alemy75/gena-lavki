# Увеличенный просмотр образцов цвета — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** по нажатию на образец цвета открывается окно с увеличенным образцом и листанием (вариант B).

**Architecture:** один клиентский компонент `CatalogItemColors` с нативным `<dialog>` и классом `.contact-dialog`; страница товара не меняется (пропсы те же — `urls: string[]`).

**Tech Stack:** Next.js 16, React 19, Tailwind 4.

**Spec:** [docs/superpowers/specs/2026-12-14-color-popup-design.md](../specs/2026-12-14-color-popup-design.md)

## Global Constraints

- Тест-раннера нет; проверка — `pnpm typecheck`, `pnpm lint` и браузер против `pnpm dev`.
- Тексты интерфейса и комментарии — по-русски. Нативный `<img>` с eslint-disable, как в проекте.

## Review Focus

1. Один цвет — нет стрелок и ленты, подпись «Цвет 1 из 1». Проверка — шаг 2.
2. ← / → работают только при открытом окне, не листают галерею и не скроллят страницу. Проверка — шаг 2.
3. Клик по фону закрывает окно, клик по самому образцу — нет. Проверка — шаг 2.
4. Тёмная тема и ширина 375px: окно влезает, лента переносится. Проверка — шаг 2.

---

### Task 1: Окно с листанием

**Files:** Modify `components/catalog-item-colors.tsx`

- [ ] **Step 1:** `"use client"`; состояние `active: number | null`; квадраты — `<button>` (`cursor-zoom-in`, `hover:scale-105`, `aria-label="Увеличить цвет N из M"`); `<dialog className="contact-dialog …" aria-label="Цвета">` с подписью «Цвет N из M», крестиком, большим образцом `object-contain bg-muted`, стрелками (`aria-label` «Предыдущий цвет» / «Следующий цвет») и лентой (`aria-current` у активного) — стрелки и лента только при `urls.length > 1`; `keydown` ← / → на диалоге; клик по фону (`e.target === dialog`) закрывает.
- [ ] **Step 2:** проверить в браузере пункты Review Focus 1–4, затем `pnpm typecheck && pnpm lint`.
- [ ] **Step 3:** коммит `feat: увеличенный просмотр образцов цвета с листанием`.
