export const StepHeading = ({ step, title, subtitle }: { step: number; title: string; subtitle?: string }) => (
  <div className="flex items-start gap-2">
    <span className="flex items-center justify-center size-6 shrink-0 max-sm:hidden rounded-full bg-primary-500/10 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 t-meta font-display font-bold">
      {step}
    </span>
    <div className="flex flex-col min-w-0">
      <h3 className="t-card max-sm:t-section font-display font-semibold max-sm:font-bold text-text leading-6">{title}</h3>
      {/* Phones keep the numbered title only; the hint under it is for wider screens. */}
      {subtitle && <p className="t-meta font-display text-text-muted leading-snug max-sm:hidden">{subtitle}</p>}
    </div>
  </div>
);
