import { strToU8, zipSync } from 'fflate';
import { localDate } from '../domain/localDate';
import { historyAyahEquivalent, pageEquivalent } from '../domain/readingMetrics';
import { statsOverview } from '../domain/statistics';
import {
  dailyReadAyahs,
  entryDateKey,
  hizbCoverage,
  longestStreak,
} from '../domain/statisticsInsights';
import type { AppState } from '../state/models';

/**
 * Builds a real .xlsx workbook (Office Open XML) from local statistics data. No
 * spreadsheet library is needed: inline strings and numbers, zipped with fflate.
 */
export type ExportLocale = 'en' | 'nl' | 'ar';
type Cell = string | number | null;
type Sheet = { name: string; rows: Cell[][] };

const copy = {
  overview: { en: 'Overview', nl: 'Overzicht', ar: 'نظرة عامة' },
  history: { en: 'History', nl: 'Geschiedenis', ar: 'السجل' },
  perDay: { en: 'Per day', nl: 'Per dag', ar: 'يوميًا' },
  hizb: { en: 'Hizb', nl: 'Hizb', ar: 'الأحزاب' },
  metric: { en: 'Metric', nl: 'Onderdeel', ar: 'المؤشر' },
  value: { en: 'Value', nl: 'Waarde', ar: 'القيمة' },
  exportedAt: { en: 'Exported at', nl: 'Geëxporteerd op', ar: 'تاريخ التصدير' },
  currentStreak: {
    en: 'Current streak (days)',
    nl: 'Huidige streak (dagen)',
    ar: 'السلسلة الحالية (أيام)',
  },
  longestStreak: {
    en: 'Longest streak (days)',
    nl: 'Langste streak (dagen)',
    ar: 'أطول سلسلة (أيام)',
  },
  activeDays: { en: 'Active days', nl: 'Dagen actief', ar: 'أيام النشاط' },
  pages: { en: 'Pages read', nl: "Pagina's gelezen", ar: 'الصفحات المقروءة' },
  ayahs: { en: 'Ayah equivalent', nl: 'Ayat-equivalent', ar: 'ما يعادل الآيات' },
  readActions: { en: 'Reading entries', nl: 'Leesregistraties', ar: 'سجلات القراءة' },
  rubRead: {
    en: 'Rub read (of 240)',
    nl: 'Rub gelezen (van 240)',
    ar: 'الأرباع المقروءة (من 240)',
  },
  hizbRead: {
    en: 'Hizb read (of 60)',
    nl: 'Hizb gelezen (van 60)',
    ar: 'الأحزاب المقروءة (من 60)',
  },
  juzRead: { en: 'Juz read (of 30)', nl: 'Juz gelezen (van 30)', ar: 'الأجزاء المقروءة (من 30)' },
  focusMinutes: {
    en: 'Focus time (minutes)',
    nl: 'Focustijd (minuten)',
    ar: 'وقت التركيز (دقائق)',
  },
  date: { en: 'Date', nl: 'Datum', ar: 'التاريخ' },
  time: { en: 'Time', nl: 'Tijd', ar: 'الوقت' },
  part: { en: 'Part', nl: 'Onderdeel', ar: 'الجزء' },
  number: { en: 'Number', nl: 'Nummer', ar: 'الرقم' },
  name: { en: 'Name', nl: 'Naam', ar: 'الاسم' },
  amount: { en: 'Amount', nl: 'Hoeveelheid', ar: 'الكمية' },
  action: { en: 'Action', nl: 'Actie', ar: 'الإجراء' },
  note: { en: 'Note', nl: 'Notitie', ar: 'ملاحظة' },
  rubsRead: { en: 'Rub read (of 4)', nl: 'Rub gelezen (van 4)', ar: 'الأرباع المقروءة (من 4)' },
  timesRead: { en: 'Times read', nl: 'Keer gelezen', ar: 'مرات القراءة' },
  memorized: { en: 'Memorised', nl: 'Gememoriseerd', ar: 'محفوظ' },
  hifzScore: { en: 'Hifz score (%)', nl: 'Hifdh-score (%)', ar: 'درجة الحفظ (%)' },
  yes: { en: 'yes', nl: 'ja', ar: 'نعم' },
  no: { en: 'no', nl: 'nee', ar: 'لا' },
} as const;

export function statisticsExportFileName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `quran_tracker_statistieken_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.xlsx`;
}

export function statisticsSheets(state: AppState, locale: ExportLocale, now = new Date()): Sheet[] {
  const c = (key: keyof typeof copy) => copy[key][locale];
  const overview = statsOverview(state.history, state.progress, now);
  const focusMinutes = Math.round(
    state.focusSessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60,
  );
  const pad = (value: number) => String(value).padStart(2, '0');
  const time = (timestamp: number) => {
    const date = new Date(timestamp);
    return Number.isFinite(date.getTime())
      ? `${pad(date.getHours())}:${pad(date.getMinutes())}`
      : '';
  };
  const history = [...state.history].sort((a, b) => b.timestamp - a.timestamp);
  const daily = [...dailyReadAyahs(state.history)].sort(([a], [b]) => b.localeCompare(a));
  const timesRead = new Map<number, number>();
  for (const row of state.history)
    if (row.action === 'read' && ['hizb', 'rub'].includes(row.contentType.trim() || row.type))
      timesRead.set(row.surahId, (timesRead.get(row.surahId) ?? 0) + 1);
  return [
    {
      name: c('overview'),
      rows: [
        [c('metric'), c('value')],
        [c('exportedAt'), `${localDate(now)} ${time(+now)}`],
        [c('currentStreak'), overview.streak],
        [c('longestStreak'), Math.max(overview.streak, longestStreak(state.history))],
        [c('activeDays'), overview.activeDays],
        [c('pages'), overview.pages],
        [c('ayahs'), overview.ayahs],
        [c('readActions'), overview.readActions],
        [c('rubRead'), overview.rubDone],
        [c('hizbRead'), overview.hizbDone],
        [c('juzRead'), overview.juzDone],
        [c('focusMinutes'), focusMinutes],
      ],
    },
    {
      name: c('history'),
      rows: [
        [
          c('date'),
          c('time'),
          c('action'),
          c('part'),
          c('number'),
          c('name'),
          c('amount'),
          c('ayahs'),
          c('pages'),
          c('note'),
        ],
        ...history.map((row) => {
          const ayahs = historyAyahEquivalent(row);
          return [
            entryDateKey(row) ?? '',
            time(row.timestamp),
            row.action,
            row.contentType.trim() || row.type,
            row.surahId,
            row.surahName,
            row.amount,
            ayahs,
            Math.round((ayahs / 10) * 10) / 10,
            row.extraInfo ?? '',
          ];
        }),
      ],
    },
    {
      name: c('perDay'),
      rows: [
        [c('date'), c('pages'), c('ayahs')],
        ...daily.map(([date, ayahs]) => [date, pageEquivalent(ayahs), ayahs]),
      ],
    },
    {
      name: c('hizb'),
      rows: [
        [c('hizb'), c('rubsRead'), c('timesRead'), c('memorized'), c('hifzScore')],
        ...hizbCoverage(state.progress).map((row) => {
          const progress = state.progress[`hizb_${row.hizb}`];
          return [
            row.hizb,
            row.rubsRead,
            timesRead.get(row.hizb) ?? 0,
            row.memorized ? c('yes') : c('no'),
            progress?.hasHifzScore ? Math.min(100, Math.max(0, progress.progress)) : null,
          ];
        }),
      ],
    },
  ];
}

// XML 1.0 forbids most control characters; drop them rather than producing a broken file.
function xml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function column(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26))
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

function sheetXml(sheet: Sheet, rtl: boolean): string {
  const width = Math.max(1, ...sheet.rows.map((row) => row.length));
  const rows = sheet.rows
    .map((cells, r) => {
      const body = cells
        .map((cell, i) => {
          const ref = `${column(i)}${r + 1}`;
          const style = r === 0 ? ' s="1"' : '';
          if (cell === null || cell === '') return `<c r="${ref}"${style}/>`;
          if (typeof cell === 'number' && Number.isFinite(cell))
            return `<c r="${ref}"${style}><v>${cell}</v></c>`;
          return `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${xml(String(cell))}</t></is></c>`;
        })
        .join('');
      return `<row r="${r + 1}">${body}</row>`;
    })
    .join('');
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols><col min="1" max="${width}" width="18" customWidth="1"/></cols>` +
    `<sheetData>${rows}</sheetData></worksheet>`
  );
}

export function buildStatisticsWorkbook(
  state: AppState,
  locale: ExportLocale,
  now = new Date(),
): Uint8Array {
  const sheets = statisticsSheets(state, locale, now);
  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        sheets
          .map(
            (_, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join('') +
        '</Types>',
    ),
    '_rels/.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    ),
    'xl/workbook.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        sheets
          .map(
            (sheet, i) =>
              `<sheet name="${xml(sheet.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
          )
          .join('') +
        '</sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        sheets
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
          )
          .join('') +
        `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        '</Relationships>',
    ),
    'xl/styles.xml': strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>',
    ),
  };
  sheets.forEach((sheet, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(sheet, locale === 'ar'));
  });
  return zipSync(files, { level: 6 });
}
