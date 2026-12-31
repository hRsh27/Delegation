import { AnimatePresence, m, useReducedMotion } from 'framer-motion';

const IN = { y: '-70%', opacity: 0 };
const REST = { y: 0, opacity: 1 };
const OUT = { y: '70%', opacity: 0 };

/** A column's count. The old figure rolls out as the new one rolls in. */
export const ColumnCount = ({ count }: { count: number }) => {
  const duration = useReducedMotion() ? 0 : 0.24;
  return (
    <span className="relative inline-flex overflow-clip">
      <AnimatePresence initial={false} mode="popLayout">
        <m.span key={count} initial={IN} animate={REST} exit={OUT} transition={{ duration, ease: [0.22, 1, 0.36, 1] }} className="inline-block">
          {count}
        </m.span>
      </AnimatePresence>
    </span>
  );
};
