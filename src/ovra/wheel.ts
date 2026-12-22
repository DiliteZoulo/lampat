import { STEP_COOLDOWN_MS } from './constants';

export interface WheelEventLike {
  deltaY: number;
  deltaX: number;
  deltaMode: number;
  innerHeight: number;
  now: number;
}

export interface WheelDetectorState {
  lastEvt: number;
  history: number[];
  armed: boolean;
  lastStep: number;
}

export function createWheelState(): WheelDetectorState {
  return {
    lastEvt: -Infinity,
    history: [],
    armed: true,
    lastStep: -Infinity,
  };
}

/**
 * Pure wheel-gesture detector matching §7 of the Ovra brief.
 * Returns -1, 0, or 1 indicating whether a section step should fire.
 */
export function processWheelEvent(
  state: WheelDetectorState,
  evt: WheelEventLike
): -1 | 0 | 1 {
  let d = Math.abs(evt.deltaY) >= Math.abs(evt.deltaX) ? evt.deltaY : evt.deltaX;
  if (evt.deltaMode === 1) d *= 33;
  else if (evt.deltaMode === 2) d *= evt.innerHeight;

  const a = Math.abs(d);
  const gap = evt.now - state.lastEvt;
  state.lastEvt = evt.now;
  if (a < 1) return 0;

  if (gap > 180) {
    state.history = [];
    state.armed = true;
  }

  const prev = state.history.slice(-4);
  const avg = prev.length > 0 ? prev.reduce((sum, v) => sum + v, 0) / prev.length : 0;

  state.history.push(a);
  if (state.history.length > 8) {
    state.history.shift();
  }

  if (prev.length > 0 && a < prev[prev.length - 1] * 0.97) {
    state.armed = true;
  }

  const impulse = state.armed && (prev.length === 0 || a > avg * 1.35 + 2);
  if (impulse) {
    state.armed = false;
  }

  const sustained =
    prev.length >= 2 && a >= avg * 0.98 && a >= 8 && evt.now - state.lastStep >= STEP_COOLDOWN_MS;

  if (impulse || sustained) {
    return d > 0 ? 1 : -1;
  }
  return 0;
}

export interface StepQueueState {
  lastStep: number;
  pendingDir: -1 | 1 | null;
}

export function createStepQueueState(): StepQueueState {
  return { lastStep: -Infinity, pendingDir: null };
}

/**
 * Pure step queue decision:
 * - Immediate fire if cooldown window (1650ms) is open.
 * - Otherwise queues at most one pending direction and returns delay until window opens.
 */
export function evaluateStepRequest(
  queue: StepQueueState,
  dir: -1 | 1,
  now: number,
  introDone: boolean
): { action: 'ignore' | 'fire' | 'queue'; delayMs: number } {
  if (!introDone) {
    return { action: 'ignore', delayMs: 0 };
  }
  const elapsed = now - queue.lastStep;
  if (elapsed < STEP_COOLDOWN_MS) {
    queue.pendingDir = dir;
    return { action: 'queue', delayMs: Math.max(0, STEP_COOLDOWN_MS - elapsed) };
  }
  queue.pendingDir = null;
  queue.lastStep = now;
  return { action: 'fire', delayMs: 0 };
}
