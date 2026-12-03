/**
 * JavaScript-цели Яндекс.Метрики. Номер счётчика кладёт в window сниппет из
 * components/yandex-metrika.tsx — переменная YANDEX_METRIKA_ID серверная,
 * клиентский код её не видит. Без счётчика (dev, не задан ID) вызов — no-op.
 *
 * Идентификаторы целей должны совпадать с целями типа «JavaScript-событие»
 * в интерфейсе Метрики, иначе Метрика их не засчитает.
 */
export const METRIKA_GOALS = {
  /** Посетитель открыл форму «Связаться с нами» (любая кнопка). */
  contactOpen: "contact_open",
  /** Заявка принята сервером: письмо ушло или заявка сохранена в БД. */
  leadSent: "lead_sent",
} as const;

type MetrikaGoal = (typeof METRIKA_GOALS)[keyof typeof METRIKA_GOALS];

type MetrikaWindow = Window & {
  ym?: (id: number, method: "reachGoal", goal: string, params?: Record<string, unknown>) => void;
  __ymCounterId?: number;
};

export function reachGoal(goal: MetrikaGoal, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") {
    return;
  }
  const w = window as MetrikaWindow;
  if (!w.__ymCounterId || typeof w.ym !== "function") {
    return;
  }
  try {
    w.ym(w.__ymCounterId, "reachGoal", goal, params);
  } catch {
    // аналитика не должна ломать форму заявки
  }
}
