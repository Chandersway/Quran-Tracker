import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, View } from 'react-native';
import { useAudio } from '../providers/audioContext';
import { RepeatSheet } from './RepeatSheet';
import { playbackSpeeds } from '../../../domain/audioPlayback';
import { Button, Icon, IconButton, Notice, Row, Segments, T, s } from '../../../shared/components';
import { usePalette } from '../../../shared/theme';
import { useI18n } from '../../../i18n';
import { chapterById } from '../../../content/quran';
import { riwayaCategory } from '../../../services/audio/audio-catalog';
import { AudioSeekBar } from './AudioSeekBar';
import { MediaSettingsSheet } from './MediaSettings';
import { audioTime, selectionTitle } from '../model/audioLabels';
import { audioCopy } from '../model/audioCopy';

function Label({ children }: { children: React.ReactNode }) {
  return (
    <T translate={false} muted bold size={12} style={{ marginTop: 10 }}>
      {children}
    </T>
  );
}

/**
 * The full player, kept compact: what is playing (surah, reciter, riwaya),
 * the timeline, one control row and a three-way repeat choice. Less frequent
 * settings sit behind "More options".
 */
export function AudioPlayerPanel({ onStopped }: { onStopped: () => void }) {
  const audio = useAudio();
  const p = usePalette();
  const { t, format, locale } = useI18n();
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [recitersOpen, setRecitersOpen] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!audio.sleepEndsAt || !more) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [audio.sleepEndsAt, more]);
  if (!audio.track) return null;
  const chapter = chapterById(audio.track.surah);
  const elapsed = Math.min(audio.duration, audio.position);
  const riwaya = riwayaCategory(audio.track.riwaya);
  const nextRate =
    playbackSpeeds[
      (playbackSpeeds.indexOf(audio.rate as (typeof playbackSpeeds)[number]) + 1) %
        playbackSpeeds.length
    ]!;
  return (
    <>
      <T arabic translate={false} size={26} color={p.primary} style={{ textAlign: 'center' }}>
        {chapter.nameAr}
      </T>
      <T translate={false} bold size={16} style={{ textAlign: 'center' }}>
        {selectionTitle(audio.selectionRange, format) ?? chapter.name}
      </T>
      <Pressable
        testID="player-reciter"
        accessibilityRole="button"
        accessibilityLabel={`${audioCopy(locale, 'changeReciter')}: ${audio.track.reciterName}, ${audio.track.riwaya}`}
        onPress={() => setRecitersOpen(true)}
        style={({ pressed }) => ({
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          minHeight: 32,
          marginTop: 4,
          paddingHorizontal: 10,
          borderRadius: 16,
          backgroundColor: p.subtle,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <T translate={false} size={13} numberOfLines={1} style={{ flexShrink: 1 }}>
          {audio.track.reciterName}
        </T>
        <View
          style={{
            borderRadius: 6,
            paddingHorizontal: 6,
            paddingVertical: 1,
            backgroundColor: p.primary,
          }}
        >
          <T translate={false} bold size={11} color={p.onPrimary}>
            {riwaya}
          </T>
        </View>
        <Icon name="chevron-down" size={16} color={p.primary} />
      </Pressable>
      {audio.status === 'loading' || audio.status === 'paused' || audio.status === 'completed' ? (
        <T muted size={12} style={{ textAlign: 'center', marginTop: 6 }}>
          {t(
            audio.status === 'loading'
              ? 'audio.state.loading'
              : audio.status === 'paused'
                ? 'audio.state.paused'
                : 'audio.state.completed',
          )}
        </T>
      ) : null}
      <View style={{ marginTop: 8 }}>
        <AudioSeekBar />
      </View>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <T translate={false} size={12} muted>
          {audioTime(elapsed)}
        </T>
        <T translate={false} size={12} muted>
          {audioTime(audio.duration)}
        </T>
      </View>
      <View style={[s.row, { justifyContent: 'space-between', marginVertical: 2 }]}>
        <Pressable
          testID="player-speed"
          accessibilityRole="button"
          accessibilityLabel={`${t('app.quranAudioPlaybackSpeed')}: ${audio.rate}×`}
          onPress={() => audio.setRate(nextRate)}
          style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <T translate={false} bold size={14}>
            {audio.rate}×
          </T>
        </Pressable>
        <IconButton
          name="rewind"
          label={format('audio.skipBack', audio.skipInterval)}
          onPress={() => {
            void audio.seek(audio.position - audio.skipInterval);
          }}
        />
        <Pressable
          testID="player-play"
          accessibilityRole="button"
          accessibilityLabel={t(audio.isPlaying ? 'app.quranAudioPause' : 'app.quranAudioPlay')}
          accessibilityState={{ busy: audio.status === 'loading' }}
          onPress={audio.isPlaying ? audio.pause : audio.resume}
          style={({ pressed }) => ({
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: p.primary,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          {audio.status === 'loading' ? (
            <ActivityIndicator color={p.onPrimary} />
          ) : (
            <Icon name={audio.isPlaying ? 'pause' : 'play'} size={24} color={p.onPrimary} />
          )}
        </Pressable>
        <IconButton
          name="fast-forward"
          label={format('audio.skipForward', audio.skipInterval)}
          onPress={() => {
            void audio.seek(audio.position + audio.skipInterval);
          }}
        />
        <IconButton
          name="square"
          label={t('app.quranAudioStop')}
          onPress={() => {
            audio.stop();
            onStopped();
          }}
        />
      </View>
      {audio.error && <Notice error message={t(audio.error)} onRetry={audio.resume} />}
      <View style={[s.row, { gap: 6, marginTop: 6 }]}>
        <Icon name="repeat" size={15} color={p.primary} />
        <T translate={false} bold size={13} style={{ flex: 1 }}>
          {audioCopy(locale, 'repeatHeading')}
        </T>
      </View>
      {audio.selection ? (
        <View style={{ gap: 6, marginTop: 4 }}>
          <T translate={false} size={12}>
            {audioCopy(locale, 'repeatSelectionActive')} ·{' '}
            {audio.rounds ? format('repeat.round', audio.round, audio.rounds) : t('repeat.forever')}{' '}
            · {audio.queueIndex + 1}/{audio.queueLength}
          </T>
          <Pressable
            testID="player-repeat-passage"
            accessibilityRole="button"
            onPress={() => setRepeatOpen(true)}
            style={({ pressed }) => [
              s.row,
              {
                alignSelf: 'flex-start',
                gap: 6,
                minHeight: 34,
                paddingHorizontal: 12,
                borderRadius: 16,
                backgroundColor: p.subtle,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Icon name="repeat" size={14} color={p.primary} />
            <T translate={false} bold size={13} color={p.primary}>
              {audioCopy(locale, 'otherVerses')}
            </T>
          </Pressable>
        </View>
      ) : (
        <Segments
          size="compact"
          value={audio.repeatEnabled ? 'surah' : 'off'}
          onChange={(value) => {
            if (value === 'verses') setRepeatOpen(true);
            else audio.setRepeat(value === 'surah');
          }}
          options={[
            { value: 'off', label: audioCopy(locale, 'repeatOff') },
            { value: 'surah', label: audioCopy(locale, 'repeatSurahShort') },
            { value: 'verses', label: `${audioCopy(locale, 'repeatVersesShort')}…` },
          ]}
        />
      )}
      <Pressable
        testID="player-more"
        accessibilityRole="button"
        accessibilityState={{ expanded: more }}
        onPress={() => setMore((value) => !value)}
        style={[s.row, { minHeight: 40, gap: 6, marginTop: 2 }]}
      >
        <Icon name={more ? 'chevron-up' : 'chevron-down'} size={16} color={p.primary} />
        <T translate={false} bold size={13} color={p.primary}>
          {audioCopy(locale, more ? 'fewerOptions' : 'moreOptions')}
        </T>
      </Pressable>
      {more ? (
        <>
          <Label>{t('app.quranAudioPlaybackSpeed')}</Label>
          <Segments
            size="compact"
            value={String(audio.rate)}
            onChange={(value) => audio.setRate(Number(value))}
            options={playbackSpeeds.map((value) => ({
              value: String(value),
              label: format('app.quranAudioPlaybackSpeedValue', value),
            }))}
          />
          <Label>{t('audio.skipInterval')}</Label>
          <Segments
            size="compact"
            value={String(audio.skipInterval)}
            onChange={(value) => audio.setSkipInterval(Number(value))}
            options={[5, 10].map((value) => ({
              value: String(value),
              label: format('audio.seconds', value),
            }))}
          />
          <Row
            title={t('audio.autoplay')}
            subtitle={t('audio.autoplayDescription')}
            trailing={
              <Switch
                accessibilityLabel={t('audio.autoplay')}
                value={audio.autoplayEnabled}
                onValueChange={audio.setAutoplay}
              />
            }
          />
          <Label>
            {audio.sleepEndsAt
              ? format(
                  'audio.sleepTimerActive',
                  Math.max(0, Math.ceil((audio.sleepEndsAt - now) / 60_000)),
                )
              : t('audio.sleepTimer')}
          </Label>
          <Segments
            size="compact"
            value={
              audio.sleepEndsAt ? String(Math.ceil((audio.sleepEndsAt - now) / 60_000)) : 'off'
            }
            onChange={(value) => {
              setNow(Date.now());
              audio.setSleepTimer(value === 'off' ? null : Number(value));
            }}
            options={[
              { value: 'off', label: t('audio.off') },
              ...[15, 30, 60].map((value) => ({
                value: String(value),
                label: format('audio.minutes', value),
              })),
            ]}
          />
          <Button
            title={t('app.media')}
            icon="headphones"
            variant="secondary"
            onPress={() => setMediaOpen(true)}
            style={{ marginTop: 12, minHeight: 40, paddingVertical: 8 }}
          />
        </>
      ) : null}
      {recitersOpen ? (
        <MediaSettingsSheet
          recitersOnly
          visible
          onClose={() => setRecitersOpen(false)}
          surah={audio.track.surah}
        />
      ) : null}
      {mediaOpen ? (
        <MediaSettingsSheet visible onClose={() => setMediaOpen(false)} surah={audio.track.surah} />
      ) : null}
      {repeatOpen ? (
        <RepeatSheet
          key={audio.track.surah}
          visible
          onClose={() => setRepeatOpen(false)}
          surah={audio.track.surah}
          warsh={/warsh|ورش/i.test(audio.track.riwaya)}
        />
      ) : null}
    </>
  );
}
