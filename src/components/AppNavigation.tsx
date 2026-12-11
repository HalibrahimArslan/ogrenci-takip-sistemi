'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './ui';
import { UserMenu } from './UserMenu';

export type NavItem = { href: string; label: string; icon: IconName };

/** Up to two initials from the first and last word of a name, Turkish casing (i → İ). */
function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0][0], words[words.length - 1][0]] : [words[0]?.[0] ?? ''];
  return letters.join('').toLocaleUpperCase('tr-TR');
}

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

/**
 * App shell. Tablet and desktop: identity strip (institution, period chip, account menu) on the page background and a
 * floating pill rail on the left, with the page filling the remaining width. Phones: thin identity bar on top and a bottom tab bar.
 */
export function AppNavigation({
  items,
  institutionName,
  periodName,
  userName,
  isAdmin,
  children,
}: {
  items: NavItem[];
  institutionName: string;
  /** Name of the active period, shown under the institution name. */
  periodName: string;
  userName: string;
  /** Admins get a period chip that links to period management; teachers see it as plain text. */
  isAdmin: boolean;
  children: ReactNode;
}) {
  const path = usePathname();
  const initials = getInitials(userName);
  const roleLabel = isAdmin ? 'Kurum yöneticisi' : 'Öğretmen';
  return (
    <>
      {/* Phone: covers the status-bar area so content scrolling under the sticky page header stays hidden. */}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-20 h-[env(safe-area-inset-top)] bg-surface-muted md:hidden" />

      {/* Phone: thin identity bar under the safe area; scrolls away with the page. */}
      <header className="pt-[env(safe-area-inset-top)] md:hidden">
        <div className="flex h-13 items-center gap-2 pr-1.5 pl-4">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-field">
            <span className="brand-mark size-8 rounded-[10px]">
              <Icon name="graduationCap" className="size-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px]/5 font-semibold text-ink">{institutionName}</span>
              <span className="block truncate text-xs text-muted">Dönem: {periodName}</span>
            </span>
          </Link>
          <UserMenu variant="avatar" userName={userName} initials={initials} roleLabel={roleLabel} />
        </div>
      </header>

      {/* Tablet and desktop: identity, period chip and account menu on the page background. */}
      <header className="mx-auto hidden w-full max-w-[1680px] items-center justify-between gap-4 px-6 pt-5 pb-3 md:flex">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-3 rounded-field">
            <span className="brand-mark size-10 rounded-xl">
              <Icon name="graduationCap" className="size-[22px]" />
            </span>
            <span className="truncate text-[17px]/6 font-bold tracking-[-0.01em] text-ink">{institutionName}</span>
          </Link>
          <span aria-hidden="true" className="h-5 w-px shrink-0 bg-line" />
          {isAdmin ? (
            <Link href="/admin/periods" className="period-chip period-chip-link" aria-label={`Aktif dönem: ${periodName}. Dönemleri yönet`}>
              <Icon name="calendar" className="size-4 text-muted" />
              <span className="text-muted">Dönem</span> {periodName}
              <Icon name="chevronRight" className="size-4 text-muted" />
            </Link>
          ) : (
            <span className="period-chip">
              <Icon name="calendar" className="size-4 text-muted" />
              <span className="text-muted">Dönem</span> {periodName}
            </span>
          )}
        </div>
        <UserMenu variant="pill" userName={userName} initials={initials} roleLabel={roleLabel} />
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
