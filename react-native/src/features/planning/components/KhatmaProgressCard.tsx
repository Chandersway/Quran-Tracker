import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useAppNavigation } from '../../../app/navigation/types';
import { completionPercent, khatmaOverview } from '../../../domain/khatmaProgress';
import { useI18n } from '../../../i18n';
import { Icon, T } from '../../../shared/components';
import { ProgressRing } from '../../../shared/components/ProgressRing';
import { usePalette } from '../../../shared/theme';
import { useAppStore } from '../../../state/store';
import { khatmaCopy } from '../model/khatmaCopy';

/** Plan-tab entry to the manual khatma completion page. */
export function KhatmaProgressCard() {
  const p = usePalette();
  const nav = useAppNavigation();
  const { state } = useAppStore();
  const { locale } = useI18n();
  const overview = useMemo(() => khatmaOverview(state.khatmaProgress), [state.khatmaProgress]);
  const percent = completionPercent(overview.fraction);
  const hint =
    overview.readAyahs > 0
      ? khatmaCopy(
          locale,
          'shortcutHint',
          percent.toLocaleString(locale),
          overview.remainingPages.toLocaleString(locale),
        )
      : khatmaCopy(locale, 'shortcutEmpty');
  const title = khatmaCopy(locale, 'title');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      testID="plan-khatma-progress"
      onPress={() => nav.navigate('Khatma')}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 16,
        marginTop: 24,
        borderRadius: 16,
        backgroundColor: p.surface,
        borderWidth: 1,
        borderColor: p.line,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <ProgressRing
        size={64}
        value={overview.fraction}
        label={title}
        primary={`${percent.toLocaleString(locale)}%`}
      />
      <View style={{ flex: 1, gap: 2 }}>
        <T bold size={18}>
          {title}
        </T>
        <T muted size={13}>
          {hint}
        </T>
      </View>
      <Icon name="chevron-right" size={22} color={p.primary} mirrorInRtl />
    </Pressable>
  );
}
