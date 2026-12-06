import type { ReactNode } from 'react';
import { AuthBackground } from './AuthBackground';
import { AUTH_GLASS_STYLE } from './authStyles';

interface AuthShellProps {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
}

export const AuthShell = ({ title, subtitle, children }: AuthShellProps) => (
  <div className="mx-auto flex h-full w-full max-w-6xl flex-col items-center justify-center gap-6 px-4 py-2 sm:px-6 lg:flex-row lg:gap-12 lg:px-8">
    <div className="relative hidden flex-col items-start justify-center text-left lg:flex lg:w-1/2">
      <AuthBackground tagline="Built for teams that move fast and never miss what matters." />
    </div>

    <div className="flex w-full max-w-sm justify-center sm:max-w-md lg:w-1/2">
      <section aria-labelledby="auth-title" className="relative z-10 flex w-full flex-col gap-4 rounded-2xl border p-5 sm:p-6" style={AUTH_GLASS_STYLE}>
        <header className="flex flex-col gap-1 border-b border-primary-500/30 pb-2.5">
          <h1 id="auth-title" className="t-section font-display font-bold text-text">{title}</h1>
          <p className="t-meta font-display text-text-secondary">{subtitle}</p>
        </header>
        {children}
      </section>
    </div>
  </div>
);
