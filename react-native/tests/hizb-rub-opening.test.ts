import assert from 'node:assert/strict';
import test from 'node:test';
import warshStarts from '../src/content/generated/warsh_rub_starts.json';
import { divisionEnd, divisions } from '../src/content/quran';
import { getHizbOpening } from '../src/content/hizb';
import {
  hizbRubStarts,
  resolveReaderEntry,
  resolveRubStart,
  rubReadingContext,
} from '../src/domain/quranNavigation';
import { preferredMushafEdition } from '../src/domain/bookPresentation';
import { light } from '../src/shared/theme/colors';
import {
  componentHarness,
  findElement,
  loadComponentModule,
  press,
  sharedComponents,
  type TestElement,
} from './helpers/componentHarness';

test('every hizb lists its four Hafs rub starts from the existing division rows', () => {
  for (let hizb = 1; hizb <= 60; hizb++) {
    const starts = hizbRubStarts('hafs', hizb);
    assert.deepEqual(
      starts.map((start) => start.quarter),
      [1, 2, 3, 4],
    );
    starts.forEach((start, index) => {
      const division = divisions[(hizb - 1) * 4 + index]!;
      assert.deepEqual(
        [start.surah, start.ayah, start.page],
        [division.surah, division.ayah, division.page],
      );
    });
    const opening = getHizbOpening(hizb).start;
    assert.deepEqual([starts[0]!.surah, starts[0]!.ayah], [opening.surah, opening.ayah]);
  }
});

test('in Warsh every hizb lists the verified Warsh rub starts, not the Hafs ones', () => {
  for (let hizb = 1; hizb <= 60; hizb++) {
    hizbRubStarts('warsh_maknoon', hizb).forEach((start) => {
      const row = warshStarts.starts[(hizb - 1) * 4 + start.quarter - 1]!;
      assert.deepEqual(
        [start.surah, start.ayah, start.page],
        [row.surah, row.ayah, row.page],
        `${hizb}/${start.quarter}`,
      );
    });
    const opening = getHizbOpening(hizb, 'warsh_maknoon').start;
    const first = hizbRubStarts('warsh_maknoon', hizb)[0]!;
    assert.deepEqual([first.surah, first.ayah], [opening.surah, opening.ayah]);
  }
  // Hizb 1 rub 3 and Hizb 8 rub 3 start at different ayahs in Hafs and Warsh.
  assert.deepEqual(
    [hizbRubStarts('hafs', 1)[2], hizbRubStarts('warsh_maknoon', 1)[2]].map((start) => [
      start!.surah,
      start!.ayah,
    ]),
    [
      [2, 44],
      [2, 42],
    ],
  );
  assert.deepEqual(
    [hizbRubStarts('hafs', 8)[2], hizbRubStarts('warsh_maknoon', 8)[2]].map((start) => [
      start!.surah,
      start!.ayah,
    ]),
    [
      [4, 1],
      [4, 6],
    ],
  );
});

test('opening a rub inside a hizb routes the reader to that rub and its canonical end', () => {
  assert.deepEqual(rubReadingContext('hafs', 1, 2, 'Hizb 1 - ½'), {
    surah: 2,
    ayah: 26,
    endSurah: 2,
    endAyah: 43,
    readingTarget: { kind: 'rub', number: 1, subId: 2, name: 'Hizb 1 - ½' },
  });
  // The last rub of the Quran ends at An-Nas 6.
  assert.deepEqual(
    [rubReadingContext('hafs', 60, 4, 'x').endSurah, rubReadingContext('hafs', 60, 4, 'x').endAyah],
    [114, 6],
  );
  for (let hizb = 1; hizb <= 60; hizb++) {
    for (let quarter = 1; quarter <= 4; quarter++) {
      const id = (hizb - 1) * 4 + quarter;
      for (const edition of ['hafs', 'warsh_maknoon'] as const) {
        const context = rubReadingContext(edition, hizb, quarter, 'rub');
        const start = resolveRubStart(edition, hizb, quarter);
        assert.deepEqual([context.surah, context.ayah], [start.surah, start.ayah]);
        assert.deepEqual(
          { surah: context.endSurah, ayah: context.endAyah },
          divisionEnd(id),
          `${edition} ${hizb}/${quarter}`,
        );
        // The reader opens the same start the rub button showed.
        const entry = resolveReaderEntry(context, edition);
        assert.deepEqual([entry.surah, entry.ayah], [start.surah, start.ayah]);
      }
    }
  }
});

test('rub selection rejects positions outside 60 hizbs of four rubs', () => {
  for (const [hizb, quarter] of [
    [0, 1],
    [61, 1],
    [1, 0],
    [1, 5],
    [1.5, 1],
    [1, NaN],
  ] as const) {
    assert.throws(() => rubReadingContext('hafs', hizb, quarter, 'x'), RangeError);
    assert.throws(() => rubReadingContext('warsh_maknoon', hizb, quarter, 'x'), RangeError);
  }
  assert.throws(() => hizbRubStarts('hafs', 61), RangeError);
});

test('the hizb rub buttons show four tappable rubs with their opening ayah per mushaf', () => {
  for (const [mushaf, third] of [
    ['hafs_ayahinfo_1260', '2:44'],
    ['warsh_maknoon', '2:42'],
  ] as const) {
    const hooks = componentHarness();
    const opened: number[] = [];
    const loaded = loadComponentModule<{
      HizbRubButtons: (props: Record<string, unknown>) => TestElement;
    }>(new URL('../src/features/quran/components/HizbOpeningPreview.tsx', import.meta.url), {
      react: hooks.react,
      'react-native': { View: 'View', Pressable: 'Pressable' },
      '../../../content/hizb': { getHizbOpening },
      '../../../domain/bookPresentation': { preferredMushafEdition },
      '../../../domain/quranNavigation': { hizbRubStarts },
      '../../../content/translations': {},
      '../../../i18n': {
        useI18n: () => ({
          t: (key: string) => key,
          locale: 'nl',
          format: (key: string, ...values: unknown[]) => `${key}:${values.join(',')}`,
        }),
      },
      '../../../state/store': {
        useAppStore: () => ({ state: { preferences: { mushaf } } }),
      },
      '../../../shared/components': sharedComponents,
      '../../../shared/theme': { usePalette: () => light },
    });
    const tree = hooks.render(() =>
      loaded.HizbRubButtons({ number: 1, onOpenRub: (quarter: number) => opened.push(quarter) }),
    );
    const buttons = [1, 2, 3, 4].map((quarter) =>
      findElement(tree, 'Pressable', 'testID', `hizb_rub_open_1_${quarter}`),
    );
    assert.equal(
      buttons[2]!.props.accessibilityLabel,
      `Rub openen · common.hizbNumber:1 · unit.rub 3 · ${third}`,
    );
    assert.ok(JSON.stringify(buttons[2]!.props.children).includes(third), mushaf);
    buttons.forEach((button) => press(button));
    assert.deepEqual(opened, [1, 2, 3, 4]);
  }
});
