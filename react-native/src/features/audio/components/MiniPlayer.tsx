import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, PanResponder, Pressable, StyleSheet, View } from 'react-native';
import { Icon, IconButton, T } from '../../../shared/components';
import { usePalette } from '../../../shared/theme';
import { useI18n } from '../../../i18n';
import { chapterById } from '../../../content/quran';
import { riwayaCategory } from '../../../services/audio/audio-catalog';
import { useAudio } from '../providers/audioContext';
import { RepeatSheet } from './RepeatSheet';
import { selectionTitle } from '../model/audioLabels';
import { audioCopy } from '../model/audioCopy';

/** `#RRGGBB` plus alpha; other colour formats are returned unchanged. */
function translucent(color: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  return `${color}${Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, '0')}`;
}

/**
 * One compact, translucent row above the tabs: what is playing (surah, reciter
 * and riwaya), a labelled repeat pill, play/pause and stop. Tapping the title
 * or swiping up opens the full player page.
 */
export function MiniPlayer({ onOpen }: { onOpen: () => void }) {
  const audio = useAudio();
  const p = usePalette();
  const { t, format, locale } = useI18n();
  const [repeatOpen, setRepeatOpen] = useState(false);
  const open = useRef(onOpen);
  open.current = onOpen;
  const gesture = useMemo(() => {
    // RN resets dy when the parent takes over from a child Pressable. Retain the
    // movement that won the responder so a quick swipe can end immediately.
    let claimedDy = 0;
    const claim = (_: unknown, state: { dx: number; dy: number }) => {
      if (state.dy >= -10 || Math.abs(state.dy) <= Math.abs(state.dx)) return false;
      claimedDy = state.dy;
      return true;
    };
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        claimedDy = 0;
        return false;
      },
      onMoveShouldSetPanResponderCapture: claim,
      onMoveShouldSetPanResponder: claim,
      onPanResponderRelease: (_, state) => {
        if (claimedDy + state.dy < -24) open.current();
        claimedDy = 0;
      },
      onPanResponderTerminate: () => {
        claimedDy = 0;
      },
    });
  }, []);
  if (!audio.track) return null;
  const chapter = chapterById(audio.track.surah);
  const title = selectionTitle(audio.selectionRange, format) ?? chapter.name;
  const riwaya = riwayaCategory(audio.track.riwaya);
  const progress =
    audio.duration > 0 ? Math.max(0, Math.min(1, audio.position / audio.duration)) : 0;
  const repeating = audio.selection || audio.repeatEnabled;
  const repeatLabel = audio.selection
    ? audio.rounds
      ? `${audio.round}/${audio.rounds}`
      : '∞'
    : audio.repeatEnabled
      ? audioCopy(locale, 'repeatSurahShort')
      : audioCopy(locale, 'repeatHeading');
  return (
    <View
      testID="audio-mini-player"
      accessibilityLabel={t('ui.audio.player')}
      style={[
        styles.player,
        { backgroundColor: translucent(p.surface, 0.82), borderColor: translucent(p.line, 0.7) },
      ]}
      {...gesture.panHandlers}
    >
      <View style={{ height: 2, backgroundColor: translucent(p.line, 0.6) }}>
        <View style={{ height: 2, width: `${progress * 100}%`, backgroundColor: p.primary }} />
      </View>
      <View style={styles.row}>
        <Pressable
          testID="audio-mini-expand"
          accessibilityRole="button"
          accessibilityLabel={`${title}, ${audio.track.reciterName}, ${riwaya}. ${audioCopy(locale, 'openPlayer')}`}
          onPress={onOpen}
          style={{ flex: 1, minWidth: 0, minHeight: 52, justifyContent: 'center' }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <T translate={false} bold size={15} numberOfLines={1} style={{ flexShrink: 1 }}>
              {title}
            </T>
            <T arabic translate={false} size={15} color={p.primary} numberOfLines={1}>
              {chapter.nameAr}
            </T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T translate={false} muted size={12} numberOfLines={1} style={{ flexShrink: 1 }}>
              {audio.status === 'loading' ? `${t('audio.state.loading')} · ` : ''}
              {audio.track.reciterName}
            </T>
            <View
              testID="audio-mini-riwaya"
              style={[styles.badge, { backgroundColor: translucent(p.subtle, 0.9) }]}
            >
              <T translate={false} bold size={10} color={p.primary}>
                {riwaya}
              </T>
            </View>
          </View>
        </Pressable>
        {audio.status === 'loading' ? <ActivityIndicator size="small" color={p.primary} /> : null}
        <Pressable
          testID="audio-mini-repeat"
          accessibilityRole="button"
          accessibilityLabel={`${audioCopy(locale, 'repeatHeading')}: ${repeatLabel}`}
          accessibilityState={{ selected: repeating }}
          onPress={() => setRepeatOpen(true)}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: repeating ? p.primary : translucent(p.subtle, 0.9),
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <Icon name="repeat" size={15} color={repeating ? p.onPrimary : p.primary} />
          <T translate={false} bold size={12} color={repeating ? p.onPrimary : p.primary}>
            {repeatLabel}
          </T>
        </Pressable>
        <IconButton
          name={audio.isPlaying ? 'pause' : 'play'}
          label={t(audio.isPlaying ? 'app.quranAudioPause' : 'app.quranAudioPlay')}
          onPress={audio.isPlaying ? audio.pause : audio.resume}
          selected
        />
        <IconButton name="x" label={t('app.quranAudioStop')} onPress={audio.stop} />
      </View>
      {audio.error && (
        <T
          accessibilityRole="alert"
          size={12}
          color={p.danger}
          style={{ paddingHorizontal: 12, paddingBottom: 6 }}
        >
          {t(audio.error)}
        </T>
      )}
      {repeatOpen ? (
        <RepeatSheet
          key={audio.track.surah}
          visible
          onClose={() => setRepeatOpen(false)}
          surah={audio.track.surah}
          warsh={/warsh|ورش/i.test(audio.track.riwaya)}
        />
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  player: {
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingStart: 14, paddingEnd: 2 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  pill: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 18,
  },
});
