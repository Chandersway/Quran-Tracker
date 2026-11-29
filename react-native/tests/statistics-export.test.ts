import assert from 'node:assert/strict';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import {
  buildStatisticsWorkbook,
  statisticsExportFileName,
  statisticsSheets,
} from '../src/exporting/statisticsExport';
import { initialState, type ReadingEntry } from '../src/state/models';

const entry = (
  dateKey: string,
  amount: number,
  extra: Partial<ReadingEntry> = {},
): ReadingEntry => ({
  id: `${dateKey}-${amount}`,
  surahId: 2,
  surahName: 'Hizb 2 <&> "quoted"',
  type: 'pages',
  action: 'read',
  amount,
  timestamp: new Date(`${dateKey}T09:05:00`).getTime(),
  dateKey,
  sourceKey: null,
  ownerId: '',
  contentType: '',
  ...extra,
});

const state = {
  ...initialState,
  history: [entry('2026-11-28', 3), entry('2026-11-29', 2, { extraInfo: 'note\u0001' })],
  focusSessions: [{ id: 'f', durationSeconds: 1200, finishedAt: 1 }],
};
const now = new Date('2026-11-29T18:00:00');

test('statistics export has overview, history, per-day and 60 Hizb rows in the chosen language', () => {
  const sheets = statisticsSheets(state, 'nl', now);
  assert.deepEqual(
    sheets.map((sheet) => sheet.name),
    ['Overzicht', 'Geschiedenis', 'Per dag', 'Hizb'],
  );
  const overview = new Map(sheets[0]!.rows.map((row) => [row[0], row[1]]));
  assert.equal(overview.get("Pagina's gelezen"), 5);
  assert.equal(overview.get('Huidige streak (dagen)'), 2);
  assert.equal(overview.get('Focustijd (minuten)'), 20);
  assert.equal(sheets[1]!.rows.length, 3);
  assert.equal(sheets[1]!.rows[1]![0], '2026-11-29');
  assert.equal(sheets[1]!.rows[1]![1], '09:05');
  assert.deepEqual(sheets[2]!.rows.slice(1), [
    ['2026-11-29', 2, 20],
    ['2026-11-28', 3, 30],
  ]);
  assert.equal(sheets[3]!.rows.length, 61);
  assert.equal(statisticsSheets(state, 'ar', now)[0]!.name, 'نظرة عامة');
  assert.equal(statisticsExportFileName(now), 'quran_tracker_statistieken_2026-11-29.xlsx');
});

test('statistics workbook is a valid xlsx package with escaped, control-free text', () => {
  const files = unzipSync(buildStatisticsWorkbook(state, 'ar', now));
  for (const part of [
    '[Content_Types].xml',
    '_rels/.rels',
    'xl/workbook.xml',
    'xl/_rels/workbook.xml.rels',
    'xl/styles.xml',
    'xl/worksheets/sheet1.xml',
    'xl/worksheets/sheet4.xml',
  ])
    assert.ok(files[part], part);
  const history = strFromU8(files['xl/worksheets/sheet2.xml']!);
  assert.match(history, /Hizb 2 &lt;&amp;&gt; &quot;quoted&quot;/);
  assert.doesNotMatch(history, /\u0001/);
  assert.match(history, /rightToLeft="1"/);
  assert.match(
    strFromU8(files['xl/workbook.xml']!),
    /<sheet name="السجل" sheetId="2" r:id="rId2"\/>/,
  );
});
