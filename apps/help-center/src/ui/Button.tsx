import { Slot } from '@radix-ui/react-slot';
import { CircleNotch } from '@phosphor-icons/react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from './cn';
import { Kbd } from './Kbd';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent/90 active:bg-accent/80 shadow-hairline',
  secondary: 'bg-card text-ink border border-line-strong hover:bg-hover active:bg-pressed shadow-hairline',
  ghost: 'text-ink-2 hover:text-ink hover:bg-hover active:bg-pressed',
  quiet: 'text-ink hover:bg-hover active:bg-pressed',
  danger: 'bg-danger text-white hover:bg-danger/90 active:bg-danger/80 dark:text-paper',
  link: 'text-accent underline decoration-accent/40 underline-offset-[3px] hover:decoration-accent px-0 h-auto',
};

const SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2 text-meta gap-1 rounded-sm',
  sm: 'h-8 px-3 text-ui gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-ui gap-2 rounded-md',
  lg: 'h-11 px-5 text-body gap-2 rounded-md',
};

const ICON_SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 w-7 rounded-sm',
  sm: 'h-8 w-8 rounded-md',
  md: 'h-9 w-9 rounded-md',
  lg: 'h-11 w-11 rounded-md',
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Square, icon-only. Always pass an aria-label. */
  icon?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** A keyboard hint rendered inside the button, e.g. "C". */
  shortcut?: string;
  loading?: boolean;
  asChild?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, leading, trailing, shortcut, loading, asChild, className, children, disabled, type, ...rest },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type ?? 'button'}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium transition-[background-color,color,box-shadow] duration-100',
        'disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0',
        VARIANTS[variant],
        icon ? ICON_SIZES[size] : SIZES[size],
        className,
      )}
      {...rest}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <CircleNotch className="animate-spin" size={size === 'lg' ? 18 : 16} weight="bold" /> : leading}
          {children}
          {trailing}
          {shortcut && (
            <Kbd tone={variant === 'primary' ? 'inverse' : 'default'} className="-mr-1 ml-0.5">
              {shortcut}
            </Kbd>
          )}
        </>
      )}
    </Comp>
  );
});
