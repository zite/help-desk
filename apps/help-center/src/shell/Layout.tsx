import { useEffect, type ReactNode } from 'react';
import { Outlet, useLocation } from '@tanstack/react-router';
import { useHelpCenter } from '../lib/queries';
import { cn } from '../ui/cn';
import { Header } from './Header';

function ScrollManager() {
  const pathname = useLocation({ select: l => l.pathname });
  const hash = useLocation({ select: l => l.hash });
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.replace(/^#/, ''));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

function Footer() {
  const { data } = useHelpCenter();
  const s = data?.settings;
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-2 px-5 py-8 text-meta text-ink-3 sm:flex-row sm:items-center sm:justify-between">
        <span>
          © {new Date().getFullYear()} {s?.companyName ?? ''}
        </span>
        {s?.supportEmail && (
          <span>
            Prefer email? Write to{' '}
            <a href={`mailto:${s.supportEmail}`} className="text-accent underline decoration-accent/40 underline-offset-[3px] hover:decoration-accent">
              {s.supportEmail}
            </a>
          </span>
        )}
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-full flex-col">
      <ScrollManager />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

/** The reading column every page sits in. */
export function Container({ children, className, narrow }: { children: ReactNode; className?: string; narrow?: boolean }) {
  return <div className={cn('mx-auto w-full px-5', narrow ? 'max-w-[760px]' : 'max-w-[1040px]', className)}>{children}</div>;
}
