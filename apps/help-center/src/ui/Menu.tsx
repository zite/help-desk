import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import { CaretRight, Check } from '@phosphor-icons/react';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from './cn';
import { Kbd } from './Kbd';
import { floatingSurface } from './Popover';

const content = cn('z-[75] min-w-[210px] p-1 animate-pop-in', floatingSurface);
const item = cn(
  'relative flex h-9 cursor-default select-none items-center gap-2.5 rounded-sm px-2.5 text-ui text-ink outline-none',
  'data-[highlighted]:bg-sunken data-[disabled]:pointer-events-none data-[disabled]:opacity-45 [&_svg]:shrink-0',
);
const label = 'px-2.5 pb-1 pt-2 text-micro font-semibold uppercase text-ink-3';
const separator = '-mx-1 my-1 h-px bg-line';

type ItemExtras = { icon?: ReactNode; shortcut?: string; hint?: ReactNode; destructive?: boolean };

function ItemBody({ icon, shortcut, hint, destructive, children }: ItemExtras & { children: ReactNode }) {
  return (
    <>
      {icon !== undefined && <span className={cn('flex w-[18px] items-center justify-center text-ink-2', destructive && 'text-danger')}>{icon}</span>}
      <span className={cn('min-w-0 flex-1 truncate', destructive && 'text-danger')}>{children}</span>
      {hint && <span className="shrink-0 text-meta text-ink-3">{hint}</span>}
      {shortcut && <Kbd keys={shortcut} tone="bare" className="min-w-0 px-0" />}
    </>
  );
}

export const Menu = DropdownPrimitive.Root;
export const MenuTrigger = DropdownPrimitive.Trigger;
export const MenuGroup = DropdownPrimitive.Group;
export const MenuSub = DropdownPrimitive.Sub;
export const MenuRadioGroup = DropdownPrimitive.RadioGroup;

export const MenuContent = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof DropdownPrimitive.Content>>(function MenuContent(
  { className, align = 'start', sideOffset = 6, ...props },
  ref,
) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content ref={ref} align={align} sideOffset={sideOffset} collisionPadding={10} className={cn(content, className)} {...props} />
    </DropdownPrimitive.Portal>
  );
});

export const MenuItem = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof DropdownPrimitive.Item> & ItemExtras>(function MenuItem(
  { className, icon, shortcut, hint, destructive, children, ...props },
  ref,
) {
  return (
    <DropdownPrimitive.Item ref={ref} className={cn(item, className)} {...props}>
      <ItemBody icon={icon} shortcut={shortcut} hint={hint} destructive={destructive}>
        {children}
      </ItemBody>
    </DropdownPrimitive.Item>
  );
});

export const MenuCheckboxItem = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof DropdownPrimitive.CheckboxItem> & ItemExtras>(
  function MenuCheckboxItem({ className, icon, shortcut, hint, children, checked, ...props }, ref) {
    return (
      <DropdownPrimitive.CheckboxItem ref={ref} checked={checked} className={cn(item, className)} {...props}>
        <ItemBody icon={icon} shortcut={shortcut} hint={hint}>
          {children}
        </ItemBody>
        <span className="flex w-4 justify-end text-accent">{checked ? <Check size={15} weight="bold" /> : null}</span>
      </DropdownPrimitive.CheckboxItem>
    );
  },
);

export const MenuRadioItem = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof DropdownPrimitive.RadioItem> & ItemExtras>(
  function MenuRadioItem({ className, icon, shortcut, hint, children, ...props }, ref) {
    return (
      <DropdownPrimitive.RadioItem ref={ref} className={cn(item, className)} {...props}>
        <ItemBody icon={icon} shortcut={shortcut} hint={hint}>
          {children}
        </ItemBody>
        <DropdownPrimitive.ItemIndicator className="flex w-4 justify-end text-accent">
          <Check size={15} weight="bold" />
        </DropdownPrimitive.ItemIndicator>
      </DropdownPrimitive.RadioItem>
    );
  },
);

export function MenuLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <DropdownPrimitive.Label className={cn(label, className)}>{children}</DropdownPrimitive.Label>;
}

export function MenuSeparator() {
  return <DropdownPrimitive.Separator className={separator} />;
}

export function MenuSubTrigger({ icon, children, hint, className }: { icon?: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <DropdownPrimitive.SubTrigger className={cn(item, 'data-[state=open]:bg-sunken', className)}>
      <ItemBody icon={icon} hint={hint}>
        {children}
      </ItemBody>
      <CaretRight size={12} className="text-ink-3" />
    </DropdownPrimitive.SubTrigger>
  );
}

export function MenuSubContent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.SubContent sideOffset={4} collisionPadding={10} className={cn(content, 'max-h-[380px] overflow-y-auto', className)}>
        {children}
      </DropdownPrimitive.SubContent>
    </DropdownPrimitive.Portal>
  );
}
