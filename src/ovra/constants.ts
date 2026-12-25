export type ImageKey = 'a' | 'b' | 'c';
export type CropKey = 'q0' | 'q1' | 'q2' | 'q3' | 'b' | 'c';

export interface CropBox {
  img: ImageKey;
  x: number;
  y: number;
  w: number;
  h: number;
  naturalWidth: number;
  cx: number;
  cw: number;
  colour: string;
}

export interface Frame {
  W: number;
  H: number;
}

export interface LampSpec {
  crop: CropKey;
  centreX: number;
  bottomY: number;
  width: number;
  blur?: number;
}

export interface LineArtSpec {
  centreX: number;
  domeBottomY: number;
  width: number;
}

export interface TextSpec {
  x: number;
  top: number;
  width: number;
  fontSize: number;
  lineHeight: number;
}

export interface ButtonSpec {
  x: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
}

export interface GiantWordSpec {
  word: string;
  left: number;
  baseline: number;
  width: number;
}

export interface SimplePosSpec {
  x: number;
  y: number;
  size: number;
}

export const HIGGS_RESIZER = (url: string): string =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(url)}&w=2048&q=85`;

export const RAW_IMAGES: Record<ImageKey, string> = {
  a: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192941_a8fc605c-0e19-4dd4-bd85-4425a57e3fe1.png',
  b: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192943_f5325b01-3cc7-4b2d-902a-1f36fb60bbe0.png',
  c: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261215_192945_54e7ccc1-eedc-4b01-9f5d-7701355abdce.png',
};

export const IMAGE_URLS: Record<ImageKey, string> = {
  a: HIGGS_RESIZER(RAW_IMAGES.a),
  b: HIGGS_RESIZER(RAW_IMAGES.b),
  c: HIGGS_RESIZER(RAW_IMAGES.c),
};

export const CROPS: Record<CropKey, CropBox> = {
  q0: { img: 'a', x: 76, y: 4, w: 872, h: 849, naturalWidth: 2048, cx: 0.501, cw: 0.0298, colour: '#C88F6F' },
  q1: { img: 'a', x: 1100, y: 4, w: 872, h: 849, naturalWidth: 2048, cx: 0.501, cw: 0.0298, colour: '#D58767' },
  q2: { img: 'a', x: 76, y: 1028, w: 872, h: 849, naturalWidth: 2048, cx: 0.501, cw: 0.0298, colour: '#715849' },
  q3: { img: 'a', x: 1100, y: 1028, w: 872, h: 849, naturalWidth: 2048, cx: 0.501, cw: 0.0298, colour: '#CCBCAA' },
  b: { img: 'b', x: 230, y: 0, w: 1515, h: 1294, naturalWidth: 2048, cx: 0.528, cw: 0.0284, colour: '#C58159' },
  c: { img: 'c', x: 72, y: 0, w: 1212, h: 1956, naturalWidth: 1360, cx: 0.5, cw: 0.0305, colour: '#775540' },
};

export const LANDSCAPE_FRAME: Frame = { W: 1440, H: 810 };
export const PORTRAIT_FRAME: Frame = { W: 390, H: 844 };

export const SECTION_COUNT = 4;
export const SECTION_DURATION_MS = 1600;
export const STEP_COOLDOWN_MS = 1650;
export const INTRO_ENABLE_INPUT_MS = 3300;
export const INTRO_FAILSAFE_MS = 6000;

export const HERO_LAMP_DROP_DELAYS: Record<'L1' | 'L2' | 'L4' | 'L3', number> = {
  L1: 2000,
  L2: 2200,
  L4: 2400,
  L3: 2600,
};

export interface FrameLayout {
  chrome: {
    logo: { x: number; y: number; width: number };
    nav: { xs: [number, number, number]; y: number; size: number };
    soc: { x: number; y: number; size: number; gap: number } | null;
  };
  s0: {
    L1: LampSpec;
    L4: LampSpec;
    w0: GiantWordSpec;
    L2: LampSpec;
    L3: LampSpec;
    price: SimplePosSpec;
    copy0: TextSpec;
    btn0: ButtonSpec;
  };
  s1: {
    B1: LampSpec;
    B2: LampSpec;
    C: LampSpec;
    copy1: TextSpec;
    w1: GiantWordSpec;
  };
  s2: {
    copy2: TextSpec;
    btn2: ButtonSpec;
    specsL: SimplePosSpec;
    bullets: [TextSpec, TextSpec, TextSpec, TextSpec, TextSpec, TextSpec];
    X: LampSpec;
  };
  s3: {
    head: SimplePosSpec;
    btn3: ButtonSpec;
    LA: LineArtSpec;
    LB: LineArtSpec;
    w3: GiantWordSpec;
  };
}

export const LAYOUT_LANDSCAPE: FrameLayout = {
  chrome: {
    logo: { x: 60, y: 36, width: 24 },
    nav: { xs: [144, 227, 332], y: 34, size: 17 },
    soc: { x: 1288, y: 38, size: 20, gap: 6 },
  },
  s0: {
    L1: { crop: 'q3', centreX: 1076, bottomY: 259, width: 302 },
    L4: { crop: 'q1', centreX: 1220, bottomY: 620, width: 320 },
    w0: { word: 'ovra', left: 48, baseline: 424, width: 692 },
    L2: { crop: 'q2', centreX: 877, bottomY: 443, width: 314 },
    L3: { crop: 'q0', centreX: 768, bottomY: 783, width: 375 },
    price: { x: 58, y: 508, size: 24 },
    copy0: { x: 190, top: 508, width: 330, fontSize: 17, lineHeight: 26 },
    btn0: { x: 190, top: 662, width: 178, height: 48, fontSize: 18 },
  },
  s1: {
    B1: { crop: 'q3', centreX: 1175, bottomY: 190, width: 330, blur: 14 },
    B2: { crop: 'q2', centreX: 1425, bottomY: 905, width: 470, blur: 18 },
    C: { crop: 'b', centreX: 455, bottomY: 576, width: 550 },
    copy1: { x: 822, top: 199, width: 372, fontSize: 17, lineHeight: 27 },
    w1: { word: 'concept', left: 36, baseline: 756, width: 1022 },
  },
  s2: {
    copy2: { x: 133, top: 175, width: 420, fontSize: 18, lineHeight: 27 },
    btn2: { x: 133, top: 355, width: 182, height: 48, fontSize: 18 },
    specsL: { x: 55, y: 540, size: 18 },
    bullets: [
      { x: 147, top: 540, width: 170, fontSize: 16, lineHeight: 24 },
      { x: 333, top: 540, width: 170, fontSize: 16, lineHeight: 24 },
      { x: 538, top: 540, width: 170, fontSize: 16, lineHeight: 24 },
      { x: 147, top: 652, width: 170, fontSize: 16, lineHeight: 24 },
      { x: 333, top: 652, width: 170, fontSize: 16, lineHeight: 24 },
      { x: 538, top: 652, width: 170, fontSize: 16, lineHeight: 24 },
    ],
    X: { crop: 'c', centreX: 997, bottomY: 790, width: 447 },
  },
  s3: {
    head: { x: 108, y: 128, size: 46 },
    btn3: { x: 109, top: 222, width: 172, height: 48, fontSize: 18 },
    LA: { centreX: 909, domeBottomY: 330, width: 306 },
    LB: { centreX: 1202, domeBottomY: 234, width: 228 },
    w3: { word: 'préco', left: 44, baseline: 700, width: 760 },
  },
};

export const LAYOUT_PORTRAIT: FrameLayout = {
  chrome: {
    logo: { x: 20, y: 22, width: 20 },
    nav: { xs: [64, 112, 178], y: 22, size: 13 },
    soc: null,
  },
  s0: {
    L1: { crop: 'q3', centreX: 318, bottomY: 150, width: 104 },
    L4: { crop: 'q1', centreX: 332, bottomY: 322, width: 112 },
    w0: { word: 'ovra', left: 16, baseline: 530, width: 358 },
    L2: { crop: 'q2', centreX: 200, bottomY: 240, width: 128 },
    L3: { crop: 'q0', centreX: 218, bottomY: 424, width: 172 },
    price: { x: 20, y: 570, size: 22 },
    copy0: { x: 20, top: 610, width: 350, fontSize: 15, lineHeight: 22 },
    btn0: { x: 20, top: 722, width: 184, height: 44, fontSize: 16 },
  },
  s1: {
    B1: { crop: 'q3', centreX: 338, bottomY: 110, width: 150, blur: 10 },
    B2: { crop: 'q2', centreX: 392, bottomY: 800, width: 210, blur: 12 },
    C: { crop: 'b', centreX: 225, bottomY: 372, width: 300 },
    copy1: { x: 20, top: 410, width: 350, fontSize: 14, lineHeight: 21 },
    w1: { word: 'concept', left: 12, baseline: 790, width: 366 },
  },
  s2: {
    copy2: { x: 20, top: 452, width: 350, fontSize: 14, lineHeight: 21 },
    btn2: { x: 20, top: 560, width: 184, height: 44, fontSize: 15 },
    specsL: { x: 20, y: 642, size: 15 },
    bullets: [
      { x: 34, top: 672, width: 100, fontSize: 12, lineHeight: 17 },
      { x: 154, top: 672, width: 100, fontSize: 12, lineHeight: 17 },
      { x: 274, top: 672, width: 100, fontSize: 12, lineHeight: 17 },
      { x: 34, top: 740, width: 100, fontSize: 12, lineHeight: 17 },
      { x: 154, top: 740, width: 100, fontSize: 12, lineHeight: 17 },
      { x: 274, top: 740, width: 100, fontSize: 12, lineHeight: 17 },
    ],
    X: { crop: 'c', centreX: 250, bottomY: 428, width: 196 },
  },
  s3: {
    head: { x: 20, y: 440, size: 23 },
    btn3: { x: 20, top: 492, width: 184, height: 44, fontSize: 15 },
    LA: { centreX: 292, domeBottomY: 380, width: 170 },
    LB: { centreX: 226, domeBottomY: 205, width: 90 },
    w3: { word: 'préco', left: 12, baseline: 700, width: 320 },
  },
};

export const UNIT_PRICE_DA = 24900;
export const COUNTDOWN_START_DA = 26800;

export const SPEC_ITEMS: Array<[string, string]> = [
  ['24W intégré', 'LED (2300 lm)'],
  ['2700K blanc chaud', '(IRC 90)'],
  ['Dimmable', '(triac / 0–10V)'],
  ['300 mm', 'de diamètre'],
  ['Abat-jour en', 'céramique mate'],
  ['Cordon textile', 'de 3 m'],
];

export const COPY = {
  hero: 'Ovra est une suspension qui apporte une lumière douce et enveloppante à chaque espace, avec un dôme épuré en céramique mate et une lueur chaude diffusée.',
  concept1:
    'Le projet explore une suspension qui réduit la lumière à l’essentiel, en trouvant l’équilibre juste entre forme, matière et atmosphère.',
  concept2:
    'Le dôme s’inspire d’une silhouette intemporelle, réinterprétée pour les intérieurs modernes avec une finition en céramique mate et un éclairage homogène grâce à son diffuseur opale.',
  exploded:
    'Ovra est conçue pour un usage durable au quotidien, avec un module LED performant, un diffuseur opale haute transmission et une conception simple et réparable qui se démonte facilement.',
};

export const FINISHES = [
  { id: 'abricot', name: 'Abricot', swatch: '#F2A688', cord: '#C88F6F' },
  { id: 'corail', name: 'Corail', swatch: '#F49A77', cord: '#D58767' },
  { id: 'cacao', name: 'Cacao', swatch: '#584838', cord: '#715849' },
  { id: 'creme', name: 'Crème', swatch: '#E8DFD5', cord: '#CCBCAA' },
] as const;
