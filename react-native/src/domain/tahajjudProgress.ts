import { checklistRange, decodeChecklistState, versePoint } from './checklist';
import {
  normalizeRanges,
  surahAyahCount,
  type AyahRange,
  type KhatmaProgress,
} from './khatmaProgress';

/** The two independent manual trackers that share the khatma page and domain logic. */
export type ProgressTrack = 'khatma' | 'tahajjud';

/**
 * Convert the old tahajjud checklist (ticked verse indexes plus a saved stop)
 * into khatma-style progress, so nothing a reader already ticked is lost.
 * Returns null when the checklist holds nothing worth carrying over.
 */
export function progressFromChecklist(value: unknown, now: number): KhatmaProgress | null {
  const checklist = decodeChecklistState(value);
  if (!checklist.coverage.length && !checklist.position) return null;
  const bySurah = new Map<number, AyahRange[]>();
  for (const index of [...checklist.coverage].sort((a, b) => a - b)) {
    const { surah, ayah } = versePoint(index);
    const ranges = bySurah.get(surah) ?? [];
    const last = ranges[ranges.length - 1];
    if (last && last[1] + 1 === ayah) last[1] = ayah;
    else ranges.push([ayah, ayah]);
    bySurah.set(surah, ranges);
  }
  const read: Record<string, AyahRange[]> = {};
  for (const [surah, ranges] of bySurah)
    read[String(surah)] = normalizeRanges(ranges, surahAyahCount(surah));
  return {
    read,
    completions: 0,
    last: checklist.position ? versePoint(checklistRange(checklist.position)[1] - 1) : null,
    updatedAt: now,
  };
}
