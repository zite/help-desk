import { List, SignIn, SignOut, Tray, PencilSimpleLine, Compass } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { loginWithRedirect, logout, useAuth } from 'zitejs/auth';
import { Logo } from '../glyphs';
import { useHelpCenter } from '../lib/queries';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { cn } from '../ui/cn';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from '../ui/Menu';
import { Skeleton } from '../ui/Layout';

const navLinkBase = 'inline-flex h-9 items-center rounded-md px-3 text-ui font-medium transition-colors';
const navLinkIdle = 'text-ink-2 hover:bg-hover hover:text-ink';

export function displayNameOf(user: { name?: string | null; email: string } | null | undefined) {
  if (!user) return '';
  return user.name?.trim() || user.email.split('@')[0];
}

export function Header() {
  const { data } = useHelpCenter();
  const { user, isLoading } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const title = data?.settings.helpCenterTitle ?? 'Help Center';
  const name = displayNameOf(user);

  const signOut = () => {
    qc.removeQueries({ queryKey: ['requests'] });
    qc.removeQueries({ queryKey: ['request'] });
    logout({ returnTo: window.location.origin });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-16 w-full max-w-[1040px] items-center gap-2 px-5">
        <Link to="/" className="mr-2 flex min-w-0 items-center gap-2.5 rounded-md">
          <Logo size={28} />
          <span className="truncate font-display text-[20px] leading-6 text-ink">{title}</span>
        </Link>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          <Link to="/" hash="topics" activeOptions={{ includeHash: true }} className={cn(navLinkBase, navLinkIdle)}>
            Browse topics
          </Link>
          <Link
            to="/requests"
            activeOptions={{ exact: true }}
            className={navLinkBase}
            activeProps={{ className: 'text-accent' }}
            inactiveProps={{ className: navLinkIdle }}
          >
            My requests
          </Link>
        </nav>

        <Button asChild variant="primary" size="sm" className="ml-auto hidden sm:inline-flex md:ml-2">
          <Link to="/requests/new">Submit a request</Link>
        </Button>

        {isLoading ? (
          <Skeleton className="ml-1 h-8 w-8 rounded-full" />
        ) : user ? (
          <Menu>
            <MenuTrigger asChild>
              <button type="button" aria-label="Account" className="ml-1 flex h-9 items-center gap-2 rounded-full pl-0.5 pr-0.5 hover:bg-hover md:pr-3">
                <Avatar name={name} size={30} />
                <span className="hidden max-w-[140px] truncate text-ui font-medium text-ink md:inline">{name}</span>
              </button>
            </MenuTrigger>
            <MenuContent align="end">
              <MenuLabel>{user.email}</MenuLabel>
              <MenuItem icon={<Compass size={16} />} className="md:hidden" onSelect={() => navigate({ to: '/', hash: 'topics' })}>
                Browse topics
              </MenuItem>
              <MenuItem icon={<Tray size={16} />} onSelect={() => navigate({ to: '/requests' })}>
                My requests
              </MenuItem>
              <MenuItem icon={<PencilSimpleLine size={16} />} className="sm:hidden" onSelect={() => navigate({ to: '/requests/new' })}>
                Submit a request
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={<SignOut size={16} />} onSelect={signOut}>
                Sign out
              </MenuItem>
            </MenuContent>
          </Menu>
        ) : (
          <>
            <Button variant="ghost" size="sm" leading={<SignIn size={16} />} className="ml-1 hidden md:inline-flex" onClick={() => loginWithRedirect({ redirectUrl: window.location.href })}>
              Sign in
            </Button>
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="sm" icon aria-label="Menu" className="ml-1 md:hidden">
                  <List size={18} />
                </Button>
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem icon={<Compass size={16} />} onSelect={() => navigate({ to: '/', hash: 'topics' })}>
                  Browse topics
                </MenuItem>
                <MenuItem icon={<Tray size={16} />} onSelect={() => navigate({ to: '/requests' })}>
                  My requests
                </MenuItem>
                <MenuItem icon={<PencilSimpleLine size={16} />} onSelect={() => navigate({ to: '/requests/new' })}>
                  Submit a request
                </MenuItem>
                <MenuSeparator />
                <MenuItem icon={<SignIn size={16} />} onSelect={() => loginWithRedirect({ redirectUrl: window.location.href })}>
                  Sign in
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        )}
      </div>
    </header>
  );
}
