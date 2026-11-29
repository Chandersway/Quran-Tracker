import React from 'react';
import { Pressable, View } from 'react-native';
import { useI18n } from '../../../i18n';
import type { GroupLeaderboardRow } from '../../../services/groups/groupTypes';
import { groupPeriodPages, groupStandings } from '../../../services/groups/groupMetrics';
import { T } from '../../../shared/components';
import { usePalette } from '../../../shared/theme';
import { groupProgressFormat, groupProgressText } from '../groupProgressCopy';
import { FeedAvatar } from './FeedAvatar';

export type LeaderboardPeriod = 'total' | 'week' | 'month';

export function leaderboardScore(row: GroupLeaderboardRow, period: LeaderboardPeriod): number {
  return period === 'week'
    ? row.weeklyPoints
    : period === 'month'
      ? row.monthlyPoints
      : row.totalPoints;
}

/**
 * Compact ranking: one slim row per reader with a thin bar showing how close they are to
 * the leader, so the top ten fit on a phone screen and the viewer sees their own place.
 */
export function GroupLeaderboard({
  rows,
  period,
  accountId,
  onSelect,
}: {
  rows: readonly GroupLeaderboardRow[];
  period: LeaderboardPeriod;
  accountId?: string;
  onSelect: (row: GroupLeaderboardRow) => void;
}) {
  const p = usePalette();
  const { t, locale } = useI18n();
  const { standings, me } = groupStandings(rows, (row) => leaderboardScore(row, period), accountId);
  if (!standings.length) return null;
  const number = (value: number) => value.toLocaleString(locale);
  const pointsShort = t('app.groupPointsShort');
  return (
    <View
      style={{
        borderRadius: 14,
        backgroundColor: p.surface,
        paddingHorizontal: 8,
        paddingVertical: 6,
      }}
    >
      {me ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: 8,
            paddingHorizontal: 6,
            paddingTop: 2,
            paddingBottom: 6,
          }}
        >
          <T bold size={13}>
            {groupProgressFormat('yourRank', locale, {
              rank: number(me.rank),
              total: number(me.total),
            })}
          </T>
          <T size={12} color={me.rank === 1 ? p.clay : p.muted} bold={me.rank === 1}>
            {me.rank === 1
              ? groupProgressText('youLead', locale)
              : groupProgressFormat('behindLeader', locale, { points: number(me.behindLeader) })}
          </T>
        </View>
      ) : null}
      {standings.map(({ row, rank, score, fraction, mine }) => {
        const leader = rank === 1 && score > 0;
        const podium = rank <= 3 && score > 0;
        const pages = groupPeriodPages(row, period === 'week' ? 7 : period === 'month' ? 30 : null);
        const label = [
          groupProgressFormat('rankLabel', locale, {
            rank: number(rank),
            name: row.displayName,
            points: number(score),
          }),
          mine ? groupProgressText('you', locale) : null,
          `${number(pages)} ${groupProgressText('pagesUnit', locale)}`,
          `${groupProgressText('streak', locale)} ${number(row.streak)}`,
          groupProgressText(row.activeToday ? 'readToday' : 'noReadingToday', locale),
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <Pressable
            key={row.userId}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onSelect(row)}
            style={({ pressed }) => ({
              minHeight: 48,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 6,
              paddingVertical: 5,
              borderRadius: 10,
              backgroundColor: mine ? p.subtle : 'transparent',
              opacity: pressed ? 0.65 : 1,
            })}
          >
            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: leader ? p.clay : podium ? p.lime : 'transparent',
              }}
            >
              <T
                translate={false}
                bold
                size={12}
                maxFontSizeMultiplier={1.4}
                color={leader ? p.onPrimary : podium ? p.onLime : p.muted}
              >
                {number(rank)}
              </T>
            </View>
            <FeedAvatar name={row.displayName} uri={row.avatarUrl} size={28} />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T
                  translate={false}
                  bold={mine || leader}
                  size={14}
                  numberOfLines={1}
                  style={{ flexShrink: 1 }}
                >
                  {row.displayName}
                </T>
                {mine ? (
                  <T
                    size={10}
                    bold
                    color={p.onPrimary}
                    style={{
                      backgroundColor: p.primary,
                      borderRadius: 6,
                      paddingHorizontal: 5,
                      overflow: 'hidden',
                    }}
                  >
                    {groupProgressText('you', locale)}
                  </T>
                ) : null}
                {row.activeToday ? (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: p.blue }} />
                ) : null}
              </View>
              <View
                style={{ height: 3, borderRadius: 2, backgroundColor: p.line, overflow: 'hidden' }}
              >
                <View
                  style={{
                    height: '100%',
                    width: `${Math.round(fraction * 100)}%`,
                    borderRadius: 2,
                    backgroundColor: leader ? p.clay : mine ? p.primary : p.blue,
                  }}
                />
              </View>
            </View>
            <View style={{ minWidth: 44, alignItems: 'flex-end' }}>
              <T translate={false} bold size={14}>
                {number(score)}
                <T translate={false} size={11} muted>
                  {` ${pointsShort}`}
                </T>
              </T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
