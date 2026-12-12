import React, { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { chapterById } from '../../../content/quran';
import {
  completionPercent,
  formatRanges,
  khatmaOverview,
  parseAyahRanges,
  surahAyahCount,
  surahCompletion,
  type AyahRange,
  type SurahCompletion,
} from '../../../domain/khatmaProgress';
import type { ProgressTrack } from '../../../domain/tahajjudProgress';
import { useAppNavigation } from '../../../app/navigation/types';
import { useI18n } from '../../../i18n';
import { Button, Card, Field, Icon, Notice, Screen, Sheet, T, s } from '../../../shared/components';
import { ProgressRing } from '../../../shared/components/ProgressRing';
import { normalizeNumericDigits } from '../../../shared/forms/inputNormalization';
import { fonts, usePalette } from '../../../shared/theme';
import { useAppStore } from '../../../state/store';
import { khatmaCopy, type KhatmaCopyKey } from '../model/khatmaCopy';

type Filter = 'complete' | 'notStarted' | 'started';

export function KhatmaScreen() {
  return <ProgressTrackerScreen track="khatma" />;
}

/** Tahajjud is followed exactly like the khatma, with its own saved progress. */
export function TahajjudScreen() {
  return <ProgressTrackerScreen track="tahajjud" />;
}

const trackProgress = (state: ReturnType<typeof useAppStore>['state'], track: ProgressTrack) =>
  track === 'tahajjud' ? state.tahajjudProgress : state.khatmaProgress;

/** Completion page fed by manually entered reading (no microphone tracking). */
export function ProgressTrackerScreen({ track }: { track: ProgressTrack }) {
  const p = usePalette();
  const nav = useAppNavigation();
  const { state, dispatch } = useAppStore();
  const { locale } = useI18n();
  const c = (key: KhatmaCopyKey) => khatmaCopy(locale, key, track);
  const n = (value: number) => value.toLocaleString(locale);
  const name = (surah: number) =>
    locale === 'ar' ? chapterById(surah).nameAr : chapterById(surah).name;
  const progress = trackProgress(state, track);
  const overview = useMemo(() => khatmaOverview(progress), [progress]);
  const surahs = useMemo(
    () => Array.from({ length: 114 }, (_, i) => surahCompletion(progress, i + 1)),
    [progress],
  );
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<Record<Filter, boolean>>({
    complete: true,
    notStarted: true,
    started: true,
  });
  const [editing, setEditing] = useState<number | null>(null);
  const [readUntil, setReadUntil] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const percent = completionPercent(overview.fraction);
  const visible = surahs.filter((row) => {
    const kind: Filter =
      row.read >= row.total ? 'complete' : row.read === 0 ? 'notStarted' : 'started';
    if (!filters[kind]) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      String(row.surah) === q ||
      chapterById(row.surah).name.toLowerCase().includes(q) ||
      chapterById(row.surah).nameAr.includes(query.trim())
    );
  });
  return (
    <Screen reveal={false}>
      {track === 'khatma' && (
        <T bold size={32} style={{ letterSpacing: -0.8, marginBottom: 16 }}>
          {c('title')}
        </T>
      )}
      {c('intro') ? (
        <T muted style={{ marginBottom: 14 }}>
          {c('intro')}
        </T>
      ) : null}
      <Card style={{ alignItems: 'center', gap: 14, paddingVertical: 24 }}>
        <ProgressRing
          size={170}
          value={overview.fraction}
          label={c('ringCaption')}
          primary={`${n(percent)}%`}
        />
        <T bold size={17}>
          {c('ringCaption')}
        </T>
      </Card>
      <Card style={{ marginTop: 14, paddingVertical: 6 }}>
        <StatLine label={c('totalPages')} value={n(overview.totalPages)} />
        <StatLine label={c('remainingPages')} value={n(overview.remainingPages)} />
        <StatLine label={c('completions')} value={n(overview.completions)} last />
      </Card>
      {overview.fraction >= 1 ? (
        <Card style={{ marginTop: 14, gap: 12 }}>
          <T bold size={18}>
            {c('finishedTitle')}
          </T>
          <Button
            title={c('finish')}
            icon="award"
            onPress={() => dispatch({ type: 'khatma/complete', track, now: Date.now() })}
          />
        </Card>
      ) : (
        <Button
          title={c('readUntil')}
          icon="edit-3"
          style={{ marginTop: 14 }}
          onPress={() => setReadUntil(true)}
        />
      )}
      {overview.continueAt && (
        <>
          <T bold size={17} style={{ marginTop: 24, marginBottom: 8 }}>
            {c('continueReading')}
          </T>
          <Pressable
            accessibilityRole="button"
            testID={`${track}-continue`}
            onPress={() =>
              nav.navigate('Mushaf', {
                surah: overview.continueAt!.surah,
                ayah: overview.continueAt!.ayah,
              })
            }
            style={({ pressed }) => [
              s.row,
              {
                gap: 14,
                padding: 14,
                borderRadius: 12,
                backgroundColor: p.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Icon name="book-open" color={p.onPrimary} size={26} />
            <View style={{ flex: 1 }}>
              <T bold color={p.onPrimary}>
                {`${name(overview.continueAt.surah)}, ${n(overview.continueAt.ayah)}`}
              </T>
              <T size={11} bold color={p.onPrimary}>
                {`${c('pageShort')} ${n(overview.continueAt.page)}`}
              </T>
            </View>
            <Icon name="chevron-right" color={p.onPrimary} mirrorInRtl />
          </Pressable>
        </>
      )}
      <T bold size={17} style={{ marginTop: 24, marginBottom: 8 }}>
        {c('byChapter')}
      </T>
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={{ padding: 12, gap: 10 }}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={c('filter')}
            placeholderTextColor={p.muted}
            accessibilityLabel={c('filter')}
            style={{
              backgroundColor: p.subtle,
              color: p.ink,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 8,
              fontFamily: fonts.regular,
              textAlign: locale === 'ar' ? 'right' : 'left',
            }}
          />
          <View style={[s.row, { gap: 14, flexWrap: 'wrap' }]}>
            {(['complete', 'notStarted', 'started'] as const).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: filters[key] }}
                onPress={() => setFilters((current) => ({ ...current, [key]: !current[key] }))}
                style={[s.row, { gap: 6, minHeight: 32 }]}
              >
                <Icon
                  name={filters[key] ? 'check-circle' : 'circle'}
                  size={18}
                  color={filters[key] ? p.primary : p.muted}
                />
                <T size={13}>{c(key)}</T>
              </Pressable>
            ))}
          </View>
        </View>
        {visible.map((row) => (
          <SurahRow
            key={row.surah}
            row={row}
            title={`${name(row.surah)} - ${n(completionPercent(row.fraction))}% (${n(row.read)}/${n(row.total)})`}
            subtitle={
              row.remaining.length
                ? `${c('remaining')}${formatRanges(row.remaining)}`
                : c('noneRemaining')
            }
            onPress={() => setEditing(row.surah)}
          />
        ))}
      </Card>
      {confirmReset && <Notice message={c('resetConfirm')} />}
      <Button
        title={c('reset')}
        variant="quiet"
        style={{ marginTop: 16 }}
        onPress={() => {
          if (!confirmReset) return setConfirmReset(true);
          dispatch({ type: 'khatma/reset', track, now: Date.now() });
          setConfirmReset(false);
        }}
      />
      <ReadUntilSheet track={track} visible={readUntil} onClose={() => setReadUntil(false)} />
      <SurahSheet track={track} surah={editing} onClose={() => setEditing(null)} />
    </Screen>
  );
}

function StatLine({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  const p = usePalette();
  return (
    <View
      style={[
        s.row,
        {
          justifyContent: 'space-between',
          paddingVertical: 10,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: p.line,
        },
      ]}
    >
      <T>{label}</T>
      <T bold>{value}</T>
    </View>
  );
}

function SurahRow({
  row,
  title,
  subtitle,
  onPress,
}: {
  row: SurahCompletion;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        opacity: pressed ? 0.7 : 1,
        borderTopWidth: 1,
        borderTopColor: p.line,
      })}
    >
      <View style={[s.row, { paddingHorizontal: 12, paddingVertical: 10, gap: 8 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={14}>{title}</T>
          <T size={12} muted>
            {subtitle}
          </T>
        </View>
        <Icon name="chevron-right" size={18} color={p.muted} mirrorInRtl />
      </View>
      <SegmentBar ranges={row.readRanges} total={row.total} />
    </Pressable>
  );
}

/** Bar showing exactly which ayahs are read, so gaps stay visible. */
export function SegmentBar({ ranges, total }: { ranges: readonly AyahRange[]; total: number }) {
  const p = usePalette();
  return (
    <View style={{ height: 4, backgroundColor: p.line, flexDirection: 'row' }}>
      {ranges.map(([a, b]) => (
        <View
          key={`${a}-${b}`}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: `${((a - 1) / total) * 100}%`,
            width: `${((b - a + 1) / total) * 100}%`,
            backgroundColor: p.primary,
          }}
        />
      ))}
    </View>
  );
}

function ReadUntilSheet({
  track,
  visible,
  onClose,
}: {
  track: ProgressTrack;
  visible: boolean;
  onClose: () => void;
}) {
  const { state, dispatch } = useAppStore();
  const { locale } = useI18n();
  const c = (key: KhatmaCopyKey) => khatmaCopy(locale, key, track);
  const from = khatmaOverview(trackProgress(state, track)).continueAt ?? { surah: 1, ayah: 1 };
  const [surah, setSurah] = useState('');
  const [ayah, setAyah] = useState('');
  const [error, setError] = useState('');
  const surahNumber = Number(surah || from.surah);
  const name = (value: number) =>
    locale === 'ar' ? chapterById(value).nameAr : chapterById(value).name;
  function close() {
    setSurah('');
    setAyah('');
    setError('');
    onClose();
  }
  function save() {
    const ayahNumber = Number(ayah);
    if (
      !Number.isInteger(surahNumber) ||
      surahNumber < 1 ||
      surahNumber > 114 ||
      !Number.isInteger(ayahNumber) ||
      ayahNumber < 1 ||
      ayahNumber > surahAyahCount(surahNumber)
    )
      return setError(c('ayahError'));
    if (surahNumber < from.surah || (surahNumber === from.surah && ayahNumber < from.ayah))
      return setError(c('beforeStartError'));
    dispatch({
      type: 'khatma/readBetween',
      track,
      from: { surah: from.surah, ayah: from.ayah },
      to: { surah: surahNumber, ayah: ayahNumber },
      now: Date.now(),
    });
    close();
  }
  const validSurah = Number.isInteger(surahNumber) && surahNumber >= 1 && surahNumber <= 114;
  return (
    <Sheet
      visible={visible}
      title={c('readUntil')}
      translateTitle={false}
      onClose={close}
      avoidKeyboard
    >
      <T muted style={{ marginBottom: 12 }}>
        {c('readUntilHint')}
      </T>
      <T bold style={{ marginBottom: 16 }}>
        {`${c('from')}: ${name(from.surah)}, ${from.ayah.toLocaleString(locale)}`}
      </T>
      <Field
        label={c('surahNumber')}
        value={surah}
        placeholder={String(from.surah)}
        onChangeText={(value) => setSurah(value.replace(/\D/g, '').slice(0, 3))}
        keyboardType="number-pad"
      />
      {validSurah && (
        <T muted style={{ marginTop: -8, marginBottom: 12 }}>
          {`${name(surahNumber)} · ${surahAyahCount(surahNumber).toLocaleString(locale)}`}
        </T>
      )}
      <Field
        label={c('ayahNumber')}
        value={ayah}
        onChangeText={(value) => setAyah(value.replace(/\D/g, '').slice(0, 3))}
        keyboardType="number-pad"
      />
      {error ? <Notice error message={error} /> : null}
      <Button title={c('save')} disabled={!ayah} onPress={save} />
    </Sheet>
  );
}

function SurahSheet({
  track,
  surah,
  onClose,
}: {
  track: ProgressTrack;
  surah: number | null;
  onClose: () => void;
}) {
  const nav = useAppNavigation();
  const { state, dispatch } = useAppStore();
  const { locale } = useI18n();
  const c = (key: KhatmaCopyKey) => khatmaCopy(locale, key, track);
  const [until, setUntil] = useState('');
  const [ranges, setRanges] = useState('');
  const [error, setError] = useState('');
  const number = surah ?? 1;
  const total = surahAyahCount(number);
  const row = surahCompletion(trackProgress(state, track), number);
  const title =
    surah === null
      ? ''
      : `${number}. ${locale === 'ar' ? chapterById(number).nameAr : chapterById(number).name}`;
  function close() {
    setUntil('');
    setRanges('');
    setError('');
    onClose();
  }
  const now = Date.now;
  function apply(type: 'khatma/read' | 'khatma/unread', value: AyahRange[]) {
    dispatch({ type, track, surah: number, ranges: value, now: now() });
    setError('');
  }
  function saveUntil() {
    const ayah = Number(until);
    if (!Number.isInteger(ayah) || ayah < 1 || ayah > total) return setError(c('rangesError'));
    apply('khatma/read', [[1, ayah]]);
    setUntil('');
  }
  function saveRanges(type: 'khatma/read' | 'khatma/unread') {
    const parsed = parseAyahRanges(normalizeNumericDigits(ranges), total);
    if (!parsed) return setError(c('rangesError'));
    apply(type, parsed);
    setRanges('');
  }
  return (
    <Sheet
      visible={surah !== null}
      title={title}
      translateTitle={false}
      onClose={close}
      avoidKeyboard
    >
      <T bold>
        {`${completionPercent(row.fraction).toLocaleString(locale)}% (${row.read.toLocaleString(locale)}/${total.toLocaleString(locale)})`}
      </T>
      <T muted size={13} style={{ marginBottom: 8 }}>
        {row.remaining.length
          ? `${c('remaining')}${formatRanges(row.remaining)}`
          : c('noneRemaining')}
      </T>
      <View style={{ borderRadius: 2, overflow: 'hidden', marginBottom: 20 }}>
        <SegmentBar ranges={row.readRanges} total={total} />
      </View>
      <Field
        label={c('readUpToAyah')}
        value={until}
        onChangeText={(value) => setUntil(value.replace(/\D/g, '').slice(0, 3))}
        keyboardType="number-pad"
      />
      <T muted size={12} style={{ marginTop: -10, marginBottom: 10 }}>
        {c('readUpToHint')}
      </T>
      <Button title={c('save')} disabled={!until} onPress={saveUntil} />
      <View style={{ height: 20 }} />
      <Field
        label={c('ranges')}
        value={ranges}
        placeholder={c('rangesPlaceholder')}
        onChangeText={setRanges}
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
      />
      <View style={[s.row, { gap: 10 }]}>
        <Button
          title={c('markRead')}
          disabled={!ranges.trim()}
          style={{ flex: 1 }}
          onPress={() => saveRanges('khatma/read')}
        />
        <Button
          title={c('markUnread')}
          variant="secondary"
          disabled={!ranges.trim()}
          style={{ flex: 1 }}
          onPress={() => saveRanges('khatma/unread')}
        />
      </View>
      {error ? <Notice error message={error} /> : null}
      <View style={{ gap: 10, marginTop: 20 }}>
        <Button
          title={c('wholeSurah')}
          icon="check"
          variant="secondary"
          onPress={() => apply('khatma/read', [[1, total]])}
        />
        <Button
          title={c('openMushaf')}
          icon="book-open"
          variant="secondary"
          onPress={() => {
            const ayah = row.remaining[0]?.[0] ?? 1;
            close();
            nav.navigate('Mushaf', { surah: number, ayah });
          }}
        />
        <Button
          title={c('clearSurah')}
          variant="danger"
          disabled={row.read === 0}
          onPress={() => dispatch({ type: 'khatma/clearSurah', track, surah: number, now: now() })}
        />
      </View>
    </Sheet>
  );
}
