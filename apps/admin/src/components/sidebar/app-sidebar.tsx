'use client';
/**
 * RaffleX admin sidebar — the sidebar-07 assembly (header switcher →
 * SidebarContent with collapsible nav groups + a secondary group →
 * SidebarFooter user menu → rail), dressed in the RaffleX design system.
 * sidebar-07's sample teams/projects/user are replaced with real admin nav.
 */
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Chevron,
  Collapsible,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from './sidebar';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from './menu';

/* sidebar-07 `navMain`: top-level items with optional collapsible children. */
const NAV_MAIN = [
  { title: 'Dashboard', href: '/', glyph: '📊' },
  {
    title: 'Games',
    glyph: '🎮',
    href: '/games',
    items: [
      { title: 'All games', href: '/games' },
      { title: 'Featured', href: '/games?filter=featured' },
    ],
  },
  { title: 'Coin rate', href: '/coin-rate', glyph: '📈' },
  {
    title: 'Payouts',
    glyph: '📤',
    href: '/payouts',
    items: [
      { title: 'Pending', href: '/payouts' },
      { title: 'History', href: '/payouts?tab=history' },
    ],
  },
] as const;

/* sidebar-07 `projects`: a secondary group, hidden when collapsed to icon. */
const SHORTCUTS = [
  { title: 'Player app', href: 'http://localhost:3000', glyph: '↗' },
  { title: 'Design system', href: '/', glyph: '🎨' },
] as const;

interface Workspace {
  name: string;
  env: string;
  glyph: string;
}
const WORKSPACES: Workspace[] = [
  { name: 'Production', env: 'useragency.nsspostings.com', glyph: '🟢' },
  { name: 'Staging', env: 'staging.rafflex.app', glyph: '🟡' },
  { name: 'Local', env: 'localhost:3100', glyph: '💻' },
];

const ADMIN_USER = { name: 'Ama Owusu', email: 'ama@rafflex.app', role: 'Super Admin' };

function isActive(pathname: string, href: string) {
  const base = href.split('?')[0]!;
  return base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(`${base}/`);
}

export function AppSidebar() {
  const pathname = usePathname();
  return (
    <Sidebar>
      <SidebarHeader>
        <WorkspaceSwitcher />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarMenu>
            {NAV_MAIN.map((item) => (
              <NavItem key={item.title} item={item} pathname={pathname} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup className="group-data-[state=collapsed]/sidebar:hidden">
          <SidebarGroupLabel>Shortcuts</SidebarGroupLabel>
          <SidebarMenu>
            {SHORTCUTS.map((s) => {
              const external = s.href.startsWith('http');
              const inner = (
                <SidebarMenuButton tooltip={s.title}>
                  <span className="text-base leading-none w-5 text-center shrink-0" aria-hidden>
                    {s.glyph}
                  </span>
                  <span className="group-data-[state=collapsed]/sidebar:hidden">{s.title}</span>
                </SidebarMenuButton>
              );
              return (
                <SidebarMenuItem key={s.title}>
                  {external ? (
                    <a href={s.href} target="_blank" rel="noreferrer">
                      {inner}
                    </a>
                  ) : (
                    <Link href={s.href}>{inner}</Link>
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

/* ---------- one nav row (flat link, or collapsible group) ---------- */
function NavItem({ item, pathname }: { item: (typeof NAV_MAIN)[number]; pathname: string }) {
  const active = isActive(pathname, item.href);
  const hasChildren = 'items' in item && item.items;
  const [open, setOpen] = useState(active && !!hasChildren);

  if (!hasChildren) {
    return (
      <SidebarMenuItem>
        <LinkButton href={item.href} active={active} tooltip={item.title} glyph={item.glyph} label={item.title} />
      </SidebarMenuItem>
    );
  }

  return (
    <SidebarMenuItem>
      <Collapsible
        open={open}
        onOpenChange={setOpen}
        trigger={(isOpen, toggle) => (
          <SidebarMenuButton active={active} tooltip={item.title} onClick={toggle}>
            <span className="text-base leading-none w-5 text-center shrink-0" aria-hidden>
              {item.glyph}
            </span>
            <span className="group-data-[state=collapsed]/sidebar:hidden">{item.title}</span>
            <Chevron className={`ml-auto transition-transform duration-[var(--rx-dur-fast)] group-data-[state=collapsed]/sidebar:hidden ${isOpen ? 'rotate-90' : ''}`} />
          </SidebarMenuButton>
        )}
      >
        <SidebarMenuSub>
          {item.items!.map((sub) => (
            <SidebarMenuSubItem key={sub.title}>
              <Link href={sub.href}>
                {/* Base-path match only — query-param sub-routes share a page in this mock admin. */}
                <SidebarMenuSubButton active={isActive(pathname, sub.href) && sub.href === item.href}>{sub.title}</SidebarMenuSubButton>
              </Link>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </Collapsible>
    </SidebarMenuItem>
  );
}

/** A menu button that navigates (wraps the button in next/link or an anchor). */
function LinkButton({ href, active, tooltip, glyph, label }: { href: string; active?: boolean; tooltip: string; glyph: string; label: string }) {
  return (
    <Link href={href}>
      <SidebarMenuButton active={active} tooltip={tooltip}>
        <span className="text-base leading-none w-5 text-center shrink-0" aria-hidden>
          {glyph}
        </span>
        <span className="group-data-[state=collapsed]/sidebar:hidden">{label}</span>
      </SidebarMenuButton>
    </Link>
  );
}

/* ---------- header workspace switcher (sidebar-07 TeamSwitcher) ---------- */
function WorkspaceSwitcher() {
  const [active, setActive] = useState<Workspace>(WORKSPACES[0]!);
  return (
    <Menu
      align="start"
      trigger={() => (
        <SidebarMenuButton size="lg" tooltip={active.name} className="w-full">
          <span className="flex size-8 items-center justify-center rounded-[var(--rx-radius-sm)] bg-[var(--rx-bg)] shadow-[var(--rx-bevel-in)] text-sm shrink-0" aria-hidden>
            {active.glyph}
          </span>
          <span className="grid flex-1 text-left leading-tight group-data-[state=collapsed]/sidebar:hidden">
            <span className="truncate font-bold text-[var(--rx-text)]" style={{ fontFamily: 'var(--rx-font-display)' }}>
              RaffleX
            </span>
            <span className="truncate text-[11px] text-[var(--rx-text-faint)]">{active.name}</span>
          </span>
          <Chevron className="ml-auto rotate-90 text-[var(--rx-text-faint)] group-data-[state=collapsed]/sidebar:hidden" />
        </SidebarMenuButton>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>Environments</MenuLabel>
          {WORKSPACES.map((w) => (
            <MenuItem
              key={w.name}
              onClick={() => {
                setActive(w);
                close();
              }}
            >
              <span aria-hidden>{w.glyph}</span>
              <span className="flex-1">
                {w.name}
                <span className="block text-[11px] text-[var(--rx-text-faint)]">{w.env}</span>
              </span>
              {w.name === active.name && <span className="text-[var(--rx-gold)]">✓</span>}
            </MenuItem>
          ))}
        </>
      )}
    </Menu>
  );
}

/* ---------- footer user menu (sidebar-07 NavUser) ---------- */
function NavUser() {
  const router = useRouter();
  const initials = ADMIN_USER.name
    .split(' ')
    .map((p) => p[0])
    .join('');
  return (
    <Menu
      align="start"
      trigger={() => (
        <SidebarMenuButton size="lg" tooltip={ADMIN_USER.name} className="w-full">
          <span className="flex size-8 items-center justify-center rounded-full bg-[image:var(--rx-grad-gold)] text-[var(--rx-text-on-gold)] text-xs font-bold shadow-[var(--rx-bevel-out-gold)] shrink-0" aria-hidden>
            {initials}
          </span>
          <span className="grid flex-1 text-left leading-tight group-data-[state=collapsed]/sidebar:hidden">
            <span className="truncate font-semibold text-[var(--rx-text)]">{ADMIN_USER.name}</span>
            <span className="truncate text-[11px] text-[var(--rx-text-faint)]">{ADMIN_USER.role}</span>
          </span>
          <Chevron className="ml-auto rotate-90 text-[var(--rx-text-faint)] group-data-[state=collapsed]/sidebar:hidden" />
        </SidebarMenuButton>
      )}
    >
      {(close) => (
        <>
          <MenuLabel>{ADMIN_USER.email}</MenuLabel>
          <MenuSeparator />
          <MenuItem onClick={close}>👤 Account</MenuItem>
          <MenuItem onClick={close}>🔔 Notifications</MenuItem>
          <MenuSeparator />
          <MenuItem
            danger
            onClick={() => {
              close();
              router.push('/');
            }}
          >
            ⎋ Log out
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
