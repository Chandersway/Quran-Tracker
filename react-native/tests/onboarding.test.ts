import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adjacentStep,
  DEMO_DURATION,
  freshDemoTimer,
  onboardingGuide,
  onboardingSteps,
  resolveOnboardingStep,
  sampleDemoTimer,
  toggleDemoTimer,
  validDemoPlan,
} from '../src/domain/onboarding';
import { hifzCardColors, hifzScoreColors } from '../src/domain/hifzPresentation';
import { translate } from '../src/i18n';

test('stable onboarding checkpoints resume by ID and advance in source order', () => {
  assert.equal(resolveOnboardingStep('planning'), 'planning');
  assert.equal(resolveOnboardingStep('reading'), 'reading');
  assert.equal(resolveOnboardingStep('obsolete'), 'overview');
  assert.equal(adjacentStep('hifz', 1), 'mushaf');
  assert.equal(adjacentStep('personalize', 1), null);
  assert.equal(adjacentStep('overview', -1), null);
});
test('demo timer pauses without charging time away and restarts after completion', () => {
  const started = toggleDemoTimer(freshDemoTimer(), 1000);
  const paused = toggleDemoTimer(started, 6500);
  assert.equal(paused.remainingMs, DEMO_DURATION - 5500);
  assert.deepEqual(sampleDemoTimer(paused, 100000), paused);
  const resumed = toggleDemoTimer(paused, 100000);
  const done = sampleDemoTimer(resumed, 100000 + DEMO_DURATION);
  assert.equal(done.remainingMs, 0);
  assert.equal(done.startedAt, null);
  assert.equal(toggleDemoTimer(done, 2000000).remainingMs, DEMO_DURATION);
});
test('demo scheduling rejects past dates and elapsed reminders without scheduling anything', () => {
  const now = new Date(2026, 10, 13, 18, 30);
  assert.equal(validDemoPlan('2026-11-12', 1200, false, now), false);
  assert.equal(validDemoPlan('2026-11-13', 1080, true, now), false);
  assert.equal(validDemoPlan('2026-11-13', 1080, false, now), true);
  assert.equal(validDemoPlan('2026-11-14', 1080, true, now), true);
  assert.equal(validDemoPlan('2026-02-30', 1080, true, now), false);
});

test('the introduction explains every main feature with where-to-find and how-it-works copy', () => {
  assert.deepEqual(
    [...onboardingSteps],
    [
      'overview',
      'reading',
      'hifz',
      'mushaf',
      'audio',
      'notes',
      'statistics',
      'planning',
      'pomodoro',
      'groups',
      'personalize',
    ],
  );
  for (const step of onboardingSteps) {
    const guide = onboardingGuide(step);
    assert.ok(guide.tips.length >= 2, step);
    for (const key of [guide.title, guide.description, guide.where, ...guide.tips])
      for (const locale of ['nl', 'en', 'ar'] as const) {
        const text = translate(key, locale);
        assert.notEqual(text, key, `${key}/${locale}`);
        assert.ok(!/%[sd]/.test(text), `${key}/${locale} has no unfilled placeholder`);
      }
  }
  // Steps that existed before keep their curated Kotlin heading.
  assert.equal(onboardingGuide('hifz').title, 'onboarding.hifz.title');
  assert.equal(onboardingGuide('notes').title, 'ui.guide.notes.title');
});

test('the guide names the details users missed: notes import/export, hifz colours and statistics export', () => {
  const nl = (step: Parameters<typeof onboardingGuide>[0]) =>
    onboardingGuide(step)
      .tips.map((key) => translate(key, 'nl'))
      .join(' ');
  assert.match(nl('notes'), /Exporteren/);
  assert.match(nl('notes'), /Importeren/);
  assert.match(nl('notes'), /JSON/);
  assert.match(translate(onboardingGuide('hifz').where, 'nl'), /lang ingedrukt/);
  assert.match(nl('hifz'), /0 tot 100/);
  assert.match(nl('hifz'), /rood/);
  assert.match(nl('hifz'), /groen/);
  assert.match(nl('statistics'), /\.xlsx/);
  for (const sheet of ['Overzicht', 'Geschiedenis', 'Per dag', 'Hizb'])
    assert.ok(nl('statistics').includes(sheet), sheet);
  assert.match(nl('personalize'), /Uitleg van de app/);
});

test('hifz colour legend matches the ten score buckets the lists use', () => {
  assert.equal(hifzScoreColors.length, 10);
  hifzScoreColors.forEach((color, bucket) => {
    const tint = hifzCardColors({ hasHifzScore: true, progress: bucket * 10 + 1 }, true);
    assert.equal(tint?.borderColor, color);
  });
  assert.equal(hifzCardColors({ hasHifzScore: true, progress: 0 }, true), undefined);
});
