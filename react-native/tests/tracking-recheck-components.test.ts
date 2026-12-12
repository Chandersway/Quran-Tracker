import assert from 'node:assert/strict';
import test from 'node:test';
import * as checklist from '../src/domain/checklist';
import * as quran from '../src/domain/quran';
import * as content from '../src/content/quran';
import * as noteEditor from '../src/features/notes/editor/noteEditor';
import type { NoteLabels } from '../src/i18n/notes';
import {
  componentHarness,
  elements,
  findElement,
  loadComponentModule,
  sharedComponents,
  type TestElement,
} from './helpers/componentHarness';

const copy = loadComponentModule<{ notesWords: { en: NoteLabels } }>(
  new URL('../src/i18n/notes.ts', import.meta.url),
  { './index': {} },
).notesWords.en;
const i18n = {
  useI18n: () => ({
    t: (key: string) => key,
    locale: 'en',
    format: (key: string, ...values: unknown[]) => `${key}:${values.join(',')}`,
  }),
};

test('note reference summaries use the same canonical opening text in every supported scope', () => {
  const hooks = componentHarness();
  const { NoteTargetSummary } = loadComponentModule<{
    NoteTargetSummary: (props: { target: quran.QuranNoteTarget }) => TestElement;
  }>(new URL('../src/features/notes/components/NoteTargetSummary.tsx', import.meta.url), {
    react: hooks.react,
    'react-native': { View: 'View' },
    '../../../content/quran': content,
    '../../../domain/checklist': checklist,
    '../../../domain/quran': quran,
    '../../../i18n': i18n,
    '../../../i18n/notes': { useNotesCopy: () => copy },
    '../../../shared/components': sharedComponents,
    '../editor/noteEditor': noteEditor,
  });
  for (const target of [
    { scope: 'juz', number: 30 },
    { scope: 'hizb', number: 60 },
    { scope: 'rub', number: 240 },
    { scope: 'surah', number: 114 },
    { scope: 'ayah', number: 2, ayah: 255 },
  ] as const) {
    const start =
      target.scope === 'ayah'
        ? { surah: 2, ayah: 255 }
        : checklist.versePoint(checklist.checklistRange(target)[0]);
    const tree = NoteTargetSummary({ target });
    const text = findElement(tree, 'T', 'arabic', true);
    assert.equal(
      (text.props.children as string[]).join(''),
      content.getAyahs(start.surah).find((row) => row.number === start.ayah)!.text,
    );
    if (target.scope !== 'ayah')
      assert.match(JSON.stringify(tree), new RegExp(`${start.surah}:${start.ayah}`));
  }
  assert.equal(
    elements(NoteTargetSummary({ target: { scope: 'ayah', number: 114, ayah: 999 } }), 'T')[0]!
      .props.arabic,
    undefined,
  );
});
