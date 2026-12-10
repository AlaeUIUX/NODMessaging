/**
 * nod's mark and lockup (brand book, part 3): a pill with three dots, and
 * "nod" in Outfit Bold beside it. One unit runs the drawing: u, the pill's
 * height (85 here). The word's x-height is 0.92u, the gap 0.22u.
 *
 * The dots are holes (evenodd), so whatever is behind the pill shows through.
 */

/** The pill, 126 × 85, with three 6.5-radius dots. */
const PILL = "M42.5 0H83.5A42.5 42.5 0 0 1 83.5 85H42.5A42.5 42.5 0 0 1 42.5 0Z";
const dots = (r: number, gap: number) =>
  [63 - gap, 63, 63 + gap].map((cx) => `M${cx - r} 42.5a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`).join("");

export const MARK_PATH = PILL + dots(6.5, 24);
/** Below 24px the dots grow, so they don't vanish (the micro mark). */
export const MICRO_PATH = PILL + dots(10, 27);

/** The smallest height the standard mark is drawn at. */
export const MARK_MIN = 24;

type MarkProps = {
  /** Height in px; the width follows (126 : 85). */
  height?: number;
  /** Force the micro mark; by default it takes over below 24px. */
  micro?: boolean;
  className?: string;
  title?: string;
};

export function NodMark({ height = 24, micro, className, title }: MarkProps) {
  const small = micro ?? height < MARK_MIN;
  return (
    <svg
      className={className}
      width={(height * 126) / 85}
      height={height}
      viewBox="0 0 126 85"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path fill="currentColor" fillRule="evenodd" d={small ? MICRO_PATH : MARK_PATH} />
    </svg>
  );
}

/**
 * The word, drawn: n, o and d from Outfit Bold as outlines, not text, so it
 * looks the same everywhere and the spacing is set by hand. Its x-height is
 * 0.92u; it starts 0.22u after the pill. A stem next to a round gets a touch
 * more room than two rounds meeting (5.1 against 4.2 units), so the gaps
 * read as one. (Typed at the font's own tracking, o and d nearly touched.)
 */
export const WORD_PATH = "M196.15 80.5V36.01Q196.15 29.81 192.37 26.07Q188.59 22.33 182.73 22.33Q178.75 22.33 175.67 24.02Q172.58 25.71 170.85 28.81Q169.12 31.91 169.12 36.01L159.54 31.34Q159.54 22.09 163.61 15.21Q167.67 8.33 174.82 4.51Q181.97 0.69 191.03 0.69Q199.61 0.69 206.33 4.79Q213.05 8.9 216.91 15.66Q220.77 22.41 220.77 30.46V80.5ZM144.5 80.5V2.3H169.12V80.5ZM268.72 82.27Q256.57 82.27 246.88 76.88Q237.18 71.49 231.55 62.16Q225.92 52.82 225.92 41.24Q225.92 29.65 231.51 20.48Q237.1 11.31 246.8 5.92Q256.49 0.53 268.64 0.53Q280.87 0.53 290.52 5.88Q300.18 11.23 305.81 20.44Q311.44 29.65 311.44 41.24Q311.44 52.82 305.85 62.16Q300.26 71.49 290.6 76.88Q280.95 82.27 268.72 82.27ZM268.64 59.9Q273.95 59.9 277.97 57.57Q281.99 55.24 284.21 51.01Q286.42 46.79 286.42 41.32Q286.42 35.85 284.13 31.71Q281.83 27.56 277.89 25.23Q273.95 22.9 268.64 22.9Q263.49 22.9 259.47 25.27Q255.44 27.64 253.19 31.79Q250.94 35.93 250.94 41.4Q250.94 46.79 253.19 51.01Q255.44 55.24 259.47 57.57Q263.49 59.9 268.64 59.9ZM353.76 82.11Q342.65 82.11 334.05 76.8Q325.45 71.49 320.53 62.32Q315.62 53.15 315.62 41.46Q315.62 29.7 320.53 20.5Q325.44 11.31 334.03 6Q342.62 0.69 353.76 0.69Q361.72 0.69 368.28 3.75Q374.84 6.81 379.06 12.2Q383.28 17.59 383.85 24.5V57.49Q383.28 64.41 379.1 70Q374.92 75.59 368.32 78.85Q361.72 82.11 353.76 82.11ZM358.1 59.9Q363.41 59.9 367.3 57.56Q371.2 55.21 373.42 51.04Q375.64 46.87 375.64 41.4Q375.64 35.9 373.45 31.78Q371.26 27.66 367.34 25.28Q363.41 22.9 358.22 22.9Q353.03 22.9 349.1 25.28Q345.16 27.67 342.86 31.84Q340.56 36.02 340.56 41.4Q340.56 46.79 342.81 50.97Q345.06 55.15 349.06 57.53Q353.07 59.9 358.1 59.9ZM398.81 80.5H374.59V59.5L378.3 40.43L374.19 21.53V-36.32H398.81Z";
/** Where the word's ink is, in the lockup's units: x from and to, the d's ascender, the baseline, the x-height line. */
export const WORD_INK = { from: 144.5, to: 398.81, top: -36.32, baseline: 80.5, xLine: 2.3 };

/** The lockup's drawing box: the pill at 0..126 × 0..85, the d's ascender reaching up to -36.3. */
export const LOCKUP_BOX = { x: 0, y: -37, w: 399, h: 122 };

type LockupProps = {
  /** Height in px of the whole lockup, ascender included. */
  height?: number;
  className?: string;
  title?: string;
  /** Leave the mark out (the wordmark alone). */
  wordOnly?: boolean;
};

export function NodLockup({ height = 28, className, title = "nod", wordOnly }: LockupProps) {
  const box = wordOnly ? { ...LOCKUP_BOX, x: WORD_INK.from - 2, w: WORD_INK.to - WORD_INK.from + 4 } : LOCKUP_BOX;
  return (
    <svg
      className={className}
      width={(height * box.w) / box.h}
      height={height}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      role="img"
      aria-label={title}
    >
      {!wordOnly && <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />}
      <path fill="currentColor" d={WORD_PATH} />
    </svg>
  );
}

/**
 * The stacked lockup: the mark centred above the word, 0.35u between them.
 * For square places: a profile, a sticker, a splash with room above and below.
 */
export function NodStacked({ height = 120, className, title = "nod" }: { height?: number; className?: string; title?: string }) {
  const wordW = WORD_INK.to - WORD_INK.from;
  const gap = 0.35 * 85;
  // The word's top (the d's ascender) sits just under the gap.
  const dy = 85 + gap - WORD_INK.top;
  const h = dy + 82.3;
  return (
    <svg className={className} width={(height * wordW) / h} height={height} viewBox={`0 0 ${wordW} ${h}`} role="img" aria-label={title}>
      <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} transform={`translate(${(wordW - 126) / 2} 0)`} />
      <path fill="currentColor" d={WORD_PATH} transform={`translate(${-WORD_INK.from} ${dy})`} />
    </svg>
  );
}
