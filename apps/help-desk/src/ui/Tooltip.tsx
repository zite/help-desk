import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactNode } from 'react';
import { cn } from './cn';
import { Kbd } from './Kbd';

export const TooltipProvider = TooltipPrimitive.Provider;

/** Ink tooltips with an optional shortcut. `content={null}` renders the child bare. */
export function Tooltip({
  content,
  shortcut,
  children,
  side = 'top',
  align = 'center',
  className,
}: {
  content: ReactNode;
  shortcut?: string;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  className?: string;
}) {
  if (content == null || content === '') return <>{children}</>;
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          className={cn('z-[80] flex max-w-[280px] items-center gap-2 rounded-sm bg-ink px-2 py-1 text-meta text-card shadow-pop animate-fade-in', className)}
        >
          <span className="min-w-0">{content}</span>
          {shortcut && <Kbd keys={shortcut} tone="inverse" />}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
