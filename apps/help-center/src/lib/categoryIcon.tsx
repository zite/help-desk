import {
  Article,
  BookOpen,
  ChartBar,
  ChatCircle,
  CreditCard,
  Gear,
  Globe,
  Key,
  Lightning,
  Lock,
  Plug,
  Question,
  Receipt,
  RocketLaunch,
  ShieldCheck,
  Sparkle,
  Truck,
  User,
  UserCircle,
  Users,
  Wrench,
  type Icon,
} from '@phosphor-icons/react';

const ICONS: Record<string, Icon> = {
  Article,
  BookOpen,
  ChartBar,
  ChatCircle,
  CreditCard,
  Gear,
  Globe,
  Key,
  Lightning,
  Lock,
  Plug,
  Question,
  Receipt,
  RocketLaunch,
  ShieldCheck,
  Sparkle,
  Truck,
  User,
  UserCircle,
  Users,
  Wrench,
};

export function CategoryIcon({ name, size = 20 }: { name: string | null | undefined; size?: number }) {
  const Glyph = (name && ICONS[name.replace(/Icon$/, '')]) || Article;
  return <Glyph size={size} />;
}
