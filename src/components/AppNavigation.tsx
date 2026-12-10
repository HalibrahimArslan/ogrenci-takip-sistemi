'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from './ui';

export type NavItem = { href: string; label: string; icon: IconName };

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

/** Sidebar on desktop, bottom tab bar on phones. */
export function AppNavigation({ items, institutionName, userName }: { items: NavItem[]; institutionName: string; userName: string }) {
  const path = usePathname();
  return (
    <>
      {/* Tablet: narrow icon rail. Desktop (lg): full sidebar with institution and user. */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-20 flex-col border-r border-gray-200 bg-white md:flex lg:w-64">
        <div className="flex items-center justify-center gap-3 px-3 py-5 lg:justify-start lg:px-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white" title={institutionName}>
            <Icon name="graduationCap" className="size-6" />
          </span>
          <div className="hidden min-w-0 lg:block">
            <div className="truncate font-semibold">{institutionName}</div>
            <div className="truncate text-xs text-muted">{userName}</div>
          </div>
        </div>
        <nav aria-label="Ana menü" className="flex flex-col gap-1 px-2 lg:px-3">
          {items.map((item) => {
            const active = isActive(path, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-field px-1 text-[11px] font-semibold lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[15px] lg:font-medium ${
                  active ? 'bg-primary-soft text-primary' : 'text-gray-700 hover:bg-surface-muted'
                }`}
              >
                <Icon name={item.icon} className="size-6 lg:size-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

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
