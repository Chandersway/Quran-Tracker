import React, { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useAudio } from '../providers/audioContext';
import { RepeatSheet } from './RepeatSheet';
import { playbackSpeeds } from '../../../domain/audioPlayback';
import {
  Button,
  Icon,
  IconButton,
  Notice,
  Row,
  Section,
  Segments,
  T,
  s,
} from '../../../shared/components';
import { usePalette } from '../../../shared/theme';
import { useI18n } from '../../../i18n';
import { chapterById } from '../../../content/quran';
import { riwayaCategory } from '../../../services/audio/audio-catalog';
import { AudioSeekBar } from './AudioSeekBar';
import { MediaSettingsSheet } from './MediaSettings';
import { audioTime, selectionTitle } from '../model/audioLabels';
import { audioCopy } from '../model/audioCopy';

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
      <T arabic translate={false} size={32} color={p.primary} style={{ textAlign: 'center' }}>
        {chapter.nameAr}
      </T>
      <T translate={false} bold size={18} style={{ textAlign: 'center' }}>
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
          gap: 8,
          minHeight: 44,
          marginTop: 4,
          paddingHorizontal: 12,
          borderRadius: 22,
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
      <View style={{ marginTop: 12 }}>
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
      <View style={[s.row, { justifyContent: 'space-between', marginVertical: 8 }]}>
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
        <Button
          testID="player-play"
          title={t(audio.isPlaying ? 'app.quranAudioPause' : 'app.quranAudioPlay')}
          icon={audio.isPlaying ? 'pause' : 'play'}
          loading={audio.status === 'loading'}
          onPress={audio.isPlaying ? audio.pause : audio.resume}
        />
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
      <View style={[s.row, { gap: 8, marginTop: 8 }]}>
        <Icon name="repeat" size={18} color={p.primary} />
        <T translate={false} bold size={16} style={{ flex: 1 }}>
          {audioCopy(locale, 'repeatHeading')}
        </T>
      </View>
      {audio.selection ? (
        <View style={{ gap: 8, marginTop: 6 }}>
          <T translate={false} size={13}>
            {audioCopy(locale, 'repeatSelectionActive')} ·{' '}
            {audio.rounds ? format('repeat.round', audio.round, audio.rounds) : t('repeat.forever')}{' '}
            · {audio.queueIndex + 1}/{audio.queueLength}
          </T>
          <Button
            testID="player-repeat-passage"
            title={audioCopy(locale, 'otherVerses')}
            icon="repeat"
            variant="secondary"
            onPress={() => setRepeatOpen(true)}
          />
        </View>
      ) : (
        <Segments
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
        style={[s.row, { minHeight: 48, gap: 6, marginTop: 8 }]}
      >
        <Icon name={more ? 'chevron-up' : 'chevron-down'} size={16} color={p.primary} />
        <T translate={false} bold size={13} color={p.primary}>
          {audioCopy(locale, more ? 'fewerOptions' : 'moreOptions')}
        </T>
      </Pressable>
      {more ? (
        <>
          <Section title={t('app.quranAudioPlaybackSpeed')} />
          <Segments
            value={String(audio.rate)}
            onChange={(value) => audio.setRate(Number(value))}
            options={playbackSpeeds.map((value) => ({
              value: String(value),
              label: format('app.quranAudioPlaybackSpeedValue', value),
            }))}
          />
          <Section title={t('audio.skipInterval')} />
          <Segments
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
          <Section
            title={
              audio.sleepEndsAt
                ? format(
                    'audio.sleepTimerActive',
                    Math.max(0, Math.ceil((audio.sleepEndsAt - now) / 60_000)),
                  )
                : t('audio.sleepTimer')
            }
          />
          <Segments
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
            style={{ marginTop: 16 }}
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
