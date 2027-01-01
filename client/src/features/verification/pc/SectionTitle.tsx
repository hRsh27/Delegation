/** The heading of a part of the page on a wide screen, with how many it holds. */
export const SectionTitle = ({ title, count }: { title: string; count: number }) => (
  <h2 className="flex items-baseline gap-1.5 text-base font-display font-semibold text-text">
    {title}
    <span className="text-sm font-medium tabular-nums text-text-muted">{count}</span>
  </h2>
);
