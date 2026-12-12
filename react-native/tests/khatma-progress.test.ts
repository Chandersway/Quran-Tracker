import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ayahPage,
  completeKhatma,
  continuePosition,
  defaultKhatmaProgress,
  formatRanges,
  isKhatmaProgress,
  khatmaOverview,
  markAyahsRead,
  markAyahsUnread,
  markReadBetween,
  parseAyahRanges,
  surahCompletion,
} from '../src/domain/khatmaProgress';
import { appReducer } from '../src/state/reducer';
import { initialState } from '../src/state/models';
import { decodeState } from '../src/state/persistence/decodeState';

const empty = defaultKhatmaProgress;

test('ayah ranges parse like "137-202, 204-227" and reject ayahs outside the surah', () => {
  assert.deepEqual(parseAyahRanges('137-202, 204-227', 227), [
    [137, 202],
    [204, 227],
  ]);
  assert.deepEqual(parseAyahRanges('5', 7), [[5, 5]]);
  assert.deepEqual(parseAyahRanges('3 – 1; 2-6', 7), [[1, 6]]);
  assert.equal(parseAyahRanges('1-8', 7), null);
  assert.equal(parseAyahRanges('abc', 7), null);
  assert.equal(parseAyahRanges('  ', 7), null);
});

test('surah completion lists remaining ayah ranges, including gaps', () => {
  let progress = markAyahsRead(empty, 26, [[1, 227]], 1);
  progress = markAyahsUnread(
    progress,
    26,
    [
      [137, 202],
      [204, 227],
    ],
    2,
  );
  const row = surahCompletion(progress, 26);
  assert.equal(row.read, 137);
  assert.equal(row.total, 227);
  assert.equal(formatRanges(row.remaining), '137-202, 204-227');
  assert.equal(Math.floor(row.fraction * 100), 60);
});

test('"read up to" fills every ayah across surah boundaries and moves continue reading', () => {
  const progress = markReadBetween(empty, { surah: 1, ayah: 1 }, { surah: 2, ayah: 5 }, 1);
  assert.equal(surahCompletion(progress, 1).read, 7);
  assert.deepEqual(surahCompletion(progress, 2).readRanges, [[1, 5]]);
  assert.deepEqual(continuePosition(progress), { surah: 2, ayah: 6, page: ayahPage(2, 6) });
});

test('continue reading skips ahead to the first gap after the last read ayah', () => {
  let progress = markAyahsRead(empty, 28, [[1, 7]], 1);
  progress = markAyahsRead(progress, 28, [[8, 21]], 2);
  progress = markAyahsUnread(progress, 28, [[8, 21]], 3);
  // Last position is 28:21, ayah 22 onward is unread.
  assert.equal(continuePosition(progress)?.ayah, 22);
});

test('overview counts pages, reaches 100% only when every ayah is read, and counts completions', () => {
  assert.equal(ayahPage(1, 1), 1);
  assert.equal(ayahPage(2, 1), 2);
  assert.equal(ayahPage(114, 6), 604);
  const start = khatmaOverview(empty);
  assert.equal(start.totalPages, 604);
  assert.equal(start.remainingPages, 604);
  assert.deepEqual(start.continueAt, { surah: 1, ayah: 1, page: 1 });
  let progress = empty;
  for (let surah = 1; surah <= 114; surah++)
    progress = markAyahsRead(progress, surah, [[1, 300]], 1);
  const done = khatmaOverview(progress);
  assert.equal(done.fraction, 1);
  assert.equal(done.remainingPages, 0);
  assert.equal(done.continueAt, null);
  const next = completeKhatma(progress, 2);
  assert.equal(next.completions, 1);
  assert.equal(khatmaOverview(next).readAyahs, 0);
  const almost = markAyahsUnread(progress, 114, [[6, 6]], 3);
  assert.ok(khatmaOverview(almost).fraction < 1);
  assert.equal(khatmaOverview(almost).remainingPages, 1);
});

test('reducer stores manual khatma progress and saved data without it still loads', () => {
  const state = appReducer(initialState, {
    type: 'khatma/read',
    track: 'khatma',
    surah: 1,
    ranges: [[1, 7]],
    now: 5,
  });
  assert.equal(surahCompletion(state.khatmaProgress, 1).read, 7);
  assert.ok(isKhatmaProgress(state.khatmaProgress));
  const restored = decodeState(JSON.stringify(state));
  assert.deepEqual(restored.khatmaProgress, state.khatmaProgress);
  const { khatmaProgress: _omit, ...older } = initialState;
  assert.deepEqual(decodeState(JSON.stringify(older)).khatmaProgress, defaultKhatmaProgress);
  assert.throws(() =>
    decodeState(JSON.stringify({ ...initialState, khatmaProgress: { read: 1 } })),
  );
});
