import {
  CROPS,
  LANDSCAPE_FRAME,
  PORTRAIT_FRAME,
  type ButtonSpec,
  type LampSpec,
  type LineArtSpec,
  type TextSpec,
} from './constants';

export interface ScaleMetrics {
  portrait: boolean;
  frameW: number;
  frameH: number;
  X: number;
  Y: number;
  S: number;
}

export function isPortraitViewport(innerWidth: number, innerHeight: number): boolean {
  if (innerHeight <= 0) return false;
  return innerWidth / innerHeight < 1.05 || innerWidth < 820;
}

export function computeScale(innerWidth: number, innerHeight: number): ScaleMetrics {
  const portrait = isPortraitViewport(innerWidth, innerHeight);
  const frame = portrait ? PORTRAIT_FRAME : LANDSCAPE_FRAME;
  const X = innerWidth / frame.W;
  const Y = innerHeight / frame.H;
  const S = Math.min(X, Y);
  return { portrait, frameW: frame.W, frameH: frame.H, X, Y, S };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

export function computeHeroParallaxY(pos: number, innerHeight: number): number {
  const p0 = clamp(pos, 0, 1);
  return p0 === 0 ? 0 : -0.82 * p0 * innerHeight;
}

export function formatNumberSpaces(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatDA(n: number): string {
  return `${formatNumberSpaces(n)} DA`;
}

export function generateOrderRef(randomValue = Math.random()): string {
  const code = 1000 + Math.floor(clamp(randomValue, 0, 0.999999) * 9000);
  return `OV-${code}`;
}

export function computeCountdownPrice(elapsedMs: number, start = 26800, end = 24900): number {
  const delay = 300;
  const duration = 800;
  if (elapsedMs <= delay) return start;
  const t = clamp((elapsedMs - delay) / duration, 0, 1);
  return Math.round(start + (end - start) * easeOutCubic(t));
}

export function computeLampPlacement(spec: LampSpec, metrics: ScaleMetrics) {
  const crop = CROPS[spec.crop];
  const w = spec.width * metrics.S;
  const k = w / crop.w;
  const h = crop.h * k;
  const left = spec.centreX * metrics.X - w / 2;
  const top = spec.bottomY * metrics.Y - h;
  const bgSizeW = crop.naturalWidth * k;
  const bgPosX = -crop.x * k;
  const bgPosY = -crop.y * k;
  const cordWidth = Math.max(1.5, crop.cw * w);
  const fadeTop = 3000 - top + 58 * metrics.Y;
  const blurPx = spec.blur ? spec.blur * metrics.S : 0;

  return {
    img: crop.img,
    w,
    h,
    left,
    top,
    bgSizeW,
    bgPosX,
    bgPosY,
    cx: crop.cx,
    cordWidth,
    cordColour: crop.colour,
    fadeTop,
    blurPx,
  };
}

export function computeLineArtPlacement(spec: LineArtSpec, metrics: ScaleMetrics) {
  const w = spec.width * metrics.S;
  const h = (w * 300) / 306;
  const left = spec.centreX * metrics.X - w / 2;
  const top = spec.domeBottomY * metrics.Y - (h * 282) / 300;
  const strokeWidth = (1.6 * 306) / w;
  const cordWidth = (6 * w) / 306;
  const fadeTop = 3000 - top + 58 * metrics.Y;

  return { w, h, left, top, strokeWidth, cordWidth, fadeTop };
}

export function computeTextPlacement(spec: TextSpec, metrics: ScaleMetrics) {
  return {
    left: spec.x * metrics.X,
    top: spec.top * metrics.Y,
    width: spec.width * metrics.S,
    fontSize: Math.max(11, spec.fontSize * metrics.S),
    lineHeight: Math.max(14, spec.lineHeight * metrics.S),
  };
}

export function computeButtonPlacement(spec: ButtonSpec, metrics: ScaleMetrics) {
  return {
    left: spec.x * metrics.X,
    top: spec.top * metrics.Y,
    width: Math.max(120, spec.width * metrics.S),
    height: Math.max(40, spec.height * metrics.S),
    fontSize: Math.max(14, spec.fontSize * metrics.S),
    paddingX: Math.max(14, 18 * metrics.S),
    arrowWidth: Math.max(13, 16 * metrics.S),
  };
}

export function computeGiantWordFontSize(targetWidthUnits: number, naturalWidthAt100: number, X: number): number {
  if (naturalWidthAt100 <= 0) return 100;
  return (100 * targetWidthUnits * X) / naturalWidthAt100;
}

export function computeGiantWordIntroTransform(
  innerWidth: number,
  finalLeft: number,
  finalWidth: number,
  scale = 0.345
): number {
  return innerWidth / 2 - (finalLeft + (finalWidth * scale) / 2);
}

export function computeStripLayout(wordWidth: number, S: number) {
  const sw = Math.max(6, 26 * S);
  const count = Math.max(1, Math.ceil(wordWidth / sw) + 1);
  return { sw, count, overlap: 0.6 };
}

export function seededStripRandoms(word: string, count: number): number[] {
  const len = word.length;
  const firstChar = len > 0 ? word.charCodeAt(0) : 0;
  let s = len * 7 + firstChar;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    out.push(s / 233280);
  }
  return out;
}
