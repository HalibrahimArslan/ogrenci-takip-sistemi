// Shared presentational primitives. Usable from Server and Client Components (no state).
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import type { FieldMetadata } from '@conform-to/react';
import { StickyHeader } from './StickyHeader';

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
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
  plus: 'M12 5v14M5 12h14',
  cornerDownLeft: 'M20 4v7a4 4 0 0 1-4 4H4M9 10l-5 5 5 5',
  search: 'm21 21-4.3-4.3M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16',
  phone:
    'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  logOut: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  alert: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1',
  graduationCap: 'M22 10 12 5 2 10l10 5 10-5ZM6 12v5c3 2 9 2 12 0v-5',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  layers: 'm12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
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

/** Sticky page title bar (design: Figma "Öğrenci Takip – PageHeader"). Styles live in globals.css `page-header`. */
export function PageHeader({ title, subtitle, backHref, trailing }: { title: string; subtitle?: ReactNode; backHref?: string; trailing?: ReactNode }) {
  return (
    <StickyHeader className="page-header">
      {backHref ? (
        <Link href={backHref} aria-label="Geri" className="page-header-back">
          <Icon name="chevronLeft" className="size-[22px]" />
        </Link>
      ) : null}
      {/* Title and action wrap: a wide action drops under the title instead of squeezing it. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-[1_1_13rem]">
          <h1 className="line-clamp-2 text-2xl/[1.875rem] font-bold tracking-[-0.015em] text-balance text-ink md:line-clamp-none md:text-3xl/9">{title}</h1>
          {subtitle ? <div className="mt-0.5 text-sm/5 text-muted">{subtitle}</div> : null}
        </div>
        {trailing ? <div className="shrink-0">{trailing}</div> : null}
      </div>
    </StickyHeader>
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
// Every field accepts either plain props (name, error, defaultValue) or a Conform `field` (see the form-handling skill).
// With `field`, name, id, default value and the first error come from Conform; explicit props still win.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ConformField = FieldMetadata<any, any, string[]>;

function fromField(field: ConformField | undefined) {
  if (!field) return {};
  const initial = field.initialValue;
  return {
    name: field.name,
    id: field.id,
    form: field.formId,
    error: field.errors?.[0],
    defaultValue: typeof initial === 'string' ? initial : undefined,
  };
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1 text-[13px] text-absent">
      <Icon name="alert" className="size-3.5" />
      {children}
    </p>
  );
}

type TextFieldProps = { label: string; name?: string; error?: string; hint?: string; field?: ConformField } & Omit<ComponentProps<'input'>, 'name'>;

export function TextField({ label, field, className = '', ...rest }: TextFieldProps) {
  const { name = '', error, hint, id, ...props } = { ...fromField(field), ...stripUndefined(rest) };
  const fieldId = id ?? `field-${name}`;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <input
        key={field?.key}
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

type TextAreaProps = { label: string; name?: string; error?: string; hint?: ReactNode; field?: ConformField } & Omit<ComponentProps<'textarea'>, 'name'>;

export function TextArea({ label, field, rows = 4, ...rest }: TextAreaProps) {
  const { name = '', error, hint, id, ...props } = { ...fromField(field), ...stripUndefined(rest) };
  const fieldId = id ?? `field-${name}`;
  return (
    <div>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <textarea
        key={field?.key}
        id={fieldId}
        name={name}
        rows={rows}
        className="field resize-y"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fieldId}-error` : undefined}
        {...props}
      />
      {error ? <FieldError id={`${fieldId}-error`}>{error}</FieldError> : hint ? <div className="mt-1.5 text-xs text-muted">{hint}</div> : null}
    </div>
  );
}

/** Chip-style choice (radio or checkbox). Works without JavaScript. */
export function ChipGroup({
  label,
  field,
  name = field?.name ?? '',
  options,
  selected = field?.initialValue as (string | number)[] | string | number | null | undefined,
  multiple,
  error = field?.errors?.[0],
}: {
  label: string;
  name?: string;
  options: { label: string; value: string | number }[];
  selected?: (string | number)[] | string | number | null;
  multiple?: boolean;
  error?: string;
  field?: ConformField;
}) {
  const errorId = field ? field.errorId : `field-${name}-error`;
  const isSelected = (v: string | number) => (Array.isArray(selected) ? selected.map(String).includes(String(v)) : String(selected) === String(v));
  return (
    <fieldset aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="field-label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={`${field?.key ?? ''}-${o.value}`} className={`chip ${error ? 'border-absent' : ''}`}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={o.value}
              defaultChecked={isSelected(o.value)}
              form={field?.formId}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      <FieldError id={errorId}>{error}</FieldError>
    </fieldset>
  );
}

/** Drops undefined props so they do not override values taken from a Conform field. */
function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;
}

/** Sticky save bar under a form (within thumb reach on phones). */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    // Phones: sticky above the tab bar, within thumb reach. Tablet/desktop: a plain right-aligned row after the form,
    // so it never floats over fields.
    <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-6 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:flex md:justify-end md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none [&>*]:w-full md:[&>*]:w-auto md:[&>*]:min-w-56">
      {children}
    </div>
  );
}
