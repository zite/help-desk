import {
  BookOpenText,
  CalendarBlank,
  ChatCircleText,
  CreditCard,
  Gear,
  Lifebuoy,
  PlugsConnected,
  RocketLaunch,
  ShieldCheck,
  Users,
  type Icon,
} from '@phosphor-icons/react';

/** Categories store a Phosphor icon name so the Help Center can render the same mark. */
export const CATEGORY_ICONS: Record<string, Icon> = {
  RocketLaunch,
  CalendarBlank,
  CreditCard,
  PlugsConnected,
  ShieldCheck,
  Users,
  Gear,
  ChatCircleText,
  Lifebuoy,
  BookOpenText,
};

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

export function CategoryIcon({ name, size = 17, className }: { name: string | null | undefined; size?: number; className?: string }) {
  const Glyph = (name && CATEGORY_ICONS[name]) || BookOpenText;
  return <Glyph size={size} className={className} />;
}
