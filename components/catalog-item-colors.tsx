/**
 * Образцы цвета/покрытия под галереей на странице товара. Только для информации:
 * это не кнопки и не выбор варианта, клик ничего не делает. Сетка та же, что у
 * миниатюр галереи, чтобы ряды стояли ровно друг под другом.
 */
export function CatalogItemColors({ urls }: { urls: string[] }) {
  if (urls.length === 0) {
    return null;
  }

  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-medium text-foreground">Цвета</p>
      <ul aria-label="Доступные цвета" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {urls.map((url, i) => (
          <li key={`${url}-${i}`} className="aspect-square min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- native img per project preference */}
            <img
              src={url}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full rounded-md object-cover ring-1 ring-border"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
