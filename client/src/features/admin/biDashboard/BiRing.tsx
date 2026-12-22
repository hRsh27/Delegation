import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface RingSegment {
  key: string;
  value: number;
  color: string;
}

interface BiRingProps {
  /** Arcs drawn clockwise from the top, each its share of `total`. */
  segments: RingSegment[];
  /** What a full ring stands for. Defaults to the sum of the segments. */
  total?: number;
  size?: number;
  thickness?: number;
  label: string;
  className?: string;
  children?: ReactNode;
}

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** A small gap between arcs, so neighbouring colours never bleed into each other. */
const GAP = 2.5;

/** A donut ring: one arc for a score, or several for a split. The arcs sweep in once on mount and glide when the figures change. */
export const BiRing = ({ segments, total, size = 56, thickness = 8, label, className, children }: BiRingProps) => {
  // Start empty and fill on the next frame, so the arcs sweep in instead of popping.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const parts = segments.filter((s) => s.value > 0);
  const whole = total ?? parts.reduce((sum, s) => sum + s.value, 0);
  const gap = parts.length > 1 ? GAP : 0;
  // The stroke is drawn in viewBox units, so scale the pixel thickness to the 120-unit box.
  const stroke = (thickness / size) * 120;

  let offset = 0;
  const arcs = whole > 0
    ? parts.map((s) => {
      const length = Math.min(1, s.value / whole) * CIRCUMFERENCE;
      const arc = { ...s, start: offset, length: Math.max(0, length - gap) };
      offset += length;
      return arc;
    })
    : [];

  return (
    <div role="img" aria-label={label} className={cn('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={RADIUS} fill="none" stroke="var(--color-surface-hover)" strokeWidth={stroke} />
        {arcs.map((a) => (
          <circle
            key={a.key}
            cx="60"
            cy="60"
            r={RADIUS}
            fill="none"
            stroke={a.color}
            strokeWidth={stroke}
            strokeLinecap={arcs.length === 1 ? 'round' : 'butt'}
            strokeDasharray={`${shown ? a.length : 0} ${CIRCUMFERENCE}`}
            strokeDashoffset={-a.start}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        ))}
      </svg>
      {children && <div className="relative flex flex-col items-center justify-center text-center leading-none">{children}</div>}
    </div>
  );
};

/** One score out of 100 as a ring in the score's own colour. */
export const ScoreRing = ({ score, color, size, thickness, label, children, className }: {
  score: number | null | undefined;
  color: string;
  size?: number;
  thickness?: number;
  label: string;
  children?: ReactNode;
  className?: string;
}) => (
  <BiRing
    segments={score == null ? [] : [{ key: 'score', value: Math.max(0, Math.min(100, score)), color }]}
    total={100}
    size={size}
    thickness={thickness}
    label={label}
    className={className}
  >
    {children}
  </BiRing>
);
