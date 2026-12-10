'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './ui';

export type NavItem = { href: string; label: string; icon: IconName };

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

/**
 * App shell. Tablet and desktop: identity strip on the page background and a floating pill rail on the left,
 * with the page filling the remaining width. Phones: bottom tab bar.
 */
export function AppNavigation({
  items,
  institutionName,
  periodName,
  userName,
  children,
}: {
  items: NavItem[];
  institutionName: string;
  /** Name of the active period, shown under the institution name. */
  periodName: string;
  userName: string;
  children: ReactNode;
}) {
  const path = usePathname();
  return (
    <>
      <header className="mx-auto hidden w-full max-w-[1680px] items-center justify-between gap-4 px-6 pt-5 pb-3 md:flex">
        <Link href="/" className="flex min-w-0 items-center gap-3 rounded-field">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white">
            <Icon name="graduationCap" className="size-6" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-lg/6 font-bold text-ink">{institutionName}</span>
            <span className="block truncate text-sm text-muted">Dönem: {periodName}</span>
          </span>
        </Link>
        <div className="flex min-w-0 items-center gap-2.5 rounded-full bg-white py-1.5 pr-4 pl-1.5 shadow-[0_1px_3px_rgba(17,24,39,0.08)]">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Icon name="user" className="size-5" />
          </span>
          <span className="truncate text-sm font-semibold text-ink">{userName}</span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1680px] items-start md:gap-6 md:px-6">
        <nav
          aria-label="Ana menü"
          className="sticky top-5 hidden w-[96px] shrink-0 flex-col items-center gap-2 rounded-[48px] bg-white px-2 py-4 shadow-[0_4px_20px_rgba(17,24,39,0.08)] md:flex"
        >
          {items.map((item) => {
            const active = isActive(path, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className="group flex w-full flex-col items-center gap-1.5 rounded-3xl py-1 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span
                  className={`inline-flex size-[52px] items-center justify-center rounded-full transition-colors duration-150 ${
                    active
                      ? 'bg-primary text-white shadow-[0_4px_12px_rgba(29,78,216,0.35)]'
                      : 'bg-surface-muted text-ink group-hover:bg-primary-soft group-hover:text-primary'
                  }`}
                >
                  <Icon name={item.icon} className="size-6" />
                </span>
                <span className={`text-xs/4 font-semibold ${active ? 'text-primary' : 'text-ink group-hover:text-primary'}`}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        {children}
      </div>

      <nav
        aria-label="Ana menü"
        className="fixed inset-x-0 bottom-0 z-20 grid border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const active = isActive(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${active ? 'text-primary' : 'text-muted'}`}
            >
              <Icon name={item.icon} className="size-6" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
