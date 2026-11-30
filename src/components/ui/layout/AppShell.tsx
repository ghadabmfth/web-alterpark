"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cx } from "../lib/cx";
import { SmartLink } from "../lib/link";
import { SvgIcon } from "../icons/SvgIcon";
import { CloseIcon, MenuIcon } from "../icons/icons";

/*
 * AppShell — EXTENSION (proposé). Layout of the back office and the customer area: sidebar
 * navigation (groups of links, current page marked) and a top bar for page-level controls
 * (user menu). Below 1024 px the sidebar is a drawer: burger to open, scrim / Escape / link to
 * close, `inert` while closed so hidden links are unreachable.
 * The current link comes from the URL. Under Cache Components the URL of a page with a dynamic
 * parameter is unknown at prerender time, so the links are rendered inside <Suspense> with an
 * identical fallback that only lacks the `aria-current` mark.
 */
export interface ShellNavGroup {
  title?: string;
  /** `current` defaults to matching the URL (exact, or a sub-page of a non-root section). */
  items: { label: string; href: string; current?: boolean; icon?: ReactNode }[];
}

/** Person shown at the top of the sidebar (initials avatar, role, name). */
export interface ShellUser {
  name: string;
  role: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

/** The deepest item matching the path is current; the area root only matches itself. */
function currentHref(nav: ShellNavGroup[], pathname: string, rootHref: string): string | undefined {
  const hrefs = nav.flatMap((g) => g.items.map((i) => i.href));
  return hrefs
    .filter((h) => pathname === h || (h !== rootHref && pathname.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];
}

export interface AppShellProps {
  /** Small caps label under the logo, e.g. « Back-office ». */
  context?: string;
  navLabel: string;
  nav: ShellNavGroup[];
  homeHref?: string;
  /** Root of the area (e.g. /admin): its link is current only on that exact page. */
  rootHref?: string;
  topbar?: ReactNode;
  /** Person card at the top of the sidebar. */
  user?: ShellUser;
  children: ReactNode;
  className?: string;
}

const COLLAPSE_KEY = "ap-shell-collapsed";
let memCollapsed = false; // used when storage is blocked
const collapseListeners = new Set<() => void>();
const subscribeCollapse = (cb: () => void) => {
  collapseListeners.add(cb);
  return () => collapseListeners.delete(cb);
};
const readCollapsed = () => {
  try {
    return window.localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return memCollapsed;
  }
};
const writeCollapsed = (v: boolean) => {
  memCollapsed = v;
  try {
    window.localStorage.setItem(COLLAPSE_KEY, v ? "1" : "0");
  } catch {
    /* ignore */
  }
  collapseListeners.forEach((cb) => cb());
};

const DESKTOP = "(min-width: 1024px)";
function subscribe(cb: () => void) {
  const mql = window.matchMedia(DESKTOP);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}

function ShellLinks({ nav, active, onNavigate }: { nav: ShellNavGroup[]; active?: string; onNavigate: () => void }) {
  return nav.map((g, i) => (
    <div key={i} className="ap-shell__group">
      {g.title ? <p className="ap-shell__group-title">{g.title}</p> : null}
      <ul>
        {g.items.map((it) => (
          <li key={it.href}>
            <SmartLink href={it.href} aria-current={(it.current ?? it.href === active) ? "page" : undefined} onClick={onNavigate} data-tip={it.label}>
              {it.icon ? <span className="ap-shell__ico" aria-hidden>{it.icon}</span> : null}
              <span className="ap-shell__label">{it.label}</span>
            </SmartLink>
          </li>
        ))}
      </ul>
    </div>
  ));
}

function CurrentShellLinks({ nav, rootHref, onNavigate }: { nav: ShellNavGroup[]; rootHref: string; onNavigate: () => void }) {
  const pathname = usePathname() ?? "/";
  return <ShellLinks nav={nav} active={currentHref(nav, pathname, rootHref)} onNavigate={onNavigate} />;
}

export function AppShell({ context, navLabel, nav, homeHref = "/", rootHref = "/", topbar, user, children, className }: AppShellProps) {
  const [open, setOpen] = useState(false);
  // Desktop only: icon-only sidebar, remembered per browser (never required to use the page).
  const collapsed = useSyncExternalStore(subscribeCollapse, readCollapsed, () => false);
  const toggleCollapsed = () => writeCollapsed(!collapsed);
  // Collapsed tooltips are `position: fixed` (the sidebar scrolls): align them with the link.
  const placeTip = (e: { target: EventTarget }) => {
    const link = e.target instanceof Element ? e.target.closest("a") : null;
    if (link) {
      const r = link.getBoundingClientRect();
      link.style.setProperty("--tip-y", `${r.top + r.height / 2}px`);
      link.style.setProperty("--tip-x", `${r.right}px`);
    }
  };
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => true);
  const burger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const drawerOpen = open && !desktop;

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        burger.current?.focus();
      }
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [drawerOpen]);

  return (
    <div className={cx("ap-root ap-shell", drawerOpen && "is-open", collapsed && desktop && "is-collapsed", className)}>
      <div className="ap-shell__scrim" onClick={() => setOpen(false)} aria-hidden />
      <div className="ap-shell__side" inert={!desktop && !open}>
        <div className="ap-shell__brand">
          <SmartLink href={homeHref}>
            <SvgIcon name="logo" label="AlterPark, accueil" className="ap-logo" />
          </SmartLink>
          <button ref={closeBtn} type="button" className="ap-shell__close" aria-label="Fermer le menu" onClick={() => setOpen(false)}>
            <CloseIcon />
          </button>
        </div>
        {user ? (
          <div className="ap-shell__user">
            <span className="ap-shell__avatar" aria-hidden>{initials(user.name)}</span>
            <span className="ap-shell__who">
              <span className="ap-shell__role">{user.role}</span>
              <span className="ap-shell__name">{user.name}</span>
            </span>
          </div>
        ) : null}
        {desktop ? (
          <button type="button" className="ap-shell__collapse" aria-label={collapsed ? "Agrandir le menu" : "Réduire le menu"} aria-expanded={!collapsed} onClick={toggleCollapsed}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
              <path d={collapsed ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} />
            </svg>
          </button>
        ) : null}
        <nav className="ap-shell__nav" aria-label={navLabel} onPointerOver={placeTip} onFocus={placeTip}>
          {context ? <p className="ap-shell__context">{context}</p> : null}
          <Suspense fallback={<ShellLinks nav={nav} onNavigate={() => setOpen(false)} />}>
            <CurrentShellLinks nav={nav} rootHref={rootHref} onNavigate={() => setOpen(false)} />
          </Suspense>
        </nav>
      </div>
      <div className="ap-shell__main">
        <header className="ap-shell__top">
          <button ref={burger} type="button" className="ap-shell__burger" aria-label="Ouvrir le menu" aria-expanded={drawerOpen} onClick={() => setOpen(true)}>
            <MenuIcon />
          </button>
          <div className="ml-auto flex items-center gap-3">{topbar}</div>
        </header>
        <main id="contenu" className="ap-shell__content">{children}</main>
      </div>
    </div>
  );
}
