export const CardProgress = ({ percent, title }: { percent: number; title?: string }) => (
  <span className="flex items-center gap-1.5 ml-auto shrink-0" title={title}>
    <span className="w-12 h-1.5 rounded-full bg-surface-hover overflow-hidden">
      <span className="block h-full rounded-full bg-primary-600 transition-all duration-300 ease-in-out" style={{ width: `${percent}%` }} />
    </span>
    <span className="t-meta font-semibold text-text-muted tabular-nums">{percent}%</span>
  </span>
);
