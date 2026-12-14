"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Образцы цвета/покрытия под галереей на странице товара. Только для информации:
 * это не выбор варианта, на заявку не влияет. Сетка та же, что у миниатюр
 * галереи, чтобы ряды стояли ровно друг под другом.
 *
 * По нажатию открывается окно с увеличенным образцом: в маленьком квадрате
 * фактуру почти не видно. В окне можно листать стрелками, лентой и ← / →.
 * Окно — нативный <dialog> со стилями формы заявки (.contact-dialog).
 */
export function CatalogItemColors({ urls }: { urls: string[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const count = urls.length;

  const open = useCallback((index: number) => {
    setActive(index);
    dialogRef.current?.showModal();
  }, []);

  const step = useCallback(
    (delta: number) => setActive((i) => (i + delta + count) % count),
    [count],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // Клик по фону (сам <dialog>, а не его содержимое) закрывает окно
    const onClick = (e: MouseEvent) => {
      if (e.target === dialog) dialog.close();
    };
    dialog.addEventListener("click", onClick);
    return () => dialog.removeEventListener("click", onClick);
  }, []);

  if (count === 0) {
    return null;
  }

  const current = urls[Math.min(active, count - 1)];

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-medium text-foreground">Цвета</p>
      <ul aria-label="Доступные цвета" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {urls.map((url, i) => (
          <li key={`${url}-${i}`} className="aspect-square min-w-0">
            <button
              type="button"
              onClick={() => open(i)}
              aria-label={`Увеличить цвет ${i + 1} из ${count}`}
              className="block h-full w-full cursor-zoom-in overflow-hidden rounded-md ring-1 ring-border transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */}
              <img
                src={url}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label="Цвета"
        className="contact-dialog rounded-2xl border-border bg-surface text-foreground"
        onKeyDown={(e) => {
          if (count < 2) return;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            step(-1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            step(1);
          }
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
          <p className="text-sm font-medium" aria-live="polite">
            Цвет {Math.min(active, count - 1) + 1} из {count}
          </p>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        <div className="relative px-4">
          <div className="aspect-square w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border">
            {current ? (
              /* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */
              <img src={current} alt="" className="h-full w-full object-contain" />
            ) : null}
          </div>
          {count > 1 ? (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Предыдущий цвет"
                className="absolute left-6 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-lg text-foreground shadow ring-1 ring-border hover:bg-muted"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Следующий цвет"
                className="absolute right-6 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-lg text-foreground shadow ring-1 ring-border hover:bg-muted"
              >
                ›
              </button>
            </>
          ) : null}
        </div>

        {count > 1 ? (
          <ul className="flex flex-wrap justify-center gap-2 px-4 pb-4 pt-3">
            {urls.map((url, i) => (
              <li key={`${url}-${i}`}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Цвет ${i + 1}`}
                  aria-current={i === active ? "true" : undefined}
                  className={`block size-11 overflow-hidden rounded-md ${
                    i === active
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-surface"
                      : "opacity-80 ring-1 ring-border hover:opacity-100"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="pb-4" />
        )}
      </dialog>
    </div>
  );
}
