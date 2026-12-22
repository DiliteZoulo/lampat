import React from 'react';

export function OvraLogoSvg() {
  return (
    <svg viewBox="0 0 24 22" fill="none" aria-hidden="true">
      <path d="M12 0 24 10H0Z M12 9 24 19H0Z" fill="#21170F" />
    </svg>
  );
}

export function ArrowRightSvg({ width }: { width: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      style={{ width: `${width}px`, height: `${width}px`, flexShrink: 0 }}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 8h11M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InstagramIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 20 20" style={{ width: `${size}px`, height: `${size}px` }} fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="4.5" fill="#21170F" />
      <circle cx="10" cy="10" r="3.8" stroke="#F6F1EC" strokeWidth="1.6" />
      <circle cx="14.6" cy="5.4" r="1.1" fill="#F6F1EC" />
    </svg>
  );
}

export function TwitterIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 20 20" style={{ width: `${size}px`, height: `${size}px` }} fill="none" aria-hidden="true">
      <path
        d="M19 4.5a7.4 7.4 0 0 1-2.12.58 3.7 3.7 0 0 0 1.62-2.04 7.36 7.36 0 0 1-2.34.9A3.69 3.69 0 0 0 9.88 7.3 10.47 10.47 0 0 1 2.28 3.45a3.69 3.69 0 0 0 1.14 4.92 3.66 3.66 0 0 1-1.67-.46v.05a3.69 3.69 0 0 0 2.96 3.61 3.7 3.7 0 0 1-1.66.06 3.69 3.69 0 0 0 3.45 2.56A7.4 7.4 0 0 1 1 15.72 10.44 10.44 0 0 0 6.65 17.4c6.78 0 10.49-5.62 10.49-10.49 0-.16 0-.32-.01-.48A7.5 7.5 0 0 0 19 4.5Z"
        fill="#21170F"
      />
    </svg>
  );
}

export function FacebookIcon({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 20 20" style={{ width: `${size}px`, height: `${size}px` }} fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="17" height="17" rx="3" fill="#21170F" />
      <path
        d="M13.6 10.6h-1.85V18.5H9.1v-7.9H7.45V8.3H9.1V6.85c0-1.95 1.1-3.1 2.95-3.1.85 0 1.55.07 1.75.1v2.1h-1.15c-.85 0-1.05.45-1.05 1.15V8.3h2.3l-.3 2.3Z"
        fill="#F6F1EC"
      />
    </svg>
  );
}

export function LineArtLampSvg() {
  return (
    <svg viewBox="0 0 306 300" width="100%" height="100%" fill="none" aria-hidden="true" data-line-art-svg="true">
      <g
        stroke="#21170F"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        data-stroke-group="true"
      >
        <line x1="151" y1="-1" x2="151" y2="88" />
        <line x1="155" y1="-1" x2="155" y2="88" />
        <path d="M145 88 h16 l2 12 h-20 Z" />
        <path d="M6 262 C 6 170, 70 100, 153 100 C 236 100, 300 170, 300 262" />
        <ellipse cx="153" cy="264" rx="149" ry="30" />
        <ellipse cx="153" cy="268" rx="138" ry="24" />
      </g>
    </svg>
  );
}
