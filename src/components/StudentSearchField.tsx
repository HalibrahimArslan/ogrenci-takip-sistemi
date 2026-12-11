'use client';

import { useEffect, useRef } from 'react';
import { Icon } from './ui';

/** Header search that submits to the students list (`/students?q=`). Press "/" anywhere to focus it. */
export function StudentSearchField() {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <form action="/students" role="search" className="relative w-full max-w-sm">
      <label htmlFor="header-search" className="sr-only">
        Öğrenci ara
      </label>
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted" />
      <input ref={inputRef} id="header-search" name="q" type="search" placeholder="Öğrenci ara…" autoComplete="off" enterKeyHint="search" className="header-search peer" />
      <kbd aria-hidden="true" className="header-search-kbd peer-focus:hidden">
        /
      </kbd>
    </form>
  );
}
