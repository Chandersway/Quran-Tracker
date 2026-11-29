import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import type { Backend } from '../../../services/backend/backend';
import type { Group } from '../../../services/backend/types';
import type { GroupLeaderboardRow } from '../../../services/groups/groupTypes';
import { canShareGroupProgress, groupProgressInput } from '../../../services/groups/groupProgress';
import { useI18n } from '../../../i18n';
import { Button, Card, Empty, Field, Notice, Segments, T } from '../../../shared/components';
import { permitted, ResourceState, useGroupResource } from './groupUi';
import { groupProgressText, groupReadingLabel } from '../groupProgressCopy';
import { GroupProgressSummary } from './GroupProgressSummary';
import { GroupMemberReadingSheet } from './GroupMemberReadingSheet';
import { GroupLeaderboard, type LeaderboardPeriod } from './GroupLeaderboard';

export function GroupProgressPanel({
  backend,
  group,
  accountId,
}: {
  backend: Backend;
  group: Group;
  /** The signed-in reader, highlighted as "You" in the ranking. */
  accountId?: string;
}) {
  const { t, format, locale } = useI18n();
  const resource = useGroupResource(
    () => backend.groups.listLeaderboard(group.code),
    [backend, group.code],
    [] as GroupLeaderboardRow[],
  );
  const [period, setPeriod] = useState<LeaderboardPeriod>('total');
  const [member, setMember] = useState<GroupLeaderboardRow | null>(null);
  const [unit, setUnit] = useState('page');
  const [amount, setAmount] = useState('1');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState('');
  const saving = useRef(false);
  const canShare = canShareGroupProgress(group);
  let input: ReturnType<typeof groupProgressInput> | null = null;
  try {
    input = groupProgressInput(unit, amount, reference);
  } catch {
    /* Keep incomplete form editable. */
  }
  const shareMessage =
    message.trim() ||
    (input
      ? format(
          'app.groupReadProgressMessage',
          groupReadingLabel({ ...input, user_id: '', occurred_on: '' }, locale, t, format),
        )
      : '');
  async function save(share: boolean) {
    if (saving.current || resource.busy) return;
    saving.current = true;
    setSaved('');
    try {
      await resource.run(async () => {
        if (!permitted(group, 'progress.create') || (share && !canShare))
          throw new Error('GROUP_PROGRESS_FORBIDDEN');
        const value = groupProgressInput(unit, amount, reference);
        await backend.groups.recordProgress(
          group.code,
          value.unit,
          value.amount,
          value.source,
          share,
          share ? shareMessage : undefined,
        );
        setMessage('');
        setSaved(
          share
            ? format('app.groupProgressShared', group.name)
            : groupProgressText('saved', locale),
        );
      }, 'app.groupProgressShareFailed');
    } finally {
      saving.current = false;
    }
  }
  return (
    <View style={{ gap: 14 }}>
      <ResourceState {...resource} onRetry={() => void resource.reload()} />
      <Segments
        value={period}
        options={[
          { value: 'total', label: t('app.groupProgress.total') },
          { value: 'week', label: groupProgressText('last7', locale) },
          { value: 'month', label: groupProgressText('last30', locale) },
        ]}
        onChange={setPeriod}
      />
      <GroupLeaderboard
        rows={resource.value}
        period={period}
        accountId={accountId}
        onSelect={setMember}
      />
      {!resource.busy && !resource.error && !resource.value.length ? (
        <Empty
          icon="activity"
          title={t('groups.reading.empty')}
          message={t('groups.reading.scope')}
        />
      ) : null}
      {resource.value.length ? (
        <T muted size={11}>
          {groupProgressText('pointsExplain', locale)}
        </T>
      ) : null}
      <GroupProgressSummary group={group} rows={resource.value} />
      {permitted(group, 'progress.create') ? (
        <Card style={{ gap: 12 }}>
          <T size={17} bold>
            {t('app.groupProgress.addProgress')}
          </T>
          <Segments
            value={unit}
            options={['page', 'ayah', 'hizb', 'juz', 'surah', 'lesson', 'custom'].map((value) => ({
              value,
              label: t(`app.groupUnitOption.${value}`),
            }))}
            onChange={(value) => {
              setUnit(value);
              setReference('');
            }}
          />
          <Field
            label={t('app.groupAmount')}
            value={amount}
            onChangeText={setAmount}
            keyboardType="number-pad"
            maxLength={5}
          />
          {['hizb', 'juz', 'surah'].includes(unit) && Number(amount) === 1 ? (
            <Field
              label={t(
                unit === 'hizb'
                  ? 'app.groupHizbNumber'
                  : unit === 'juz'
                    ? 'app.groupJuzNumber'
                    : 'app.groupSurahNumber',
              )}
              value={reference}
              onChangeText={setReference}
              keyboardType="number-pad"
              maxLength={3}
            />
          ) : null}
          <Button
            title={groupProgressText('privateSave', locale)}
            loading={resource.busy}
            disabled={resource.busy || !input}
            onPress={() => void save(false)}
          />
          {canShare ? (
            <>
              <Field
                label={groupProgressText('shareOptional', locale)}
                value={message}
                onChangeText={setMessage}
                maxLength={500}
                multiline
              />
              <T muted size={13}>
                {groupProgressText('sharePreview', locale)}
              </T>
              <T translate={false}>{shareMessage}</T>
              <Button
                title={t('app.groupManagement.saveAndShare')}
                variant="secondary"
                disabled={resource.busy || !input}
                onPress={() => void save(true)}
              />
            </>
          ) : null}
          {saved ? <Notice message={saved} /> : null}
        </Card>
      ) : null}
      <GroupMemberReadingSheet member={member} onClose={() => setMember(null)} />
    </View>
  );
}
