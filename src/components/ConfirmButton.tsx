'use client';

import type { ReactNode } from 'react';

/** Runs a server action after a confirmation prompt (delete, deactivate, …). */
export function ConfirmButton({ action, question, children, className = 'btn-danger', ariaLabel }: {
  action: () => Promise<void>;
  question: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
    >
      <button type="submit" className={className} aria-label={ariaLabel}>
        {children}
      </button>
    </form>
  );
}
