'use client';

import { useFormStatus } from 'react-dom';
import type { ReactNode } from 'react';

type Variant = 'btn-primary' | 'btn-secondary' | 'btn-danger' | 'btn-text';

/** Submit button that disables itself and shows a pending label while the form action runs. */
export function SubmitButton({ children, variant = 'btn-primary', className = '', pendingLabel = 'Kaydediliyor…', name, value }: {
  children: ReactNode;
  variant?: Variant;
  className?: string;
  pendingLabel?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} aria-busy={pending} className={`${variant} ${className}`}>
      {pending ? pendingLabel : children}
    </button>
  );
}
