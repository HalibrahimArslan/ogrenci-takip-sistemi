'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Form from 'next/form';
import { Icon } from './ui';

/**
 * "Ara" item in the left rail. Opens a small panel beside the rail with a student search that submits to the
 * students list (`/students?q=`). "/" anywhere opens it; Escape or a click outside closes it and returns focus.
 */
export function StudentSearchMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      // The rail is hidden on phones; there the students tab has its own search.
      if (!rootRef.current?.offsetParent) return;
      e.preventDefault();
      setOpen(true);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (open && rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-keyshortcuts="/"
        onClick={() => setOpen((o) => !o)}
        className="group flex w-full flex-col items-center gap-1.5 rounded-3xl py-1 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span
          className={`inline-flex size-[52px] items-center justify-center rounded-full transition-colors duration-150 ${
            open ? 'bg-primary-soft text-primary' : 'bg-surface-muted text-ink group-hover:bg-primary-soft group-hover:text-primary'
          }`}
        >
          <Icon name="search" className="size-6" />
        </span>
        <span className={`text-xs/4 font-semibold ${open ? 'text-primary' : 'text-ink group-hover:text-primary'}`}>Ara</span>
      </button>

      {open ? (
        <div id={panelId} className="rail-search-panel">
          {/* next/form navigates client-side; the panel closes after the submit has been handed off. */}
          <Form action="/students" role="search" onSubmit={() => setTimeout(() => setOpen(false), 0)} className="relative">
            <label htmlFor={`${panelId}-q`} className="sr-only">
              Öğrenci ara
            </label>
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted" />
            <input ref={inputRef} id={`${panelId}-q`} name="q" type="search" placeholder="Ad, soyad veya öğrenci no" autoComplete="off" enterKeyHint="search" className="header-search" />
          </Form>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="key-cap" aria-label="Enter">
                <Icon name="cornerDownLeft" className="size-3" />
              </kbd>
              ara
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="key-cap">/</kbd>
              aç
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="key-cap">Esc</kbd>
              kapat
            </span>
          </p>
        </div>
      ) : null}
    </div>
  );
}
