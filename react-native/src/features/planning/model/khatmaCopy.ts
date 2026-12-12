import type { ProgressTrack } from '../../../domain/tahajjudProgress';
import type { Language } from '../../../state/models';

/** Copy for the manual khatma completion page (new RN feature, no Kotlin source). */
const copy = {
  title: { en: 'Khatma progress', nl: 'Khatma-voortgang', ar: 'تقدّم الختمة' },
  intro: { en: '', nl: '', ar: '' },
  ringCaption: {
    en: 'Complete the Quran (khatm)',
    nl: 'De hele Koran uitlezen (khatm)',
    ar: 'ختم القرآن كاملًا',
  },
  totalPages: { en: 'Total pages', nl: "Totaal pagina's", ar: 'مجموع الصفحات' },
  remainingPages: { en: 'Remaining pages', nl: "Resterende pagina's", ar: 'الصفحات المتبقية' },
  completions: { en: 'Completions', nl: 'Voltooide khatmas', ar: 'الختمات المكتملة' },
  readUntil: { en: 'I read up to…', nl: 'Ik heb gelezen tot…', ar: 'قرأتُ حتى…' },
  readUntilHint: {
    en: 'Everything from where you continue up to this ayah is marked as read.',
    nl: 'Alles vanaf waar je verdergaat tot en met deze aya wordt als gelezen gemarkeerd.',
    ar: 'يُعلَّم كل ما بين موضع المتابعة وهذه الآية كمقروء.',
  },
  from: { en: 'From', nl: 'Vanaf', ar: 'من' },
  surahNumber: { en: 'Surah (1–114)', nl: 'Soera (1–114)', ar: 'السورة (١–١١٤)' },
  ayahNumber: { en: 'Up to and including ayah', nl: 'Tot en met aya', ar: 'حتى الآية' },
  continueReading: { en: 'Continue reading', nl: 'Verder lezen', ar: 'تابع القراءة' },
  pageShort: { en: 'PG.', nl: 'BLZ.', ar: 'ص' },
  byChapter: {
    en: 'Completion by chapter',
    nl: 'Voltooiing per soera',
    ar: 'الإنجاز حسب السورة',
  },
  filter: { en: 'Filter by name', nl: 'Zoek op naam', ar: 'ابحث بالاسم' },
  complete: { en: 'Complete', nl: 'Voltooid', ar: 'مكتملة' },
  notStarted: { en: 'Not started', nl: 'Niet begonnen', ar: 'لم تبدأ' },
  started: { en: 'Started', nl: 'Begonnen', ar: 'بدأت' },
  noneRemaining: { en: 'None remaining', nl: 'Niets meer over', ar: 'لا شيء متبقٍ' },
  remaining: { en: 'Remaining: ', nl: 'Over: ', ar: 'المتبقي: ' },
  readUpToAyah: { en: 'Read up to ayah', nl: 'Gelezen tot en met aya', ar: 'قرأتُ حتى الآية' },
  readUpToHint: {
    en: 'Marks ayah 1 up to this ayah as read.',
    nl: 'Markeert aya 1 tot en met deze aya als gelezen.',
    ar: 'يعلّم من الآية ١ حتى هذه الآية كمقروءة.',
  },
  ranges: { en: 'Ayahs or ranges', nl: "Aya's of reeksen", ar: 'آيات أو نطاقات' },
  rangesPlaceholder: {
    en: 'e.g. 137-202, 204-227',
    nl: 'bijv. 137-202, 204-227',
    ar: 'مثال: 137-202, 204-227',
  },
  rangesError: {
    en: 'Use ayah numbers within this surah, such as 5 or 137-202, 204-227.',
    nl: 'Gebruik aya-nummers binnen deze soera, zoals 5 of 137-202, 204-227.',
    ar: 'استخدم أرقام آيات ضمن هذه السورة، مثل 5 أو 137-202, 204-227.',
  },
  ayahError: {
    en: 'Choose an existing surah and ayah.',
    nl: 'Kies een bestaande soera en aya.',
    ar: 'اختر سورة وآية موجودتين.',
  },
  beforeStartError: {
    en: 'This ayah comes before where you continue. Mark it per surah instead.',
    nl: 'Deze aya ligt vóór waar je verdergaat. Markeer hem dan per soera.',
    ar: 'هذه الآية قبل موضع المتابعة. علّمها من قائمة السور.',
  },
  markRead: { en: 'Mark as read', nl: 'Als gelezen markeren', ar: 'تعليم كمقروء' },
  markUnread: { en: 'Mark as unread', nl: 'Als ongelezen markeren', ar: 'تعليم كغير مقروء' },
  wholeSurah: { en: 'Whole surah read', nl: 'Hele soera gelezen', ar: 'قرأتُ السورة كاملة' },
  clearSurah: { en: 'Clear this surah', nl: 'Deze soera wissen', ar: 'مسح هذه السورة' },
  openMushaf: { en: 'Open in the mushaf', nl: 'Openen in de mushaf', ar: 'افتح في المصحف' },
  save: { en: 'Save', nl: 'Opslaan', ar: 'حفظ' },
  finishedTitle: {
    en: 'You completed the Quran',
    nl: 'Je hebt de Koran uitgelezen',
    ar: 'أتممتَ ختم القرآن',
  },
  finish: {
    en: 'Count this khatma and start again',
    nl: 'Khatma meetellen en opnieuw beginnen',
    ar: 'احتسب الختمة وابدأ من جديد',
  },
  reset: { en: 'Clear all progress', nl: 'Alle voortgang wissen', ar: 'مسح كل التقدّم' },
  resetConfirm: {
    en: 'Tap again to clear every read ayah. Completed khatmas stay.',
    nl: "Tik nogmaals om alle gelezen aya's te wissen. Voltooide khatmas blijven staan.",
    ar: 'اضغط مرة أخرى لمسح كل الآيات المقروءة. تبقى الختمات المكتملة.',
  },
} as const;

export type KhatmaCopyKey = keyof typeof copy;
type Entry = { en: string; nl: string; ar: string };

/** Tahajjud reuses the khatma page; only the wording that names the goal differs. */
const tahajjudCopy: Partial<Record<KhatmaCopyKey, Entry>> = {
  title: { en: 'Tahajjud progress', nl: 'Tahajjud-voortgang', ar: 'تقدّم التهجد' },
  intro: {
    en: 'Track what you recite in tahajjud through the whole Quran, separate from your khatma. Tap a surah to enter ayahs or ranges.',
    nl: "Houd bij wat je in tahajjud door de hele Koran reciteert, los van je khatma. Tik op een soera om aya's of reeksen in te vullen.",
    ar: 'تابع ما تقرؤه في التهجد عبر القرآن كله، منفصلًا عن ختمتك. اضغط على سورة لإدخال الآيات أو النطاقات.',
  },
  ringCaption: {
    en: 'The whole Quran in tahajjud',
    nl: 'De hele Koran in tahajjud',
    ar: 'القرآن كاملًا في التهجد',
  },
  completions: {
    en: 'Completed in tahajjud',
    nl: 'Voltooid in tahajjud',
    ar: 'الختمات في التهجد',
  },
  readUntil: { en: 'I recited up to…', nl: 'Ik heb gereciteerd tot…', ar: 'قرأتُ في التهجد حتى…' },
  readUntilHint: {
    en: 'Everything from where you continue up to this ayah is marked as recited.',
    nl: 'Alles vanaf waar je verdergaat tot en met deze aya wordt als gereciteerd gemarkeerd.',
    ar: 'يُعلَّم كل ما بين موضع المتابعة وهذه الآية كمقروء في التهجد.',
  },
  continueReading: { en: 'Continue tonight', nl: 'Vannacht verder', ar: 'تابع الليلة' },
  finishedTitle: {
    en: 'You recited the whole Quran in tahajjud',
    nl: 'Je hebt de hele Koran in tahajjud gereciteerd',
    ar: 'أتممتَ القرآن كاملًا في التهجد',
  },
  finish: {
    en: 'Count this round and start again',
    nl: 'Deze ronde meetellen en opnieuw beginnen',
    ar: 'احتسب هذه الختمة وابدأ من جديد',
  },
  resetConfirm: {
    en: 'Tap again to clear every recited ayah. Completed rounds stay.',
    nl: "Tik nogmaals om alle gereciteerde aya's te wissen. Voltooide rondes blijven staan.",
    ar: 'اضغط مرة أخرى لمسح كل الآيات المقروءة في التهجد. تبقى الختمات المكتملة.',
  },
};

export function khatmaCopy(
  locale: Language,
  key: KhatmaCopyKey,
  track: ProgressTrack = 'khatma',
): string {
  const entry: Entry = (track === 'tahajjud' && tahajjudCopy[key]) || copy[key];
  return entry[locale];
}
