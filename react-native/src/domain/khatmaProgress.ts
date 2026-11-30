import pageCounts from '../content/generated/hafs-kfqc-page-counts.json';
import { verseCounts } from './quran';

/** Inclusive ayah range inside one surah: [first, last]. */
export type AyahRange = [number, number];
export type AyahPosition = { surah: number; ayah: number };

/**
 * Manually entered khatma progress. Unlike a microphone-driven tracker the
 * reader records which ayahs they read; everything else is derived.
 */
export type KhatmaProgress = {
  /** Read ayahs per surah number, as sorted, merged inclusive ranges. */
  read: Record<string, AyahRange[]>;
  completions: number;
  /** The last ayah the reader said they reached; "continue reading" follows it. */
  last: AyahPosition | null;
  updatedAt: number;
};

export const defaultKhatmaProgress: KhatmaProgress = {
  read: {},
  completions: 0,
  last: null,
  updatedAt: 0,
};

export const KHATMA_TOTAL_PAGES = 604;
const TOTAL_AYAHS = 6236;

export const surahAyahCount = (surah: number): number => verseCounts[surah - 1] ?? 0;
const validSurah = (surah: number) => Number.isInteger(surah) && surah >= 1 && surah <= 114;

/** Global ayah index (0-based) of the first ayah of each surah. */
const surahOffsets: number[] = (() => {
  const offsets: number[] = [];
  let sum = 0;
  for (const count of verseCounts) {
    offsets.push(sum);
    sum += count;
  }
  return offsets;
})();

/** Madani (KFQC Hafs) page of every ayah by global index, and ayahs per page. */
const ayahsPerPage: readonly number[] = (pageCounts as { counts: number[] }).counts;
const pageOfGlobalAyah: Uint16Array = (() => {
  const pages = new Uint16Array(TOTAL_AYAHS);
  let index = 0;
  ayahsPerPage.forEach((count, page) => {
    for (let i = 0; i < count && index < TOTAL_AYAHS; i++) pages[index++] = page + 1;
  });
  return pages;
})();

export function ayahPage(surah: number, ayah: number): number {
  if (!validSurah(surah)) return 1;
  const clamped = Math.min(Math.max(1, ayah), surahAyahCount(surah));
  return pageOfGlobalAyah[surahOffsets[surah - 1]! + clamped - 1] ?? 1;
}

/** Sort, clamp to 1..max and merge overlapping or touching ranges. */
export function normalizeRanges(ranges: readonly AyahRange[], max: number): AyahRange[] {
  const clean = ranges
    .map(([a, b]) => [Math.min(a, b), Math.max(a, b)] as AyahRange)
    .filter(([a, b]) => Number.isInteger(a) && Number.isInteger(b) && b >= 1 && a <= max)
    .map(([a, b]) => [Math.max(1, a), Math.min(max, b)] as AyahRange)
    .sort((x, y) => x[0] - y[0]);
  const merged: AyahRange[] = [];
  for (const range of clean) {
    const previous = merged[merged.length - 1];
    if (previous && range[0] <= previous[1] + 1) previous[1] = Math.max(previous[1], range[1]);
    else merged.push([range[0], range[1]]);
  }
  return merged;
}

/** Ranges of 1..max not covered by `ranges`. */
export function complementRanges(ranges: readonly AyahRange[], max: number): AyahRange[] {
  const remaining: AyahRange[] = [];
  let next = 1;
  for (const [a, b] of normalizeRanges(ranges, max)) {
    if (a > next) remaining.push([next, a - 1]);
    next = b + 1;
  }
  if (next <= max) remaining.push([next, max]);
  return remaining;
}

export function subtractRanges(
  ranges: readonly AyahRange[],
  removed: readonly AyahRange[],
  max: number,
): AyahRange[] {
  const keep = complementRanges(removed, max);
  const result: AyahRange[] = [];
  for (const [a, b] of normalizeRanges(ranges, max))
    for (const [c, d] of keep) {
      const start = Math.max(a, c);
      const end = Math.min(b, d);
      if (start <= end) result.push([start, end]);
    }
  return normalizeRanges(result, max);
}

const rangeLength = (ranges: readonly AyahRange[]) =>
  ranges.reduce((sum, [a, b]) => sum + b - a + 1, 0);

/** "137-202, 204-227" style text, as shown under each surah. */
export function formatRanges(ranges: readonly AyahRange[]): string {
  return ranges.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
}

/**
 * Parse "5", "1-50", "137-202, 204-227" (also with – or spaces). Returns null
 * when the text is empty or any part is outside 1..max.
 */
export function parseAyahRanges(text: string, max: number): AyahRange[] | null {
  const parts = text
    .replace(/[–—~]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .split(/[,;\s]+/)
    .filter(Boolean);
  if (!parts.length) return null;
  const ranges: AyahRange[] = [];
  for (const part of parts) {
    const match = /^(\d{1,3})(?:-(\d{1,3}))?$/.exec(part);
    if (!match) return null;
    const a = Number(match[1]);
    const b = match[2] === undefined ? a : Number(match[2]);
    if (a < 1 || b < 1 || a > max || b > max) return null;
    ranges.push([Math.min(a, b), Math.max(a, b)]);
  }
  return normalizeRanges(ranges, max);
}

function withSurah(
  progress: KhatmaProgress,
  surah: number,
  ranges: AyahRange[],
  now: number,
  last: AyahPosition | null = progress.last,
): KhatmaProgress {
  const read = { ...progress.read };
  if (ranges.length) read[String(surah)] = ranges;
  else delete read[String(surah)];
  return { ...progress, read, last, updatedAt: now };
}

export function surahRanges(progress: KhatmaProgress, surah: number): AyahRange[] {
  return normalizeRanges(progress.read[String(surah)] ?? [], surahAyahCount(surah));
}

export function markAyahsRead(
  progress: KhatmaProgress,
  surah: number,
  ranges: readonly AyahRange[],
  now: number,
): KhatmaProgress {
  if (!validSurah(surah) || !ranges.length) return progress;
  const max = surahAyahCount(surah);
  const added = normalizeRanges(ranges, max);
  const end = added[added.length - 1];
  return withSurah(
    progress,
    surah,
    normalizeRanges([...surahRanges(progress, surah), ...added], max),
    now,
    end ? { surah, ayah: end[1] } : progress.last,
  );
}

export function markAyahsUnread(
  progress: KhatmaProgress,
  surah: number,
  ranges: readonly AyahRange[],
  now: number,
): KhatmaProgress {
  if (!validSurah(surah) || !ranges.length) return progress;
  const max = surahAyahCount(surah);
  return withSurah(progress, surah, subtractRanges(surahRanges(progress, surah), ranges, max), now);
}

/**
 * "I read up to here": marks everything from `from` (inclusive) to `to`
 * (inclusive), across surah boundaries, as read.
 */
export function markReadBetween(
  progress: KhatmaProgress,
  from: AyahPosition,
  to: AyahPosition,
  now: number,
): KhatmaProgress {
  if (!validSurah(from.surah) || !validSurah(to.surah)) return progress;
  const start = globalIndex(from);
  const end = globalIndex(to);
  if (end < start) return progress;
  let next = progress;
  for (let surah = from.surah; surah <= to.surah; surah++) {
    const first = surah === from.surah ? from.ayah : 1;
    const last = surah === to.surah ? to.ayah : surahAyahCount(surah);
    next = markAyahsRead(next, surah, [[first, last]], now);
  }
  return { ...next, last: { surah: to.surah, ayah: clampAyah(to) } };
}

const clampAyah = ({ surah, ayah }: AyahPosition) =>
  Math.min(Math.max(1, ayah), surahAyahCount(surah));
const globalIndex = (position: AyahPosition) =>
  surahOffsets[position.surah - 1]! + clampAyah(position) - 1;

export function clearSurah(progress: KhatmaProgress, surah: number, now: number): KhatmaProgress {
  return withSurah(progress, surah, [], now);
}

/** Count the finished khatma and start a fresh one. */
export function completeKhatma(progress: KhatmaProgress, now: number): KhatmaProgress {
  return { read: {}, completions: progress.completions + 1, last: null, updatedAt: now };
}

export function resetKhatma(progress: KhatmaProgress, now: number): KhatmaProgress {
  return { ...progress, read: {}, last: null, updatedAt: now };
}

export type SurahCompletion = {
  surah: number;
  total: number;
  read: number;
  fraction: number;
  readRanges: AyahRange[];
  remaining: AyahRange[];
};

export function surahCompletion(progress: KhatmaProgress, surah: number): SurahCompletion {
  const total = surahAyahCount(surah);
  const readRanges = surahRanges(progress, surah);
  const read = rangeLength(readRanges);
  return {
    surah,
    total,
    read,
    fraction: total ? read / total : 0,
    readRanges,
    remaining: complementRanges(readRanges, total),
  };
}

/** Whole-percent value that only reaches 100 when everything is read. */
export const completionPercent = (fraction: number): number =>
  fraction >= 1 ? 100 : Math.min(99, Math.floor(fraction * 100));

export type KhatmaOverview = {
  fraction: number;
  totalPages: number;
  remainingPages: number;
  completions: number;
  readAyahs: number;
  continueAt: (AyahPosition & { page: number }) | null;
};

export function khatmaOverview(progress: KhatmaProgress): KhatmaOverview {
  // Each page counts for one; a partly read page counts by the share of its ayahs read.
  const readOnPage = new Array<number>(KHATMA_TOTAL_PAGES).fill(0);
  let readAyahs = 0;
  for (let surah = 1; surah <= 114; surah++)
    for (const [a, b] of surahRanges(progress, surah))
      for (let ayah = a; ayah <= b; ayah++) {
        readOnPage[ayahPage(surah, ayah) - 1]! += 1;
        readAyahs += 1;
      }
  const readPages = readOnPage.reduce(
    (sum, count, page) => sum + Math.min(1, count / (ayahsPerPage[page] || 1)),
    0,
  );
  const complete = readAyahs >= TOTAL_AYAHS;
  const fraction = complete ? 1 : Math.min(readPages / KHATMA_TOTAL_PAGES, 0.9999);
  return {
    fraction,
    totalPages: KHATMA_TOTAL_PAGES,
    remainingPages: complete ? 0 : Math.max(1, Math.round(KHATMA_TOTAL_PAGES - readPages)),
    completions: progress.completions,
    readAyahs,
    continueAt: complete ? null : continuePosition(progress),
  };
}

/** First unread ayah after the last recorded position, wrapping to the start. */
export function continuePosition(
  progress: KhatmaProgress,
): (AyahPosition & { page: number }) | null {
  const start = progress.last ? progress.last : { surah: 1, ayah: 0 };
  const pass = (fromSurah: number, fromAyah: number, toSurah: number) => {
    for (let surah = fromSurah; surah <= toSurah; surah++) {
      const after = surah === fromSurah ? fromAyah : 0;
      const gap = complementRanges(surahRanges(progress, surah), surahAyahCount(surah)).find(
        ([, b]) => b > after,
      );
      if (gap) {
        const ayah = Math.max(gap[0], after + 1);
        return { surah, ayah, page: ayahPage(surah, ayah) };
      }
    }
    return null;
  };
  return pass(start.surah, start.ayah, 114) ?? pass(1, 0, start.surah);
}

/** Stored-shape guard used when loading saved data. */
export function isKhatmaProgress(value: unknown): value is KhatmaProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  const last = row.last as Record<string, unknown> | null;
  return (
    typeof row.completions === 'number' &&
    typeof row.updatedAt === 'number' &&
    (last === null ||
      (typeof last === 'object' &&
        typeof last.surah === 'number' &&
        typeof last.ayah === 'number')) &&
    !!row.read &&
    typeof row.read === 'object' &&
    Object.values(row.read as Record<string, unknown>).every(
      (ranges) =>
        Array.isArray(ranges) &&
        ranges.every(
          (range) =>
            Array.isArray(range) &&
            range.length === 2 &&
            range.every((n) => typeof n === 'number' && Number.isFinite(n)),
        ),
    )
  );
}
