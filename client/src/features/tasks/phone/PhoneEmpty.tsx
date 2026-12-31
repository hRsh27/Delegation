import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhoneEmptyProps {
  icon: LucideIcon;
  title: string;
  text: string;
  /** Green, when nothing here is good news. */
  tone?: 'calm' | 'done';
  children?: ReactNode;
}

/** A phone page with nothing on it: what is missing, and the one thing to do about it. */
export const PhoneEmpty = ({ icon: Icon, title, text, tone = 'calm', children }: PhoneEmptyProps) => (
  <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-1.5 px-8 text-center">
    <span className={cn('mb-1.5 flex size-14 items-center justify-center rounded-full', tone === 'done' ? 'bg-success-strong text-white' : 'bg-primary-500/15 text-primary-700 dark:bg-primary-500/25 dark:text-primary-200')} aria-hidden="true">
      <Icon className="size-6" />
    </span>
    <h2 className="t-section font-display font-semibold text-text">{title}</h2>
    <p className="text-sm text-balance text-text-muted">{text}</p>
    {children}
  </div>
);
