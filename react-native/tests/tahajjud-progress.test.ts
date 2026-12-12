import test from 'node:test';
import assert from 'node:assert/strict';
import { toggleCoverage, verseIndex } from '../src/domain/checklist';
import {
  continuePosition,
  defaultKhatmaProgress,
  khatmaOverview,
  surahCompletion,
} from '../src/domain/khatmaProgress';
import { progressFromChecklist } from '../src/domain/tahajjudProgress';
import { khatmaCopy } from '../src/features/planning/model/khatmaCopy';
import { initialState } from '../src/state/models';
import { decodeState } from '../src/state/persistence/decodeState';
import { hydrateState, stateStorageKey } from '../src/state/persistence/hydrateState';
import { appReducer } from '../src/state/reducer';

const checklistKey = 'wirdna:checklist:v1';

function memoryStorage(values: Record<string, string>) {
  const map = new Map(Object.entries(values));
  return {
    values: map,
    getItem: async (key: string) => map.get(key) ?? null,
    setItem: async (key: string, value: string) => void map.set(key, value),
  };
}
const noLegacy = async () => {
  throw new Error('Room must not be read');
};

test('tahajjud uses the khatma actions but keeps its own progress', () => {
  let state = appReducer(initialState, {
    type: 'khatma/readBetween',
    track: 'tahajjud',
    from: { surah: 1, ayah: 1 },
    to: { surah: 2, ayah: 10 },
    now: 1,
  });
  assert.equal(surahCompletion(state.tahajjudProgress, 1).read, 7);
  assert.deepEqual(surahCompletion(state.tahajjudProgress, 2).readRanges, [[1, 10]]);
  assert.deepEqual(state.khatmaProgress, defaultKhatmaProgress);
  assert.deepEqual(continuePosition(state.tahajjudProgress)?.ayah, 11);

  state = appReducer(state, {
    type: 'khatma/read',
    track: 'khatma',
    surah: 112,
    ranges: [[1, 4]],
    now: 2,
  });
  assert.equal(surahCompletion(state.khatmaProgress, 112).read, 4);
  assert.equal(surahCompletion(state.tahajjudProgress, 112).read, 0);

  state = appReducer(state, {
    type: 'khatma/unread',
    track: 'tahajjud',
    surah: 2,
    ranges: [[3, 4]],
    now: 3,
  });
  assert.deepEqual(surahCompletion(state.tahajjudProgress, 2).remaining[0], [3, 4]);
  state = appReducer(state, { type: 'khatma/clearSurah', track: 'tahajjud', surah: 2, now: 4 });
  assert.equal(surahCompletion(state.tahajjudProgress, 2).read, 0);
  state = appReducer(state, { type: 'khatma/complete', track: 'tahajjud', now: 5 });
  assert.equal(state.tahajjudProgress.completions, 1);
  assert.equal(state.khatmaProgress.completions, 0);
  state = appReducer(state, { type: 'khatma/reset', track: 'tahajjud', now: 6 });
  assert.equal(khatmaOverview(state.tahajjudProgress).readAyahs, 0);
  assert.equal(surahCompletion(state.khatmaProgress, 112).read, 4);
});

test('tahajjud progress is saved and older saves without it still load', () => {
  const state = appReducer(initialState, {
    type: 'khatma/read',
    track: 'tahajjud',
    surah: 36,
    ranges: [[1, 83]],
    now: 7,
  });
  assert.deepEqual(decodeState(JSON.stringify(state)).tahajjudProgress, state.tahajjudProgress);
  const { tahajjudProgress: _omit, ...older } = initialState;
  assert.deepEqual(decodeState(JSON.stringify(older)).tahajjudProgress, defaultKhatmaProgress);
  assert.throws(() =>
    decodeState(JSON.stringify({ ...initialState, tahajjudProgress: { read: [] } })),
  );
});

test('the old tahajjud checklist becomes per-surah ranges with its stop as continue point', () => {
  const coverage = toggleCoverage(
    toggleCoverage([], { scope: 'surah', number: 1 }, true),
    { scope: 'hizb', number: 1 },
    true,
  ).concat(verseIndex(3, 5));
  const progress = progressFromChecklist({ coverage, position: { scope: 'surah', number: 1 } }, 9)!;
  assert.deepEqual(progress.read['1'], [[1, 7]]);
  assert.deepEqual(progress.read['2'], [[1, 74]]);
  assert.deepEqual(progress.read['3'], [[5, 5]]);
  assert.deepEqual(progress.last, { surah: 1, ayah: 7 });
  assert.equal(progress.updatedAt, 9);
  assert.equal(progress.completions, 0);
  assert.equal(progressFromChecklist({ coverage: [], position: null }, 9), null);
  assert.throws(() => progressFromChecklist({ coverage: [-1], position: null }, 9));
});

test('hydration shows the old checklist in tahajjud until the reader changes it', async () => {
  const checklist = JSON.stringify({
    coverage: toggleCoverage([], { scope: 'juz', number: 30 }, true),
    position: { scope: 'juz', number: 30 },
  });
  const fresh = memoryStorage({
    [stateStorageKey]: JSON.stringify(initialState),
    [checklistKey]: checklist,
  });
  const adopted = await hydrateState(fresh, noLegacy);
  assert.equal(surahCompletion(adopted.tahajjudProgress, 114).read, 6);
  assert.equal(surahCompletion(adopted.tahajjudProgress, 78).read, 40);
  assert.equal(khatmaOverview(adopted.tahajjudProgress).continueAt?.surah, 1);
  assert.deepEqual(adopted.khatmaProgress, defaultKhatmaProgress);
  assert.equal(fresh.values.get(checklistKey), checklist, 'the old checklist is kept as is');

  const touched = appReducer(initialState, {
    type: 'khatma/reset',
    track: 'tahajjud',
    now: 3,
  });
  const kept = await hydrateState(
    memoryStorage({ [stateStorageKey]: JSON.stringify(touched), [checklistKey]: checklist }),
    noLegacy,
  );
  assert.equal(khatmaOverview(kept.tahajjudProgress).readAyahs, 0);

  const damaged = await hydrateState(
    memoryStorage({ [stateStorageKey]: JSON.stringify(initialState), [checklistKey]: '{' }),
    noLegacy,
  );
  assert.deepEqual(damaged.tahajjudProgress, defaultKhatmaProgress);
});

test('tahajjud copy names tahajjud and falls back to the khatma wording', () => {
  for (const locale of ['en', 'nl', 'ar'] as const) {
    assert.notEqual(khatmaCopy(locale, 'title', 'tahajjud'), khatmaCopy(locale, 'title'));
    assert.equal(khatmaCopy(locale, 'save', 'tahajjud'), khatmaCopy(locale, 'save'));
    assert.equal(khatmaCopy(locale, 'intro'), '');
    assert.ok(khatmaCopy(locale, 'intro', 'tahajjud').length > 20);
  }
  assert.equal(khatmaCopy('nl', 'title', 'tahajjud'), 'Tahajjud-voortgang');
});
