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

/** The lockup's drawing box: the pill at 0..126 × 0..85, the word's ascender reaching up to -32. */
export const LOCKUP_BOX = { x: 0, y: -32, w: 421, h: 118 };
/** Where the word sits in that box (from the logo artwork). */
export const WORD = { x: 136.7, baseline: 80.5, size: 156, spacing: -7.02 };

type LockupProps = {
  /** Height in px of the whole lockup, ascender included. */
  height?: number;
  className?: string;
  title?: string;
  /** Leave the mark out (the wordmark alone). */
  wordOnly?: boolean;
};

export function NodLockup({ height = 28, className, title = "nod", wordOnly }: LockupProps) {
  const box = wordOnly ? { ...LOCKUP_BOX, x: 128, w: LOCKUP_BOX.w - 128 } : LOCKUP_BOX;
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
      <text
        x={WORD.x}
        y={WORD.baseline}
        fill="currentColor"
        fontSize={WORD.size}
        fontWeight={700}
        letterSpacing={WORD.spacing}
        style={{ fontFamily: "var(--font-outfit), system-ui, sans-serif" }}
      >
        nod
      </text>
    </svg>
  );
}
