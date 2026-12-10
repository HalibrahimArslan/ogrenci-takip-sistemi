// Shared presentational primitives. Usable from Server and Client Components (no state).
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

// ---------- Icons (stroke SVG) ----------

const ICON_PATHS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  users: 'M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6m13 9v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 19.5A2.5 2.5 0 0 1 6.5 17H20',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1m13-3a5 5 0 0 1 0 8',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01',
  user: 'M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  chevronLeft: 'm15 18-6-6 6-6',
  chevronRight: 'm9 18 6-6-6-6',
  chevronDown: 'm6 9 6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  phone:
    'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  logOut: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1',
  graduationCap: 'M22 10 12 5 2 10l10 5 10-5ZM6 12v5c3 2 9 2 12 0v-5',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

// ---------- Page header ----------

export function PageHeader({ title, subtitle, backHref, trailing }: { title: string; subtitle?: ReactNode; backHref?: string; trailing?: ReactNode }) {
  return (
    <header className="mb-4 flex items-start gap-2 md:mb-6">
      {backHref ? (
        <Link href={backHref} aria-label="Geri" className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-divider">
          <Icon name="chevronLeft" className="size-6" />
        </Link>
      ) : null}
      {/* Title and action wrap: a wide action drops under the title instead of squeezing it. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-start gap-x-3 gap-y-3">
        <div className="min-w-0 flex-[1_1_13rem] pt-1.5">
          <h1 className="text-2xl/8 font-bold text-balance text-ink md:text-[1.75rem]/9">{title}</h1>
          {subtitle ? <div className="mt-0.5 text-sm text-muted">{subtitle}</div> : null}
        </div>
        {trailing ? <div className="shrink-0">{trailing}</div> : null}
      </div>
    </header>
  );
}

export function Section({ title, trailing }: { title: string; trailing?: ReactNode }) {
  return (
    <div className="mt-6 mb-2 flex min-h-8 items-center justify-between gap-2">
      <h2 className="text-lg/6 font-semibold text-ink">{title}</h2>
      {trailing}
    </div>
  );
}

// ---------- Card, badge, notice, list row ----------

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

const TONES = {
  success: 'bg-present-soft text-green-800',
  warning: 'bg-late-soft text-amber-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-primary-soft text-blue-900',
  neutral: 'bg-divider text-gray-700',
} as const;

export type Tone = keyof typeof TONES;

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: Tone }) {
  return (
    <div className={`rounded-field px-3 py-2.5 text-sm ${TONES[tone]}`} role={tone === 'danger' ? 'alert' : 'status'} aria-live="polite">
      {children}
    </div>
  );
}

/** List row; with `href` the whole row is a link. Trailing actions stay outside the link. */
export function ListRow({ title, subtitle, href, trailing, leading }: { title: ReactNode; subtitle?: ReactNode; href?: string; trailing?: ReactNode; leading?: ReactNode }) {
  const body = (
    <>
      {leading}
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium text-ink">{title}</div>
        {subtitle ? <div className="line-clamp-2 text-[13px] text-muted">{subtitle}</div> : null}
      </div>
    </>
  );
  if (!href) {
    return (
      <div className="list-row">
        {body}
        {trailing}
      </div>
    );
  }
  return (
    <div className="flex items-center border-b border-divider last:border-b-0">
      <Link href={href} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-4 py-2 hover:bg-surface-muted">
        {body}
        {!trailing ? <Icon name="chevronRight" className="size-4 shrink-0 text-muted" /> : null}
      </Link>
      {trailing ? <div className="flex shrink-0 items-center gap-1 pr-3">{trailing}</div> : null}
    </div>
  );
}

export function EmptyState({ message, icon = 'inbox', action }: { message: string; icon?: IconName; action?: { label: string; href: string } }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <Icon name={icon} className="size-10 text-line" />
      <p className="text-muted">{message}</p>
      {action ? (
        <Link href={action.href} className="btn-secondary">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

// ---------- Form fields ----------

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1 text-[13px] text-absent">
      <Icon name="alert" className="size-3.5" />
      {children}
    </p>
  );
}

type TextFieldProps = { label: string; name: string; error?: string; hint?: string } & Omit<ComponentProps<'input'>, 'name'>;

export function TextField({ label, name, error, hint, id, className = '', ...props }: TextFieldProps) {
  const fieldId = id ?? `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <input
        id={fieldId}
        name={name}
        className="field"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      />
      {error ? <FieldError id={`${fieldId}-error`}>{error}</FieldError> : hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

type TextAreaProps = { label: string; name: string; error?: string; hint?: ReactNode } & Omit<ComponentProps<'textarea'>, 'name'>;

export function TextArea({ label, name, error, hint, id, rows = 4, ...props }: TextAreaProps) {
  const fieldId = id ?? `field-${name}`;
  return (
    <div>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <textarea id={fieldId} name={name} rows={rows} className="field resize-y" aria-invalid={error ? true : undefined} {...props} />
      {error ? <FieldError>{error}</FieldError> : hint ? <div className="mt-1.5 text-xs text-muted">{hint}</div> : null}
    </div>
  );
}

/** Chip-style choice (radio or checkbox). Works without JavaScript. */
export function ChipGroup({
  label,
  name,
  options,
  selected,
  multiple,
  error,
}: {
  label: string;
  name: string;
  options: { label: string; value: string | number }[];
  selected?: (string | number)[] | string | number | null;
  multiple?: boolean;
  error?: string;
}) {
  const isSelected = (v: string | number) => (Array.isArray(selected) ? selected.map(String).includes(String(v)) : String(selected) === String(v));
  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={String(o.value)} className={`chip ${error ? 'border-absent' : ''}`}>
            <input type={multiple ? 'checkbox' : 'radio'} name={name} value={o.value} defaultChecked={isSelected(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
      <FieldError>{error}</FieldError>
    </fieldset>
  );
}

/** Sticky save bar under a form (within thumb reach on phones). */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur md:bottom-4 md:mx-0 md:flex md:justify-end md:rounded-card md:border md:px-4 md:shadow-[0_4px_16px_rgba(17,24,39,0.08)] [&>*]:w-full md:[&>*]:w-auto md:[&>*]:min-w-56">
      {children}
    </div>
  );
}
