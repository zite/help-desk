import { CaretDown, Desktop, Keyboard, List, MagnifyingGlass, Moon, Plus, Sun } from '@phosphor-icons/react';
import { Link, useLocation } from '@tanstack/react-router';
import { inboxLink } from '../lib/links';
import { Logo } from '../glyphs';
import { useTheme } from '../lib/theme';
import { useWorkspace } from '../lib/workspace';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { cn } from '../ui/cn';
import { Kbd } from '../ui/Kbd';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '../ui/Menu';
import { Tooltip } from '../ui/Tooltip';
import { useAppActions } from './actions';

const NAV = [
  { id: 'inbox', link: inboxLink('mine'), label: 'Inbox', match: ['/inbox', '/tickets'] },
  { id: 'customers', link: { to: '/customers' }, label: 'Customers', match: ['/customers', '/organizations'] },
  { id: 'kb', link: { to: '/kb' }, label: 'Knowledge base', match: ['/kb'] },
  { id: 'reports', link: { to: '/reports' }, label: 'Reports', match: ['/reports'] },
  { id: 'settings', link: { to: '/settings' }, label: 'Settings', match: ['/settings'] },
] as const;

export function TopBar() {
  const ws = useWorkspace();
  const { openNewTicket, openPalette, openShortcuts } = useAppActions();
  const [theme, setTheme] = useTheme();
  const pathname = useLocation({ select: l => l.pathname });
  const isActive = (match: readonly string[]) => match.some(m => pathname === m || pathname.startsWith(`${m}/`));
  const mine = ws.counts.mine ?? 0;

  return (
    <header className="relative z-30 flex h-[52px] shrink-0 items-center gap-2 border-b border-line bg-card px-3 sm:px-4">
      <Link {...inboxLink('mine')} className="mr-2 flex items-center gap-2.5 rounded-md pr-1" aria-label="Help Desk home">
        <Logo size={26} />
        <span className="hidden text-[15px] font-semibold tracking-[-0.01em] text-ink xl:inline">{ws.settings.companyName} Help Desk</span>
      </Link>

      <nav className="hidden items-center gap-0.5 md:flex" aria-label="Sections">
        {NAV.map(item => {
          const active = isActive(item.match);
          return (
            <Link
              key={item.id}
              {...item.link}
              className={cn(
                'relative inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-ui font-medium transition-colors',
                active ? 'bg-selected text-accent' : 'text-ink-2 hover:bg-hover hover:text-ink',
              )}
            >
              {item.label}
              {item.id === 'inbox' && mine > 0 && (
                <span className={cn('tabular rounded-full px-1.5 text-[11.5px] font-semibold', active ? 'bg-accent text-on-accent' : 'bg-sunken text-ink-2')}>{mine}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="sm" icon aria-label="Sections" className="md:hidden">
            <List size={18} />
          </Button>
        </MenuTrigger>
        <MenuContent>
          {NAV.map(item => (
            <MenuItem key={item.id} asChild>
              <Link {...item.link}>{item.label}</Link>
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={openPalette}
          className="hidden h-9 w-[320px] shrink-0 items-center gap-2 rounded-md border border-line bg-paper px-3 text-ui text-ink-3 transition-colors hover:border-line-strong hover:text-ink-2 lg:flex"
        >
          <MagnifyingGlass size={16} />
          <span className="min-w-0 flex-1 truncate whitespace-nowrap text-left">Search tickets, people, articles</span>
          <Kbd keys="mod+k" />
        </button>
        <Tooltip content="Search" shortcut="mod+k">
          <Button variant="ghost" size="sm" icon aria-label="Search" onClick={openPalette} className="lg:hidden">
            <MagnifyingGlass size={18} />
          </Button>
        </Tooltip>
        <Tooltip content="New ticket" shortcut="C">
          <Button variant="primary" size="sm" leading={<Plus size={16} weight="bold" />} onClick={() => openNewTicket()}>
            <span className="hidden sm:inline">New ticket</span>
          </Button>
        </Tooltip>

        <Menu>
          <MenuTrigger asChild>
            <button type="button" className="flex items-center gap-1 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-hover" aria-label="Account">
              <Avatar name={ws.me.name} size={30} />
              <CaretDown size={12} className="text-ink-3" />
            </button>
          </MenuTrigger>
          <MenuContent align="end" className="w-[240px]">
            <div className="px-2.5 pb-2 pt-1.5">
              <div className="truncate text-ui font-semibold text-ink">{ws.me.name}</div>
              <div className="truncate text-meta text-ink-3">
                {ws.me.email} · {ws.me.role}
              </div>
            </div>
            <MenuSeparator />
            <MenuLabel>Theme</MenuLabel>
            <MenuRadioGroup value={theme} onValueChange={v => setTheme(v as typeof theme)}>
              <MenuRadioItem value="light" icon={<Sun size={16} />}>
                Light
              </MenuRadioItem>
              <MenuRadioItem value="dark" icon={<Moon size={16} />}>
                Dark
              </MenuRadioItem>
              <MenuRadioItem value="system" icon={<Desktop size={16} />}>
                System
              </MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuItem icon={<Keyboard size={16} />} shortcut="?" onSelect={openShortcuts}>
              Keyboard shortcuts
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </header>
  );
}
