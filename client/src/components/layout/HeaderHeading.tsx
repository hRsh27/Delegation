/** The top bar's title and date: one line where there is room, stacked on narrow tablets. */
export const HeaderHeading = ({ title, date }: { title: string; date: string }) => (
  <div className="hidden min-w-0 flex-col leading-tight sm:flex md:flex-row md:items-baseline md:gap-2">
    <span className="t-card truncate font-display font-bold text-text">{title}</span>
    <span className="hidden text-text-light md:inline" aria-hidden="true">·</span>
    <span className="t-meta shrink-0 font-medium whitespace-nowrap text-text-muted">{date}</span>
  </div>
);
