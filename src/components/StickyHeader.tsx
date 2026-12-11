'use client';

import { useEffect, useState, type ReactNode } from 'react';

/**
 * Sticky page header shell. Marks itself `data-scrolled` once the page scrolls so the
 * translucent background, blur and bottom hairline appear only when content passes under it.
 */
export function StickyHeader({ className, children }: { className: string; children: ReactNode }) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 4);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header className={className} data-scrolled={isScrolled ? '' : undefined}>
      {children}
    </header>
  );
}
