import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScale,
  computeHeroParallaxY,
  computeCountdownPrice,
  computeLampPlacement,
  computeLineArtPlacement,
  computeGiantWordFontSize,
  computeGiantWordIntroTransform,
  computeStripLayout,
  seededStripRandoms,
  easeInOutCubic,
  easeOutCubic,
  formatNumberSpaces,
  formatDA,
  generateOrderRef,
} from './math';
import {
  LAYOUT_LANDSCAPE,
  LAYOUT_PORTRAIT,
  STEP_COOLDOWN_MS,
} from './constants';
import {
  createWheelState,
  createStepQueueState,
  processWheelEvent,
  evaluateStepRequest,
} from './wheel';

function simulateWheelSequence(
  events: Array<{ time: number; deltaY: number; deltaX?: number; deltaMode?: number }>
): number {
  const wheel = createWheelState();
  const queue = createStepQueueState();
  let steps = 0;
  let pendingTimerAt: number | null = null;

  const flushPending = (upToTime: number) => {
    while (pendingTimerAt !== null && pendingTimerAt <= upToTime) {
      const fireAt = pendingTimerAt;
      pendingTimerAt = null;
      const dir = queue.pendingDir;
      if (dir !== null) {
        queue.pendingDir = null;
        queue.lastStep = fireAt;
        wheel.lastStep = fireAt;
        steps += dir;
      }
    }
  };

  for (const ev of events) {
    flushPending(ev.time);
    const dir = processWheelEvent(wheel, {
      deltaY: ev.deltaY,
      deltaX: ev.deltaX ?? 0,
      deltaMode: ev.deltaMode ?? 0,
      innerHeight: 810,
      now: ev.time,
    });
    if (dir !== 0) {
      const decision = evaluateStepRequest(queue, dir, ev.time, true);
      if (decision.action === 'fire') {
        wheel.lastStep = ev.time;
        steps += dir;
      } else if (decision.action === 'queue') {
        pendingTimerAt = ev.time + decision.delayMs;
      }
    }
  }
  if (pendingTimerAt !== null) {
    flushPending(pendingTimerAt + 1);
  }
  return Math.min(3, Math.max(0, steps));
}

test('wheel: a single notch moves 1 section', () => {
  const section = simulateWheelSequence([{ time: 0, deltaY: 100 }]);
  assert.equal(section, 1);
});

test('wheel: spun at 100 every 70 ms for 4.5 s walks to the end', () => {
  const events: Array<{ time: number; deltaY: number }> = [];
  for (let t = 0; t <= 4500; t += 70) {
    events.push({ time: t, deltaY: 100 });
  }
  assert.equal(simulateWheelSequence(events), 3);
});

test('wheel: one decaying flick moves 1', () => {
  const deltas = [60, 52, 44, 36, 28, 22, 16, 12, 8, 5, 3, 2];
  const events = deltas.map((d, i) => ({ time: i * 16, deltaY: d }));
  assert.equal(simulateWheelSequence(events), 1);
});

test('wheel: two overlapping flicks move 2', () => {
  const events = [
    { time: 0, deltaY: 40 },
    { time: 20, deltaY: 32 },
    { time: 40, deltaY: 20 },
    { time: 60, deltaY: 14 },
    { time: 80, deltaY: 9 },
    // Second flick spikes before silence
    { time: 100, deltaY: 55 },
    { time: 120, deltaY: 42 },
    { time: 140, deltaY: 26 },
    { time: 160, deltaY: 14 },
  ];
  assert.equal(simulateWheelSequence(events), 2);
});

test('wheel: a 3 s steady drag moves 3', () => {
  const events: Array<{ time: number; deltaY: number }> = [];
  for (let t = 0; t <= 3350; t += 50) {
    events.push({ time: t, deltaY: 20 });
  }
  assert.equal(simulateWheelSequence(events), 3);
});

test('wheel: respects intro gate before 3300ms', () => {
  const queue = createStepQueueState();
  const res = evaluateStepRequest(queue, 1, 1000, false);
  assert.equal(res.action, 'ignore');
  const res2 = evaluateStepRequest(queue, 1, 3500, true);
  assert.equal(res2.action, 'fire');
  const res3 = evaluateStepRequest(queue, 1, 3500 + STEP_COOLDOWN_MS - 100, true);
  assert.equal(res3.action, 'queue');
  assert.equal(res3.delayMs, 100);
});

test('scale: picks portrait frame under 820px width or < 1.05 ratio', () => {
  assert.equal(computeScale(1440, 810).portrait, false);
  assert.equal(computeScale(1440, 900).portrait, false);
  assert.equal(computeScale(768, 1024).portrait, true);
  assert.equal(computeScale(819, 600).portrait, true);
  assert.equal(computeScale(1000, 1000).portrait, true);
  assert.equal(computeScale(390, 844).portrait, true);

  const land = computeScale(1440, 810);
  assert.equal(land.X, 1);
  assert.equal(land.Y, 1);
  assert.equal(land.S, 1);
});

test('lamp and line-art placements match design formulas', () => {
  const metrics = computeScale(1440, 810);
  const L3 = computeLampPlacement(LAYOUT_LANDSCAPE.s0.L3, metrics);
  assert.equal(L3.w, 375);
  assert.ok(Math.abs(L3.left - (768 - 375 / 2)) < 0.001);
  assert.equal(L3.cordColour, '#C88F6F');
  assert.ok(L3.cordWidth >= 1.5);

  const LA = computeLineArtPlacement(LAYOUT_LANDSCAPE.s3.LA, metrics);
  assert.equal(LA.w, 306);
  assert.equal(LA.h, 300);
  assert.equal(LA.left, 909 - 153);
  assert.equal(LA.top, 330 - 282);
  assert.ok(Math.abs(LA.strokeWidth - 1.6) < 0.001);

  const port = computeScale(390, 844);
  const portL1 = computeLampPlacement(LAYOUT_PORTRAIT.s0.L1, port);
  assert.ok(Math.abs(portL1.fadeTop - (3000 - portL1.top + 58)) < 0.01);
});

test('parallax, DA formatting, order ref, countdown, easing, giant word and seeded strip PRNG', () => {
  assert.equal(computeHeroParallaxY(0, 810), 0);
  assert.ok(Math.abs(computeHeroParallaxY(1, 810) - -0.82 * 810) < 0.001);
  assert.equal(computeHeroParallaxY(2.5, 810), -0.82 * 810);

  assert.equal(formatNumberSpaces(24900), '24 900');
  assert.equal(formatNumberSpaces(26800), '26 800');
  assert.equal(formatDA(24900), '24 900 DA');
  assert.equal(formatDA(49800), '49 800 DA');
  assert.equal(generateOrderRef(0), 'OV-1000');
  assert.equal(generateOrderRef(0.5), 'OV-5500');
  assert.match(generateOrderRef(), /^OV-\d{4}$/);

  assert.equal(computeCountdownPrice(0), 26800);
  assert.equal(computeCountdownPrice(300), 26800);
  assert.equal(computeCountdownPrice(1100), 24900);
  assert.equal(computeCountdownPrice(1500), 24900);
  const mid = computeCountdownPrice(700);
  assert.ok(mid > 24900 && mid < 26800);

  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);

  assert.equal(computeGiantWordFontSize(692, 200, 1), 346);
  assert.ok(Math.abs(computeGiantWordIntroTransform(1440, 48, 692, 0.345) - (720 - (48 + 692 * 0.345 / 2))) < 0.001);

  const strips = computeStripLayout(692, 1);
  assert.equal(strips.sw, 26);
  assert.equal(strips.count, Math.ceil(692 / 26) + 1);

  const r1 = seededStripRandoms('préco', 10);
  const r2 = seededStripRandoms('préco', 10);
  assert.deepEqual(r1, r2);
  for (const val of r1) {
    assert.ok(val >= 0 && val < 1);
  }
});
