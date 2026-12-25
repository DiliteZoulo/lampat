import React, { useEffect, useRef, useState } from 'react';
import {
  COPY,
  COUNTDOWN_START_DA,
  HERO_LAMP_DROP_DELAYS,
  IMAGE_URLS,
  INTRO_ENABLE_INPUT_MS,
  INTRO_FAILSAFE_MS,
  LAYOUT_LANDSCAPE,
  LAYOUT_PORTRAIT,
  SECTION_COUNT,
  SECTION_DURATION_MS,
  SPEC_ITEMS,
  UNIT_PRICE_DA,
  type GiantWordSpec,
  type LampSpec,
  type LineArtSpec,
} from '../ovra/constants';
import {
  computeButtonPlacement,
  computeCountdownPrice,
  computeGiantWordFontSize,
  computeGiantWordIntroTransform,
  computeHeroParallaxY,
  computeLampPlacement,
  computeLineArtPlacement,
  computeScale,
  computeStripLayout,
  computeTextPlacement,
  easeInOutCubic,
  formatNumberSpaces,
  seededStripRandoms,
  type ScaleMetrics,
} from '../ovra/math';
import {
  createStepQueueState,
  createWheelState,
  evaluateStepRequest,
  processWheelEvent,
} from '../ovra/wheel';
import {
  ArrowRightSvg,
  FacebookIcon,
  InstagramIcon,
  LineArtLampSvg,
  OvraLogoSvg,
  TwitterIcon,
} from './Icons';
import { PreorderDialog } from './PreorderDialog';

type WordState = 'in' | 'out-up' | 'out-down';

const WORD_STATE_TRANSFORM: Record<WordState, string> = {
  in: 'none',
  'out-up': 'translateY(-105%)',
  'out-down': 'translateY(105%)',
};

interface SharedChromeProps {
  sectionIndex: number;
  isHero: boolean;
  onNavigate: (targetSection: number) => void;
  onOpenPreorder: () => void;
}

function SharedChrome({ sectionIndex, isHero, onNavigate, onOpenPreorder }: SharedChromeProps) {
  const hideClass = isHero ? ' intro-hide' : '';
  return (
    <>
      <a
        href="#"
        className={`ovra-logo${hideClass}`}
        data-chrome="logo"
        data-section-chrome={sectionIndex}
        aria-label="Ovra accueil"
        onClick={(e) => {
          e.preventDefault();
          onNavigate(0);
        }}
      >
        <OvraLogoSvg />
      </a>

      <nav
        aria-label={sectionIndex === 0 ? 'Navigation principale' : `Navigation section ${sectionIndex + 1}`}
        className={`contents`}
      >
        <a
          href="#"
          className={`ovra-nav-link${hideClass}`}
          data-chrome="nav0"
          data-section-chrome={sectionIndex}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(2);
          }}
        >
          Specs
        </a>
        <a
          href="#"
          className={`ovra-nav-link${hideClass}`}
          data-chrome="nav1"
          data-section-chrome={sectionIndex}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(1);
          }}
        >
          À propos
        </a>
        <a
          href="#"
          className={`ovra-nav-link${hideClass}`}
          data-chrome="nav2"
          data-section-chrome={sectionIndex}
          onClick={(e) => {
            e.preventDefault();
            onOpenPreorder();
          }}
        >
          Boutique
        </a>
      </nav>

      <div
        className={`soc${hideClass}`}
        data-chrome="soc"
        data-section-chrome={sectionIndex}
      >
        <a
          href="#"
          aria-label="Instagram"
          onClick={(e) => e.preventDefault()}
        >
          <InstagramIcon size={20} />
        </a>
        <a
          href="#"
          aria-label="Twitter"
          onClick={(e) => e.preventDefault()}
        >
          <TwitterIcon size={20} />
        </a>
        <a
          href="#"
          aria-label="Facebook"
          onClick={(e) => e.preventDefault()}
        >
          <FacebookIcon size={20} />
        </a>
      </div>
    </>
  );
}

export function OvraPage() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dialogOpenRef = useRef(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Imperative navigation bridge so React links invoke the same smooth stepper
  const navigateRef = useRef<(targetSection: number) => void>(() => {});

  useEffect(() => {
    dialogOpenRef.current = dialogOpen;
  }, [dialogOpen]);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    const rootEl = document.documentElement;

    let disposed = false;
    let currentMetrics: ScaleMetrics = computeScale(window.innerWidth, window.innerHeight);
    let currentSection = 0; // idx (target section)
    let pos = 0; // float section position
    let introStarted = false;
    let introDone = false;
    let tweenRaf: number | null = null;
    let tickRaf: number | null = null;
    let pendingTimeout: number | null = null;
    let resizeTimeout: number | null = null;
    let introEnableTimer: number | null = null;
    let failsafeTimer: number | null = null;
    let touchStartY: number | null = null;
    let touchConsumed = false;

    const wheelState = createWheelState();
    const stepQueue = createStepQueueState();

    const wordStates: Record<'w0' | 'w1' | 'w3', WordState> = {
      w0: 'out-down',
      w1: 'out-down',
      w3: 'out-down',
    };

    const wordMeta: Record<
      'w0' | 'w1' | 'w3',
      { left: number; width: number; fontSize: number; spans: HTMLSpanElement[]; rands: number[] }
    > = {
      w0: { left: 0, width: 0, fontSize: 100, spans: [], rands: [] },
      w1: { left: 0, width: 0, fontSize: 100, spans: [], rands: [] },
      w3: { left: 0, width: 0, fontSize: 100, spans: [], rands: [] },
    };

    // Preload images so they appear immediately with transparent edges
    (['a', 'b', 'c'] as const).forEach((key) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = IMAGE_URLS[key];
    });

    const getEl = (id: string): HTMLElement | null => stage.querySelector(`[data-key="${id}"]`);

    const applyTrackTransform = () => {
      const vh = window.innerHeight;
      track.style.transform = `translate3d(0, ${-pos * vh}px, 0)`;

      // Hero parallax: 4 hero lamps leave at ~1.82x page scroll speed via CSS `translate`
      const py = computeHeroParallaxY(pos, vh);
      for (const lampKey of ['L1', 'L2', 'L3', 'L4']) {
        const el = getEl(lampKey);
        if (el) {
          el.style.translate = `0 ${py}px`;
        }
      }
    };

    const placeLamp = (el: HTMLElement | null, spec: LampSpec, metrics: ScaleMetrics) => {
      if (!el) return;
      const p = computeLampPlacement(spec, metrics);
      el.style.width = `${p.w}px`;
      el.style.height = `${p.h}px`;
      el.style.left = `${p.left}px`;
      el.style.top = `${p.top}px`;
      el.style.backgroundImage = `url("${IMAGE_URLS[p.img]}")`;
      el.style.backgroundSize = `${p.bgSizeW}px auto`;
      el.style.backgroundPosition = `${p.bgPosX}px ${p.bgPosY}px`;
      el.style.filter = p.blurPx > 0 ? `blur(${p.blurPx}px)` : 'none';
      el.style.setProperty('--cx', `${p.cx * 100}%`);
      el.style.setProperty('--cord-w', `${p.cordWidth}px`);
      el.style.setProperty('--cord-color', p.cordColour);
      el.style.setProperty('--ft', `${p.fadeTop}px`);
    };

    const placeLineArt = (el: HTMLElement | null, spec: LineArtSpec, metrics: ScaleMetrics) => {
      if (!el) return;
      const p = computeLineArtPlacement(spec, metrics);
      el.style.width = `${p.w}px`;
      el.style.height = `${p.h}px`;
      el.style.left = `${p.left}px`;
      el.style.top = `${p.top}px`;
      el.style.setProperty('--la-cord-w', `${p.cordWidth}px`);
      el.style.setProperty('--ft', `${p.fadeTop}px`);
      const strokeGroup = el.querySelector('[data-stroke-group="true"]');
      if (strokeGroup) {
        strokeGroup.setAttribute('stroke-width', String(p.strokeWidth));
      }
    };

    const placeText = (
      el: HTMLElement | null,
      spec: { x: number; top: number; width: number; fontSize: number; lineHeight: number },
      metrics: ScaleMetrics
    ) => {
      if (!el) return;
      const p = computeTextPlacement(spec, metrics);
      el.style.left = `${p.left}px`;
      el.style.top = `${p.top}px`;
      el.style.width = `${p.width}px`;
      el.style.fontSize = `${p.fontSize}px`;
      el.style.lineHeight = `${p.lineHeight}px`;
    };

    const placeButton = (
      el: HTMLElement | null,
      spec: { x: number; top: number; width: number; height: number; fontSize: number },
      metrics: ScaleMetrics
    ) => {
      if (!el) return;
      const p = computeButtonPlacement(spec, metrics);
      el.style.left = `${p.left}px`;
      el.style.top = `${p.top}px`;
      el.style.width = 'auto';
      el.style.minWidth = `${p.width}px`;
      el.style.gap = `${Math.max(14, 18 * metrics.S)}px`;
      el.style.height = `${p.height}px`;
      el.style.fontSize = `${p.fontSize}px`;
      el.style.paddingLeft = `${p.paddingX}px`;
      el.style.paddingRight = `${p.paddingX}px`;
      const svg = el.querySelector('svg');
      if (svg) {
        svg.style.width = `${p.arrowWidth}px`;
        svg.style.height = `${p.arrowWidth}px`;
      }
    };

    const measureNaturalWidth = (word: string): number => {
      const ruler = document.createElement('span');
      ruler.textContent = word;
      ruler.style.position = 'fixed';
      ruler.style.left = '-9999px';
      ruler.style.top = '-9999px';
      ruler.style.visibility = 'hidden';
      ruler.style.pointerEvents = 'none';
      ruler.style.fontFamily = '"Inter Tight", sans-serif';
      ruler.style.fontWeight = '800';
      ruler.style.letterSpacing = '-0.045em';
      ruler.style.lineHeight = '1.16';
      ruler.style.fontSize = '100px';
      ruler.style.whiteSpace = 'nowrap';
      ruler.style.display = 'inline-block';
      document.body.appendChild(ruler);
      const w = ruler.getBoundingClientRect().width || ruler.offsetWidth || 1;
      document.body.removeChild(ruler);
      return w;
    };

    const buildGiantWord = (key: 'w0' | 'w1' | 'w3', spec: GiantWordSpec, metrics: ScaleMetrics) => {
      const el = getEl(key);
      if (!el) return;

      const naturalW = measureNaturalWidth(spec.word);
      const fontSize = computeGiantWordFontSize(spec.width, naturalW, metrics.X);
      const leftPx = spec.left * metrics.X;
      const topPx = spec.baseline * metrics.Y - fontSize * 1.05;
      const targetWordWidth = spec.width * metrics.X;
      const renderedW = Math.max(targetWordWidth, (naturalW * fontSize) / 100);

      // Update box geometry without wiping active intro transform animation on w0
      const hasActiveBoxAnim = el.getAnimations().some((a) => a.playState === 'running');
      el.style.fontSize = `${fontSize}px`;
      el.style.left = `${leftPx}px`;
      el.style.top = `${topPx}px`;
      el.style.transformOrigin = `0 ${fontSize * 1.05}px`;

      const { sw, count, overlap } = computeStripLayout(renderedW, metrics.S);
      const rands = seededStripRandoms(spec.word, count);

      // Clear any previous strips while keeping ghost span
      const existingGhost = el.querySelector('.ghost') as HTMLSpanElement | null;
      const ghost = existingGhost ?? document.createElement('span');
      ghost.className = 'ghost';
      ghost.textContent = spec.word;

      // If w0 is currently animating its intro, preserve running strip animations when strip count is unchanged
      const existingSpans = Array.from(el.querySelectorAll<HTMLSpanElement>('.strip > span'));
      if (hasActiveBoxAnim && existingSpans.length === count) {
        const strips = el.querySelectorAll<HTMLElement>('.strip');
        strips.forEach((strip, i) => {
          strip.style.left = `${i * sw}px`;
          strip.style.width = `${sw + overlap}px`;
          existingSpans[i].style.left = `${-i * sw}px`;
        });
        wordMeta[key] = { left: leftPx, width: targetWordWidth, fontSize, spans: existingSpans, rands };
        return;
      }

      el.innerHTML = '';
      el.appendChild(ghost);

      const spans: HTMLSpanElement[] = [];
      const restTransform = WORD_STATE_TRANSFORM[wordStates[key]];

      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const strip = document.createElement('div');
        strip.className = 'strip';
        strip.style.left = `${i * sw}px`;
        strip.style.width = `${sw + overlap}px`;

        const inner = document.createElement('span');
        inner.textContent = spec.word;
        inner.style.left = `${-i * sw}px`;
        inner.style.transform = restTransform;

        strip.appendChild(inner);
        frag.appendChild(strip);
        spans.push(inner);
      }
      el.appendChild(frag);
      el.dataset.stripCount = String(count);

      wordMeta[key] = { left: leftPx, width: targetWordWidth, fontSize, spans, rands };
    };

    const runLayout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const metrics = computeScale(vw, vh);
      currentMetrics = metrics;

      if (metrics.portrait) {
        rootEl.classList.add('port');
      } else {
        rootEl.classList.remove('port');
      }

      const layout = metrics.portrait ? LAYOUT_PORTRAIT : LAYOUT_LANDSCAPE;

      // Explicit section heights
      const sections = stage.querySelectorAll<HTMLElement>('.ovra-section');
      sections.forEach((sec) => {
        sec.style.height = `${vh}px`;
      });

      // Shared chrome across all 4 sections
      for (let s = 0; s < SECTION_COUNT; s++) {
        const logo = stage.querySelector<HTMLElement>(`[data-chrome="logo"][data-section-chrome="${s}"]`);
        if (logo) {
          logo.style.left = `${layout.chrome.logo.x * metrics.X}px`;
          logo.style.top = `${layout.chrome.logo.y * metrics.Y}px`;
          logo.style.width = `${layout.chrome.logo.width * metrics.S}px`;
        }

        const navSize = Math.max(12, layout.chrome.nav.size * metrics.S);
        for (let i = 0; i < 3; i++) {
          const navLink = stage.querySelector<HTMLElement>(`[data-chrome="nav${i}"][data-section-chrome="${s}"]`);
          if (navLink) {
            navLink.style.left = `${layout.chrome.nav.xs[i] * metrics.X}px`;
            navLink.style.top = `${layout.chrome.nav.y * metrics.Y}px`;
            navLink.style.fontSize = `${navSize}px`;
          }
        }

        const soc = stage.querySelector<HTMLElement>(`[data-chrome="soc"][data-section-chrome="${s}"]`);
        if (soc && layout.chrome.soc) {
          const iconSize = Math.max(16, layout.chrome.soc.size * metrics.S);
          const gap = layout.chrome.soc.gap * metrics.S;
          soc.style.left = `${layout.chrome.soc.x * metrics.X}px`;
          soc.style.top = `${layout.chrome.soc.y * metrics.Y}px`;
          soc.style.gap = `${gap}px`;
          soc.querySelectorAll('svg').forEach((svg) => {
            svg.style.width = `${iconSize}px`;
            svg.style.height = `${iconSize}px`;
          });
        }
      }

      // Section 0: hero
      placeLamp(getEl('L1'), layout.s0.L1, metrics);
      placeLamp(getEl('L4'), layout.s0.L4, metrics);
      buildGiantWord('w0', layout.s0.w0, metrics);
      placeLamp(getEl('L2'), layout.s0.L2, metrics);
      placeLamp(getEl('L3'), layout.s0.L3, metrics);

      const price = getEl('price');
      if (price) {
        price.style.left = `${layout.s0.price.x * metrics.X}px`;
        price.style.top = `${layout.s0.price.y * metrics.Y}px`;
        price.style.fontSize = `${Math.max(16, layout.s0.price.size * metrics.S)}px`;
      }
      placeText(getEl('copy0'), layout.s0.copy0, metrics);
      placeButton(getEl('btn0'), layout.s0.btn0, metrics);

      // Section 1: concept
      placeLamp(getEl('B1'), layout.s1.B1, metrics);
      placeLamp(getEl('B2'), layout.s1.B2, metrics);
      placeLamp(getEl('C'), layout.s1.C, metrics);
      placeText(getEl('copy1'), layout.s1.copy1, metrics);
      const copy1 = getEl('copy1');
      if (copy1) {
        copy1.style.setProperty('--para-gap', `${30 * metrics.S}px`);
      }
      buildGiantWord('w1', layout.s1.w1, metrics);

      // Section 2: exploded view
      placeText(getEl('copy2'), layout.s2.copy2, metrics);
      placeButton(getEl('btn2'), layout.s2.btn2, metrics);
      const specsL = getEl('specsL');
      if (specsL) {
        specsL.style.left = `${layout.s2.specsL.x * metrics.X}px`;
        specsL.style.top = `${layout.s2.specsL.y * metrics.Y}px`;
        specsL.style.fontSize = `${Math.max(12, layout.s2.specsL.size * metrics.S)}px`;
      }
      const dotD = Math.max(3, 4 * metrics.S);
      for (let i = 0; i < 6; i++) {
        const b = getEl(`b${i + 1}`);
        placeText(b, layout.s2.bullets[i], metrics);
        if (b) {
          b.style.setProperty('--dot-d', `${dotD}px`);
        }
      }
      placeLamp(getEl('X'), layout.s2.X, metrics);

      // Section 3: preorder
      const head = getEl('head');
      if (head) {
        head.style.left = `${layout.s3.head.x * metrics.X}px`;
        head.style.top = `${layout.s3.head.y * metrics.Y}px`;
        head.style.fontSize = `${Math.max(20, layout.s3.head.size * metrics.S)}px`;
      }
      placeButton(getEl('btn3'), layout.s3.btn3, metrics);
      placeLineArt(getEl('LA'), layout.s3.LA, metrics);
      placeLineArt(getEl('LB'), layout.s3.LB, metrics);
      buildGiantWord('w3', layout.s3.w3, metrics);

      applyTrackTransform();
    };

    const animateWordStrips = (
      key: 'w0' | 'w1' | 'w3',
      mode: 'leave' | 'arrive',
      forward: boolean
    ) => {
      const targetState: WordState =
        mode === 'arrive' ? 'in' : forward ? 'out-up' : 'out-down';
      const fromTransform =
        mode === 'leave'
          ? 'none'
          : forward
            ? 'translateY(105%)'
            : 'translateY(-105%)';
      const toTransform =
        mode === 'arrive'
          ? 'none'
          : forward
            ? 'translateY(-105%)'
            : 'translateY(105%)';

      wordStates[key] = targetState;
      const meta = wordMeta[key];

      for (let i = 0; i < meta.spans.length; i++) {
        const span = meta.spans[i];
        span.getAnimations().forEach((a) => a.cancel());
        span.style.transform = toTransform;

        const base = mode === 'leave' ? 400 : 1100;
        const delay = base + meta.rands[i] * 260;
        span.animate(
          [{ transform: fromTransform }, { transform: toTransform }],
          {
            duration: 330,
            delay,
            easing: mode === 'leave' ? 'cubic-bezier(.6,0,.8,.4)' : 'cubic-bezier(.22,.8,.3,1)',
            fill: 'backwards',
          }
        );
      }
    };

    const sectionWordKey: Record<number, 'w0' | 'w1' | 'w3' | null> = {
      0: 'w0',
      1: 'w1',
      2: null,
      3: 'w3',
    };

    const triggerSectionEnterEffects = (to: number, forward: boolean) => {
      if (to === 1 && forward) {
        const w1 = getEl('w1');
        if (w1) {
          w1.getAnimations().forEach((a) => a.cancel());
          w1.style.transform = 'none';
          w1.animate(
            [
              { transform: `translateY(${0.1 * window.innerHeight}px)` },
              { transform: 'none' },
            ],
            {
              duration: 2400,
              delay: 900,
              easing: 'cubic-bezier(.2,.7,.3,1)',
              fill: 'backwards',
            }
          );
        }
      }

      if (to === 2) {
        for (let i = 0; i < 6; i++) {
          const b = getEl(`b${i + 1}`);
          if (!b) continue;
          b.getAnimations().forEach((a) => a.cancel());
          b.style.opacity = '1';
          b.style.transform = 'none';
          b.animate(
            [
              { opacity: 0, transform: `translateY(${14 * currentMetrics.S}px)` },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 420,
              delay: 1000 + i * 100,
              easing: 'cubic-bezier(.2,.7,.3,1)',
              fill: 'backwards',
            }
          );
        }
      }

      if (to === 3) {
        const tick = getEl('tick');
        if (tick) {
          if (tickRaf !== null) {
            cancelAnimationFrame(tickRaf);
            tickRaf = null;
          }
          tick.textContent = formatNumberSpaces(COUNTDOWN_START_DA);
          const startTime = performance.now();
          const stepTick = (now: number) => {
            if (disposed) return;
            const elapsed = now - startTime;
            tick.textContent = formatNumberSpaces(
              computeCountdownPrice(elapsed, COUNTDOWN_START_DA, UNIT_PRICE_DA)
            );
            if (elapsed < 1100) {
              tickRaf = requestAnimationFrame(stepTick);
            } else {
              tick.textContent = formatNumberSpaces(UNIT_PRICE_DA);
              tickRaf = null;
            }
          };
          tickRaf = requestAnimationFrame(stepTick);
        }
      }
    };

    const goToSection = (to: number) => {
      if (to < 0 || to >= SECTION_COUNT || to === currentSection) return;

      const from = currentSection;
      const forward = to > from;
      currentSection = to;
      stage.dataset.section = String(to);

      // Word transitions
      const leavingWord = sectionWordKey[from];
      const arrivingWord = sectionWordKey[to];
      if (leavingWord) animateWordStrips(leavingWord, 'leave', forward);
      if (arrivingWord) animateWordStrips(arrivingWord, 'arrive', forward);

      // Section enter effects
      triggerSectionEnterEffects(to, forward);

      if (tweenRaf !== null) {
        cancelAnimationFrame(tweenRaf);
        tweenRaf = null;
      }

      const startPos = pos;
      const deltaPos = to - startPos;
      const startTime = performance.now();

      const animate = (now: number) => {
        if (disposed) return;
        const t = Math.min(1, (now - startTime) / SECTION_DURATION_MS);
        pos = startPos + deltaPos * easeInOutCubic(t);
        applyTrackTransform();
        if (t < 1) {
          tweenRaf = requestAnimationFrame(animate);
        } else {
          pos = to;
          applyTrackTransform();
          tweenRaf = null;
        }
      };

      tweenRaf = requestAnimationFrame(animate);
    };

    const go = (dir: -1 | 1) => {
      goToSection(currentSection + dir);
    };

    const schedulePendingIfNeeded = () => {
      if (pendingTimeout !== null) return;
      const dir = stepQueue.pendingDir;
      if (dir === null) return;
      const now = performance.now();
      const decision = evaluateStepRequest(stepQueue, dir, now, introDone);
      if (decision.action === 'fire') {
        wheelState.lastStep = now;
        go(dir);
      } else if (decision.action === 'queue') {
        pendingTimeout = window.setTimeout(() => {
          pendingTimeout = null;
          if (disposed) return;
          const queuedDir = stepQueue.pendingDir;
          if (queuedDir !== null) {
            const fireNow = performance.now();
            stepQueue.pendingDir = null;
            stepQueue.lastStep = fireNow;
            wheelState.lastStep = fireNow;
            go(queuedDir);
          }
        }, decision.delayMs);
      }
    };

    const requestStep = (dir: -1 | 1) => {
      const now = performance.now();
      const decision = evaluateStepRequest(stepQueue, dir, now, introDone);
      if (decision.action === 'fire') {
        wheelState.lastStep = now;
        go(dir);
      } else if (decision.action === 'queue') {
        schedulePendingIfNeeded();
      }
    };

    navigateRef.current = (targetSection: number) => {
      if (!introDone || dialogOpenRef.current) return;
      if (targetSection === currentSection) return;
      const now = performance.now();
      stepQueue.pendingDir = null;
      stepQueue.lastStep = now;
      wheelState.lastStep = now;
      goToSection(targetSection);
    };

    const enableInput = () => {
      introDone = true;
      stage.dataset.ready = 'true';
    };

    const startIntro = () => {
      if (introStarted || disposed) return;
      introStarted = true;

      const w0 = getEl('w0');
      const meta = wordMeta.w0;
      const cx = computeGiantWordIntroTransform(window.innerWidth, meta.left, meta.width, 0.345);
      const smallTransform = `translate(${cx}px, 0) scale(0.345)`;

      // Position w0 at small centered transform before revealing html.ready
      if (w0) {
        w0.style.transform = smallTransform;
      }
      rootEl.classList.add('ready');

      // 1. t = 200 ms, small word assembles from below
      if (w0) {
        w0.style.transform = 'none';
        w0.animate(
          [{ transform: smallTransform }, { transform: 'none' }],
          {
            duration: 1600,
            delay: 1600,
            easing: 'cubic-bezier(.65,0,.35,1)',
            fill: 'backwards',
          }
        );
      }

      wordStates.w0 = 'in';
      for (let i = 0; i < meta.spans.length; i++) {
        const span = meta.spans[i];
        span.style.transform = 'none';
        span.animate(
          [{ transform: 'translateY(105%)' }, { transform: 'none' }],
          {
            duration: 330,
            delay: 200 + meta.rands[i] * 260,
            easing: 'cubic-bezier(.22,.8,.3,1)',
            fill: 'backwards',
          }
        );
      }

      // 3. t = 1600 ms, chrome and hero button fade in
      const heroFadeEls: HTMLElement[] = [];
      stage.querySelectorAll<HTMLElement>('[data-section-chrome="0"]').forEach((el) => heroFadeEls.push(el));
      const btn0 = getEl('btn0');
      if (btn0) heroFadeEls.push(btn0);
      for (const el of heroFadeEls) {
        el.style.opacity = '1';
        el.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 300,
          delay: 1600,
          easing: 'linear',
          fill: 'backwards',
        });
      }

      // 4. t = 2000, 2200, 2400, 2600 ms, lamps drop in on their cords
      const layout = currentMetrics.portrait ? LAYOUT_PORTRAIT : LAYOUT_LANDSCAPE;
      const dropEntries: Array<{ key: 'L1' | 'L2' | 'L4' | 'L3'; bottomY: number }> = [
        { key: 'L1', bottomY: layout.s0.L1.bottomY },
        { key: 'L2', bottomY: layout.s0.L2.bottomY },
        { key: 'L4', bottomY: layout.s0.L4.bottomY },
        { key: 'L3', bottomY: layout.s0.L3.bottomY },
      ];

      for (const entry of dropEntries) {
        const lampEl = getEl(entry.key);
        if (!lampEl) continue;
        const dropDist = entry.bottomY * currentMetrics.Y + 40;
        lampEl.style.opacity = '1';
        lampEl.style.transform = 'none';
        lampEl.animate(
          [
            { opacity: 0, transform: `translateY(${-dropDist}px)` },
            { opacity: 1, offset: 0.001, transform: `translateY(${-dropDist}px)` },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 850,
            delay: HERO_LAMP_DROP_DELAYS[entry.key],
            easing: 'cubic-bezier(.33,1,.68,1)',
            fill: 'backwards',
          }
        );
      }

      // 5. t = 2200 ms, price and copy fade and rise
      for (const key of ['price', 'copy0']) {
        const el = getEl(key);
        if (!el) continue;
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.animate(
          [
            { opacity: 0, transform: `translateY(${10 * currentMetrics.S}px)` },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 400,
            delay: 2200,
            easing: 'cubic-bezier(.2,.7,.3,1)',
            fill: 'backwards',
          }
        );
      }

      introEnableTimer = window.setTimeout(enableInput, INTRO_ENABLE_INPUT_MS);
    };

    // Failsafe at 6s regardless of font load
    failsafeTimer = window.setTimeout(() => {
      if (disposed) return;
      if (!introStarted) {
        runLayout();
        rootEl.classList.add('ready');
        introStarted = true;
      }
      enableInput();
    }, INTRO_FAILSAFE_MS);

    // Wait for fonts (both explicit loads and document.fonts.ready) before first layout, then start intro
    const waitForFonts = async () => {
      try {
        await Promise.race([
          Promise.all([
            document.fonts.load('800 100px "Inter Tight"'),
            document.fonts.load('400 16px Inter'),
            document.fonts.load('700 16px Inter'),
            document.fonts.ready,
          ]),
          new Promise((resolve) => window.setTimeout(resolve, 4000)),
        ]);
      } catch {
        // Proceed with fallback fonts if font load fails
      }
      if (disposed) return;
      runLayout();
      startIntro();
    };
    waitForFonts();

    // Debounced resize handler (80ms)
    const onResize = () => {
      if (resizeTimeout !== null) window.clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        if (!disposed) runLayout();
      }, 80);
    };

    // Wheel input
    const onWheel = (e: WheelEvent) => {
      if (dialogOpenRef.current) return;
      e.preventDefault();
      const dir = processWheelEvent(wheelState, {
        deltaY: e.deltaY,
        deltaX: e.deltaX,
        deltaMode: e.deltaMode,
        innerHeight: window.innerHeight,
        now: performance.now(),
      });
      if (dir !== 0) {
        requestStep(dir);
      }
    };

    // Keyboard input
    const onKeyDown = (e: KeyboardEvent) => {
      if (dialogOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        requestStep(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        requestStep(-1);
      }
    };

    // Touch input
    const onTouchStart = (e: TouchEvent) => {
      if (dialogOpenRef.current) return;
      if (e.touches.length === 1) {
        touchStartY = e.touches[0].clientY;
        touchConsumed = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (dialogOpenRef.current) return;
      e.preventDefault();
      if (touchStartY === null || touchConsumed || e.touches.length !== 1) return;
      const deltaY = touchStartY - e.touches[0].clientY;
      if (Math.abs(deltaY) > 40) {
        touchConsumed = true;
        requestStep(deltaY > 0 ? 1 : -1);
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      touchConsumed = false;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });
    stage.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      if (tweenRaf !== null) cancelAnimationFrame(tweenRaf);
      if (tickRaf !== null) cancelAnimationFrame(tickRaf);
      if (pendingTimeout !== null) window.clearTimeout(pendingTimeout);
      if (resizeTimeout !== null) window.clearTimeout(resizeTimeout);
      if (introEnableTimer !== null) window.clearTimeout(introEnableTimer);
      if (failsafeTimer !== null) window.clearTimeout(failsafeTimer);
    };
  }, []);

  const handleNavigate = (section: number) => {
    navigateRef.current(section);
  };

  const handleOpenPreorder = () => {
    setDialogOpen(true);
  };

  return (
    <>
      <main id="stage" ref={stageRef} data-section="0" data-ready="false">
        <div id="track" ref={trackRef}>
          {/* Section 1: Hero */}
          <section id="s0" className="ovra-section" aria-label="Ovra présentation">
            <div className="lamp intro-hide" data-key="L1" aria-hidden="true" />
            <div className="lamp intro-hide" data-key="L4" aria-hidden="true" />
            <h1
              className="giant m-0"
              data-key="w0"
              aria-label="ovra"
            >
              <span className="ghost">ovra</span>
            </h1>
            <div className="lamp intro-hide" data-key="L2" aria-hidden="true" />
            <div className="lamp intro-hide" data-key="L3" aria-hidden="true" />

            <div
              className="intro-hide font-bold tracking-[-0.02em] leading-none whitespace-nowrap"
              data-key="price"
            >
              {formatNumberSpaces(UNIT_PRICE_DA)}
              <span
                style={{
                  fontSize: '0.44em',
                  verticalAlign: '0.68em',
                  marginLeft: '0.16em',
                  letterSpacing: '0.02em',
                }}
              >
                DA
              </span>
            </div>

            <p className="intro-hide m-0 font-normal" data-key="copy0">
              {COPY.hero}
            </p>

            <a
              href="#"
              className="ovra-btn intro-hide"
              data-key="btn0"
              onClick={(e) => {
                e.preventDefault();
                handleOpenPreorder();
              }}
            >
              <span>Précommander</span>
              <ArrowRightSvg width={16} />
            </a>

            <SharedChrome
              sectionIndex={0}
              isHero={true}
              onNavigate={handleNavigate}
              onOpenPreorder={handleOpenPreorder}
            />
          </section>

          {/* Section 2: Concept */}
          <section id="s1" className="ovra-section" aria-label="Concept">
            <div className="lamp" data-key="B1" aria-hidden="true" />
            <div className="lamp" data-key="B2" aria-hidden="true" />
            <div className="lamp" data-key="C" aria-hidden="true" />

            <div className="font-normal" data-key="copy1">
              <p className="m-0">{COPY.concept1}</p>
              <p className="m-0" style={{ marginTop: 'var(--para-gap, 30px)' }}>
                {COPY.concept2}
              </p>
            </div>

            <h2 className="giant m-0" data-key="w1" aria-label="concept">
              <span className="ghost">concept</span>
            </h2>

            <SharedChrome
              sectionIndex={1}
              isHero={false}
              onNavigate={handleNavigate}
              onOpenPreorder={handleOpenPreorder}
            />
          </section>

          {/* Section 3: Exploded View */}
          <section id="s2" className="ovra-section" aria-label="Caractéristiques et vue éclatée">
            <p className="m-0 font-normal" data-key="copy2">
              {COPY.exploded}
            </p>

            <a
              href="#"
              className="ovra-btn"
              data-key="btn2"
              onClick={(e) => {
                e.preventDefault();
                handleOpenPreorder();
              }}
            >
              <span>Précommander</span>
              <ArrowRightSvg width={16} />
            </a>

            <h2 className="m-0 font-bold leading-none" data-key="specsL">
              Specs
            </h2>

            {SPEC_ITEMS.map(([line1, line2], idx) => (
              <div
                key={line1}
                className="spec-bullet font-normal"
                data-key={`b${idx + 1}`}
              >
                {line1}
                <br />
                {line2}
              </div>
            ))}

            <div className="lamp" data-key="X" aria-hidden="true" />

            <SharedChrome
              sectionIndex={2}
              isHero={false}
              onNavigate={handleNavigate}
              onOpenPreorder={handleOpenPreorder}
            />
          </section>

          {/* Section 4: Preorder */}
          <section id="s3" className="ovra-section" aria-label="Précommande">
            <h2
              className="m-0 font-semibold tracking-[-0.025em] leading-[1.1] whitespace-nowrap"
              data-key="head"
            >
              Précommander pour <span id="tick" data-key="tick" className="tabular-nums">24 900</span> DA
            </h2>

            <a
              href="#"
              className="ovra-btn"
              data-key="btn3"
              onClick={(e) => {
                e.preventDefault();
                handleOpenPreorder();
              }}
            >
              <span>Précommander</span>
              <ArrowRightSvg width={16} />
            </a>

            <div className="line-art" data-key="LA" aria-hidden="true">
              <LineArtLampSvg />
            </div>

            <div className="line-art" data-key="LB" aria-hidden="true">
              <LineArtLampSvg />
            </div>

            <div className="giant" data-key="w3" aria-label="préco">
              <span className="ghost">préco</span>
            </div>

            <SharedChrome
              sectionIndex={3}
              isHero={false}
              onNavigate={handleNavigate}
              onOpenPreorder={handleOpenPreorder}
            />
          </section>
        </div>
      </main>

      <PreorderDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
}
