import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { getHizbOpening } from '../../../content/hizb';
import { preferredMushafEdition } from '../../../domain/bookPresentation';
import { hizbRubStarts } from '../../../domain/quranNavigation';
import {
  availableTranslations,
  getAyahTranslation,
  resolveTranslationLanguage,
} from '../../../content/translations';
import { useI18n } from '../../../i18n';
import { useAppStore } from '../../../state/store';
import { Icon, T } from '../../../shared/components';
import { usePalette } from '../../../shared/theme';

/** The title uses the opening surah, matching the original Kotlin HizbInfo UI. */
export function HizbTitle({ number }: { number: number }) {
  const { format, locale } = useI18n();
  const { state } = useAppStore();
  const { chapter } = getHizbOpening(number, preferredMushafEdition(state.preferences.mushaf));
  return (
    <T translate={false} bold size={18}>
      {format('common.hizbNumber', number)} · {locale === 'ar' ? chapter.nameAr : chapter.name}
    </T>
  );
}

const openCopy = {
  nl: 'Hizb openen',
  en: 'Open hizb',
  ar: 'فتح الحزب',
} as const;

const openRubCopy = {
  nl: 'Rub openen',
  en: 'Open rub',
  ar: 'فتح الربع',
} as const;

/**
 * The four rubs (quarters) of a hizb as direct reader links. Each starts where the
 * chosen mushaf starts that rub: the verified Warsh starts in Warsh, Hafs otherwise.
 */
export function HizbRubButtons({
  number,
  onOpenRub,
}: {
  number: number;
  onOpenRub: (quarter: number) => void;
}) {
  const { state } = useAppStore();
  const { t, format, locale } = useI18n();
  const p = usePalette();
  const starts = hizbRubStarts(preferredMushafEdition(state.preferences.mushaf), number);
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      <T translate={false} muted size={12}>
        {openRubCopy[locale]}
      </T>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {starts.map(({ quarter, surah, ayah }) => (
          <Pressable
            key={quarter}
            testID={`hizb_rub_open_${number}_${quarter}`}
            accessibilityRole="button"
            accessibilityLabel={`${openRubCopy[locale]} · ${format('common.hizbNumber', number)} · ${t('unit.rub')} ${quarter} · ${surah}:${ayah}`}
            onPress={() => onOpenRub(quarter)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 6,
              borderRadius: 10,
              backgroundColor: p.subtle,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <T translate={false} size={13} bold color={p.primary}>
              {`${t('unit.rub')} ${quarter}`}
            </T>
            <T translate={false} muted size={11}>
              {`${surah}:${ayah}`}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/**
 * The opening verse of a hizb. With `onOpen` the verse itself and an explicit
 * button open the hizb, so it is clear how to start reading it.
 */
export function HizbOpeningPreview({ number, onOpen }: { number: number; onOpen?: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const { state } = useAppStore();
  const { t, format, locale } = useI18n();
  const p = usePalette();
  const { ayah } = getHizbOpening(number, preferredMushafEdition(state.preferences.mushaf));
  const language = resolveTranslationLanguage(state.preferences.translation, locale);
  const languageLabel = t(availableTranslations.find((item) => item.id === language)!.labelKey);
  const toggleLabel = format(
    expanded ? 'ui.hizb.hideTranslation' : 'ui.hizb.showTranslation',
    languageLabel,
  );
  return (
    <View style={{ gap: 8, marginTop: 8 }}>
      <Pressable
        disabled={!onOpen}
        accessibilityRole={onOpen ? 'button' : undefined}
        accessibilityLabel={
          onOpen ? `${openCopy[locale]} · ${format('common.hizbNumber', number)}` : undefined
        }
        onPress={onOpen}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <T
          arabic
          translate={false}
          accessibilityLanguage="ar"
          size={17}
          style={{ textAlign: 'right', writingDirection: 'rtl' }}
        >
          {ayah.text}
        </T>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {onOpen ? (
          <Pressable
            testID={`hizb_open_${number}`}
            accessibilityRole="button"
            accessibilityLabel={`${openCopy[locale]} · ${format('common.hizbNumber', number)}`}
            onPress={onOpen}
            style={({ pressed }) => ({
              minHeight: 44,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: p.primary,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Icon name="book-open" size={16} color={p.onPrimary} />
            <T translate={false} size={13} bold color={p.onPrimary}>
              {openCopy[locale]}
            </T>
          </Pressable>
        ) : null}
        <Pressable
          testID={`hizb_translation_toggle_${number}`}
          accessibilityRole="button"
          accessibilityLabel={`${toggleLabel} · ${format('common.hizbNumber', number)}`}
          accessibilityState={{ expanded }}
          onPress={() => setExpanded((value) => !value)}
          style={({ pressed }) => ({
            minHeight: 44,
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 10,
            backgroundColor: p.subtle,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={p.primary} />
          <T translate={false} size={12} bold color={p.primary} style={{ flexShrink: 1 }}>
            {toggleLabel}
          </T>
        </Pressable>
      </View>
      {expanded && (
        <T
          testID={`hizb_translation_${number}`}
          translate={false}
          accessibilityLanguage={language}
          size={14}
          style={{ textAlign: 'left', writingDirection: 'ltr', marginBottom: 4 }}
        >
          {getAyahTranslation(ayah, language)}
        </T>
      )}
    </View>
  );
}
