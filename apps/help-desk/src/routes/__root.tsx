import { createRootRouteWithContext, HeadContent, Outlet, Scripts, useRouterState } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import type { ZiteRouterContext } from 'zitejs/start';
import appCss from '../index.css?url';

export const Route = createRootRouteWithContext<ZiteRouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Help Desk' },
      { name: 'description', content: 'Help Desk: a shared inbox, SLAs, macros, knowledge base and reports for your support team.' },
      { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#f8f7f4' },
      { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#121211' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400..700&family=Geist+Mono:wght@400;500&family=Newsreader:opsz,wght@6..72,400..600&display=swap',
      },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  component: Outlet,
  shellComponent: RootDocument,
});

const PAGE_BACKGROUND = `html { background: #f8f7f4; color-scheme: light; } html.dark { background: #121211; color-scheme: dark; }`;

// Applies the saved theme before first paint, so a dark-mode visitor never sees a white flash.
const THEME_BEFORE_PAINT = `(function () {
  try {
    var t = localStorage.getItem('help-desk:theme') || 'system';
    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();`;

function RootDocument({ children }: { children: ReactNode }) {
  return (
    // The theme script below sets the dark class before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <style dangerouslySetInnerHTML={{ __html: PAGE_BACKGROUND }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BEFORE_PAINT }} />
      </head>
      <body>
        <NavigationProgress />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// The bar appears at once and creeps towards the end while the page loads, so opacity and width each get their own timing.
const PHASE_CLASSES = {
  idle: 'scale-x-0 opacity-0 [transition:none]',
  running: 'scale-x-90 opacity-100 [transition:transform_8s_cubic-bezier(0.1,0.7,0.3,1),opacity_150ms]',
  done: 'scale-x-100 opacity-0 [transition:transform_200ms_ease-out,opacity_300ms_ease-out_200ms]',
} as const;

/** A thin bar while a click's next page loads, since the current page stays on screen until it's ready. */
function NavigationProgress() {
  const navigating = useRouterState({ select: state => state.status === 'pending' });
  const [phase, setPhase] = useState<keyof typeof PHASE_CLASSES>('idle');

  useEffect(() => {
    if (navigating) {
      // A click during the last bar's fade starts a new bar from empty, rather than shrinking the full one.
      setPhase(current => (current === 'done' ? 'idle' : current));
      // A quick navigation finishes before the bar would appear, so it never flickers.
      const show = setTimeout(() => setPhase('running'), 150);
      return () => clearTimeout(show);
    }
    setPhase(current => (current === 'running' ? 'done' : 'idle'));
    // Long enough for the done transition: 200 ms to fill, then a 300 ms fade.
    const hide = setTimeout(() => setPhase('idle'), 500);
    return () => clearTimeout(hide);
  }, [navigating]);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-primary motion-reduce:[transition:none] ${PHASE_CLASSES[phase]}`}
    />
  );
}
