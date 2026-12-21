import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { cn } from './cn';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const WIDTHS = { sm: 'w-[440px]', md: 'w-[580px]', lg: 'w-[760px]' } as const;

/**
 * Dialogs sit high on the screen (not centred) so a growing body pushes down,
 * never up, and the title stays where the eye already is.
 */
export function DialogContent({
  children,
  size = 'md',
  className,
  label,
  onEscapeKeyDown,
}: {
  children: ReactNode;
  size?: keyof typeof WIDTHS;
  className?: string;
  /** Accessible title when the visible header is custom. */
  label?: string;
  onEscapeKeyDown?: (e: KeyboardEvent) => void;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[rgb(var(--shadow)/0.3)] backdrop-blur-[1.5px] animate-fade-in dark:bg-black/55" />
      <DialogPrimitive.Content
        onOpenAutoFocus={e => {
          // Start in the first field (or a `data-autofocus` element), not on the close button.
          const root = e.currentTarget as HTMLElement;
          const target =
            root.querySelector<HTMLElement>('[data-autofocus]') ??
            root.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]), textarea:not([disabled])');
          if (target) {
            e.preventDefault();
            target.focus();
          }
        }}
        onEscapeKeyDown={onEscapeKeyDown}
        aria-describedby={undefined}
        className={cn(
          'fixed left-1/2 top-[max(24px,10vh)] z-[65] flex max-h-[min(84vh,calc(100dvh-48px))] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl border border-line bg-card text-ink shadow-pop outline-none animate-dialog-in',
          WIDTHS[size],
          className,
        )}
      >
        {label && <DialogPrimitive.Title className="sr-only">{label}</DialogPrimitive.Title>}
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogHeader({ title, description, children }: { title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-6 pb-2 pt-5">
      <div className="min-w-0 flex-1">
        <DialogPrimitive.Title className="font-display text-display-sm text-ink">{title}</DialogPrimitive.Title>
        {description && <DialogPrimitive.Description className="mt-1 text-ui text-ink-2">{description}</DialogPrimitive.Description>}
        {children}
      </div>
      <DialogPrimitive.Close asChild>
        <Button variant="ghost" size="sm" icon aria-label="Close" className="-mr-2 -mt-0.5">
          <X size={17} />
        </Button>
      </DialogPrimitive.Close>
    </div>
  );
}

export function DialogBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('min-h-0 flex-1 overflow-y-auto px-6 py-3', className)}>{children}</div>;
}

export function DialogFooter({ children, className, start }: { children: ReactNode; className?: string; start?: ReactNode }) {
  return (
    <div className={cn('flex items-center gap-2 border-t border-line bg-paper px-6 py-3.5', className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2">{start}</div>
      {children}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={o => !o && onCancel()}>
      <DialogContent size="sm">
        <div className="px-6 pb-4 pt-6">
          <DialogPrimitive.Title className="font-display text-display-sm">{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="mt-1.5 text-body text-ink-2">{description}</DialogPrimitive.Description>}
        </div>
        <div className="flex justify-end gap-2 px-6 pb-6">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} data-autofocus>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
