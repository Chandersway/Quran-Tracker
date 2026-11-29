import React from 'react';
import { View } from 'react-native';
import { useI18n } from '../../../i18n';
import type { Group } from '../../../services/backend/types';
import type { GroupLeaderboardRow, GroupProgressEntry } from '../../../services/groups/groupTypes';
import {
  groupDashboard,
  groupGoalProgress,
  groupReadingTotals,
} from '../../../services/groups/groupMetrics';
import { Card, ProgressBar, T } from '../../../shared/components';
import { usePalette } from '../../../shared/theme';
import { groupProgressText } from '../groupProgressCopy';

/** Inline value + label pairs that wrap, instead of large stat tiles. */
function Metrics({ values }: { values: { label: string; value: number }[] }) {
  const { locale } = useI18n();
  const p = usePalette();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {values.map(({ label, value }) => (
        <View
          key={label}
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            gap: 4,
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 8,
            backgroundColor: p.subtle,
          }}
        >
          <T translate={false} bold size={13}>
            {value.toLocaleString(locale)}
          </T>
          <T translate={false} muted size={11}>
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}

export function GroupReadingTotals({ entries }: { entries: readonly GroupProgressEntry[] }) {
  const { t, locale } = useI18n();
  const totals = groupReadingTotals(entries);
  return (
    <Metrics
      values={[
        { label: groupProgressText('readings', locale), value: totals.readings },
        { label: groupProgressText('pageEquivalent', locale), value: totals.pages },
        { label: t('app.groupUnitOption.ayahs'), value: totals.ayahs },
        { label: t('app.groupUnitOption.juzs'), value: totals.juz },
        { label: t('app.groupUnitOption.hizbs'), value: totals.hizb },
        { label: t('app.groupUnitOption.surahs'), value: totals.surah },
      ]}
    />
  );
}

export function GroupProgressSummary({
  group,
  rows,
}: {
  group: Group;
  rows: readonly GroupLeaderboardRow[];
}) {
  const { t, locale } = useI18n();
  const p = usePalette();
  const totals = groupDashboard(rows);
  const goal = groupGoalProgress(rows, group);
  const optional = (label: string, value: number) => (value > 0 ? [{ label, value }] : []);
  return (
    <Card ornament={false} style={{ gap: 10, padding: 14 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T bold size={14} style={{ flex: 1 }}>
            {t('groups.detail.groupGoal')}
          </T>
          <T translate={false} bold={!!goal.target} muted={!goal.target} size={13}>
            {goal.target
              ? `${goal.achieved.toLocaleString(locale)} / ${goal.target.toLocaleString(locale)} ${t(`app.groupUnitOption.${group.progress_unit}`)}`
              : t('app.groupGoalText.noFixedGoal')}
          </T>
        </View>
        {goal.target ? (
          <>
            <ProgressBar
              value={goal.fraction}
              label={t('app.groupProgress.groupProgress')}
              height={4}
            />
            <T muted size={11}>
              {t(`app.groupGoalText.${group.goal_period}`)}
            </T>
          </>
        ) : null}
      </View>
      <View style={{ height: 1, backgroundColor: p.line }} />
      <View style={{ gap: 6 }}>
        <T bold size={14}>
          {t('groups.detail.communityProgress')}
        </T>
        <Metrics
          values={[
            { label: t('group.totalPoints'), value: totals.points },
            { label: t('group.activeToday'), value: totals.activeToday },
            { label: groupProgressText('readings', locale), value: totals.readings },
            { label: groupProgressText('pageEquivalent', locale), value: totals.pages },
            // Unit totals that are still zero only add noise; they appear once read.
            ...optional(t('app.groupUnitOption.juzs'), totals.juz),
            ...optional(t('app.groupUnitOption.hizbs'), totals.hizb),
            ...optional(t('app.groupUnitOption.surahs'), totals.surah),
          ]}
        />
        <T muted size={11}>
          {groupProgressText('utcDays', locale)}
        </T>
      </View>
    </Card>
  );
}
