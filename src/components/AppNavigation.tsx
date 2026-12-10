'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './ui';

export type NavItem = { href: string; label: string; icon: IconName };

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

/** Top bar on tablet and desktop, bottom tab bar on phones. */
export function AppNavigation({
  items,
  institutionName,
  periodName,
  userName,
}: {
  items: NavItem[];
  institutionName: string;
  /** Name of the active period, shown under the institution name. */
  periodName: string;
  userName: string;
}) {
  const path = usePathname();
  return (
    <>
      {/* Tablet: logo and menu. Desktop (lg): institution, period and user name too. */}
      <header className="sticky top-0 z-20 hidden border-b border-line bg-white md:block">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-8 xl:px-10">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-3 rounded-field" aria-label={`${institutionName} ana sayfa`}>
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Icon name="graduationCap" className="size-5" />
            </span>
            <span className="hidden min-w-0 max-w-52 lg:block">
              <span className="block truncate text-[15px]/5 font-semibold text-ink">{institutionName}</span>
              <span className="block truncate text-xs text-muted">Dönem: {periodName}</span>
            </span>
          </Link>

          <nav aria-label="Ana menü" className="flex h-full min-w-0 flex-1 items-stretch justify-center gap-1">
            {items.map((item) => {
              const active = isActive(path, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`-mb-px flex items-center gap-2 border-b-2 px-3 text-[15px] font-medium whitespace-nowrap transition-colors ${
                    active ? 'border-primary text-primary' : 'border-transparent text-gray-700 hover:border-line hover:text-ink'
                  }`}
                >
                  <Icon name={item.icon} className="size-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden max-w-48 shrink-0 items-center gap-2 text-sm text-muted lg:flex">
            <Icon name="user" className="size-4 shrink-0" />
            <span className="truncate">{userName}</span>
          </div>
        </div>
      </header>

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
