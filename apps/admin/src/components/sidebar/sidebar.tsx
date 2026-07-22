'use client';
/**
 * Sidebar primitive kit — structural port of shadcn's `sidebar-07` block
 * (collapsible-to-icon sidebar: provider, rail, header/content/footer,
 * collapsible nav groups, inset + trigger). The COMPOSITION and behavior
 * mirror sidebar-07; the styling is RaffleX's own skeuomorphic design
 * system (no Radix, no lucide, no shadcn theme).
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cx } from '@rafflex/ui';

const COOKIE = 'rx_sidebar';
const SHORTCUT_KEY = 'b';

type SidebarState = 'expanded' | 'collapsed';

interface SidebarContextValue {
  state: SidebarState;
  isMobile: boolean;
  openMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useSidebar must be used inside <SidebarProvider>');
  return ctx;
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SidebarState>('expanded');
  const [isMobile, setIsMobile] = useState(false);
  const [openMobile, setOpenMobile] = useState(false);

  // Hydrate collapse state from cookie + track viewport (avoids SSR mismatch).
  useEffect(() => {
    const saved = document.cookie
      .split('; ')
      .find((c) => c.startsWith(`${COOKIE}=`))
      ?.split('=')[1];
    if (saved === 'collapsed' || saved === 'expanded') setState(saved);

    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const toggle = useCallback(() => {
    if (isMobile) {
      setOpenMobile((o) => !o);
      return;
    }
    setState((s) => {
      const next = s === 'expanded' ? 'collapsed' : 'expanded';
      document.cookie = `${COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}`;
      return next;
    });
  }, [isMobile]);

  // ⌘B / Ctrl+B toggles the sidebar (sidebar-07 parity).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === SHORTCUT_KEY && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const value = useMemo<SidebarContextValue>(
    () => ({ state, isMobile, openMobile, setOpenMobile, toggle }),
    [state, isMobile, openMobile, toggle],
  );

  return (
    <SidebarContext.Provider value={value}>
      <div className="flex min-h-dvh w-full">{children}</div>
    </SidebarContext.Provider>
  );
}

/* ---------- Sidebar shell ---------- */
export function Sidebar({ children }: { children: ReactNode }) {
  const { state, isMobile, openMobile, setOpenMobile } = useSidebar();

  const panel = (
    <div
      data-state={state}
      className={cx(
        'rx-grain group/sidebar flex flex-col bg-[image:var(--rx-grad-raised)] text-[var(--rx-text)]',
        'border-r border-r-[var(--rx-border-strong)] shadow-[4px_0_24px_rgba(0,0,0,0.4)]',
      )}
    >
      {children}
    </div>
  );

  if (isMobile) {
    return (
      <>
        {/* Off-canvas drawer on mobile (sidebar-07 uses a Sheet here) */}
        {openMobile && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-[rx-fade_var(--rx-dur-med)_var(--rx-ease-out)_both]"
              onClick={() => setOpenMobile(false)}
              aria-hidden
            />
            <div className="absolute inset-y-0 left-0 w-[var(--rx-sidebar-w)] animate-[rx-drawer-in_var(--rx-dur-slow)_var(--rx-ease-out)_both]">
              {panel}
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <aside
      data-state={state}
      className={cx(
        'sticky top-0 h-dvh shrink-0 overflow-hidden transition-[width] duration-[var(--rx-dur-med)] ease-[var(--rx-ease-out)]',
        state === 'expanded' ? 'w-[var(--rx-sidebar-w)]' : 'w-[var(--rx-sidebar-w-icon)]',
      )}
    >
      {panel}
    </aside>
  );
}

export function SidebarHeader({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 p-2 border-b border-[var(--rx-border)]">{children}</div>;
}
export function SidebarContent({ children }: { children: ReactNode }) {
  return <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar flex flex-col gap-2 p-2">{children}</div>;
}
export function SidebarFooter({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2 p-2 border-t border-[var(--rx-border)]">{children}</div>;
}

/** The thin rail on the sidebar's edge — click to toggle (desktop only). */
export function SidebarRail() {
  const { toggle, isMobile } = useSidebar();
  if (isMobile) return null;
  return (
    <button
      aria-label="Toggle sidebar"
      title="Toggle sidebar (⌘B)"
      onClick={toggle}
      className="absolute inset-y-0 right-0 hidden md:flex w-3 -translate-x-0 cursor-w-resize items-center justify-center group/rail"
    >
      <span className="h-8 w-1 rounded-full bg-[var(--rx-border-strong)] transition-colors group-hover/rail:bg-[var(--rx-gold)]" />
    </button>
  );
}

/** Main content region beside the sidebar. */
export function SidebarInset({ children }: { children: ReactNode }) {
  return <div className="flex-1 min-w-0 flex flex-col bg-[var(--rx-bg)]">{children}</div>;
}

/** Hamburger / collapse toggle (in the inset header). */
export function SidebarTrigger({ className }: { className?: string }) {
  const { toggle } = useSidebar();
  return (
    <button
      aria-label="Toggle sidebar"
      title="Toggle sidebar (⌘B)"
      onClick={toggle}
      className={cx(
        'inline-flex items-center justify-center size-9 rounded-[var(--rx-radius-sm)] text-[var(--rx-text-dim)]',
        'shadow-[var(--rx-bevel-out)] bg-[image:var(--rx-grad-raised)] rx-pressable',
        'hover:text-[var(--rx-text)] active:translate-y-[1px] active:shadow-[var(--rx-bevel-in)]',
        className,
      )}
    >
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
        <rect x="2.5" y="3.5" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
        <line x1="7.5" y1="3.5" x2="7.5" y2="16.5" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </button>
  );
}

/* ---------- Groups ---------- */
export function SidebarGroup({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('flex flex-col gap-1', className)}>{children}</div>;
}
export function SidebarGroupLabel({ children }: { children: ReactNode }) {
  // Hidden when collapsed to icon rail (sidebar-07 behavior).
  return (
    <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--rx-text-faint)] group-data-[state=collapsed]/sidebar:hidden">
      {children}
    </div>
  );
}

/* ---------- Menu ---------- */
export function SidebarMenu({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col gap-0.5">{children}</ul>;
}
export function SidebarMenuItem({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cx('relative', className)}>{children}</li>;
}

interface MenuButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  tooltip?: string;
  size?: 'md' | 'lg';
}
export function SidebarMenuButton({ active, tooltip, size = 'md', className, children, ...rest }: MenuButtonProps) {
  const { state } = useSidebar();
  return (
    <button
      // Native title acts as the collapsed-rail tooltip (no Radix tooltip needed).
      title={state === 'collapsed' ? tooltip : undefined}
      data-active={active}
      className={cx(
        'group/btn flex w-full items-center gap-2.5 rounded-[var(--rx-radius-sm)] px-2 text-left text-sm font-semibold rx-pressable',
        size === 'lg' ? 'min-h-[48px]' : 'min-h-[40px]',
        'group-data-[state=collapsed]/sidebar:justify-center group-data-[state=collapsed]/sidebar:px-0',
        active
          ? 'bg-[var(--rx-bg)]/70 shadow-[var(--rx-bevel-in)] text-[var(--rx-gold)]'
          : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)] active:translate-y-[1px]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Trailing action button on a menu row (e.g. the "more" affordance). */
export function SidebarMenuAction({ className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cx(
        'absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center size-6 rounded-[var(--rx-radius-sm)]',
        'text-[var(--rx-text-faint)] hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-3)] rx-pressable',
        'group-data-[state=collapsed]/sidebar:hidden',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- Sub-menu (collapsible group children) ---------- */
export function SidebarMenuSub({ children }: { children: ReactNode }) {
  return (
    <ul className="ml-4 mt-0.5 flex flex-col gap-0.5 border-l border-[var(--rx-border)] pl-2 group-data-[state=collapsed]/sidebar:hidden">
      {children}
    </ul>
  );
}
export function SidebarMenuSubItem({ children }: { children: ReactNode }) {
  return <li>{children}</li>;
}
export function SidebarMenuSubButton({ active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      data-active={active}
      className={cx(
        'flex w-full items-center gap-2 rounded-[var(--rx-radius-sm)] px-2 min-h-[32px] text-left text-[13px] rx-pressable',
        active ? 'text-[var(--rx-gold)] font-semibold' : 'text-[var(--rx-text-dim)] hover:text-[var(--rx-text)] hover:bg-[var(--rx-surface-2)]',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------- Collapsible (nav group open/close) ---------- */
export function Collapsible({
  open,
  onOpenChange,
  trigger,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      {trigger(open, () => onOpenChange(!open))}
      <div
        className="grid transition-[grid-template-rows] duration-[var(--rx-dur-med)] ease-[var(--rx-ease-out)]"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </>
  );
}

/* ---------- Chevron (shared) ---------- */
export function Chevron({ className }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden className={className}>
      <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type { HTMLAttributes };
