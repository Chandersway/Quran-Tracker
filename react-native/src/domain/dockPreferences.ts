export const dockDestinationIds = [
  'stats',
  'mushaf',
  'groups',
  'surah',
  'hizb',
  'juz',
  'khatma',
  'mutashabihat',
  'notes',
  'focus',
  'checklist',
  'library',
  'agenda',
  'lexicon',
  'study',
  'books',
] as const;
export type DockDestinationId = (typeof dockDestinationIds)[number];
export const defaultDockDestinations: DockDestinationId[] = ['stats', 'groups'];
/** The pre-2026-11 default pinned Mushaf next to Surah/Hizb/Juz, which open the same reader. */
const previousDefaultDockDestinations: DockDestinationId[] = ['stats', 'mushaf', 'groups'];
export const maxDockDestinations = 3;

/** Common reading indexes and khatma progress stay one tap away; custom pins and their saved limit are preserved. */
export function visibleDockDestinations(pinned: DockDestinationId[]): DockDestinationId[] {
  return [...new Set<DockDestinationId>([...pinned, 'surah', 'hizb', 'juz', 'khatma'])];
}

/** Missing or malformed preferences use defaults; an explicitly empty selection is valid. */
export function normalizeDockDestinations(value: unknown): DockDestinationId[] {
  if (!Array.isArray(value)) return [...defaultDockDestinations];
  const result: DockDestinationId[] = [];
  for (const item of value) {
    const mapped = item === 'quran' ? 'mushaf' : item;
    if (typeof mapped === 'string' && (dockDestinationIds as readonly string[]).includes(mapped)) {
      const id = mapped as DockDestinationId;
      if (!result.includes(id)) result.push(id);
      if (result.length === maxDockDestinations) break;
    }
  }
  return value.length > 0 && result.length === 0 ? [...defaultDockDestinations] : result;
}

/** Saved data still holding the untouched old default drops the duplicate Mushaf pin. */
export function migrateSavedDockDestinations(value: unknown): DockDestinationId[] {
  const normalized = normalizeDockDestinations(value);
  return normalized.length === previousDefaultDockDestinations.length &&
    normalized.every((id, index) => id === previousDefaultDockDestinations[index])
    ? [...defaultDockDestinations]
    : normalized;
}
