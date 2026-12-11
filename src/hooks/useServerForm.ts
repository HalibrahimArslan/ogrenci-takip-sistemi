'use client';

import { useEffect } from 'react';
import { useForm } from '@conform-to/react';
import { toast } from 'sonner';

type UseFormOptions<Schema extends Record<string, unknown>, FormValue, FormError> = NonNullable<Parameters<typeof useForm<Schema, FormValue, FormError>>[0]>;

/** Value at a Conform field name such as `title`, `guardian.phone` or `classes[2].name`. */
function valueAt(source: unknown, name: string): unknown {
  return name
    .split(/[.[\]]/)
    .filter(Boolean)
    .reduce<unknown>((value, key) => (value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined), source);
}

/**
 * Puts submitted values back into the form's fields without firing input events, so client validation does not run
 * and the server's errors stay on screen.
 */
function restoreFields(form: HTMLFormElement, submitted: Record<string, unknown>) {
  for (const element of Array.from(form.elements)) {
    if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)) continue;
    if (!element.name || (element instanceof HTMLInputElement && ['file', 'password', 'submit', 'button'].includes(element.type))) continue;
    const value = valueAt(submitted, element.name);
    const values = (Array.isArray(value) ? value : value === undefined ? [] : [value]).map(String);
    if (element instanceof HTMLInputElement && (element.type === 'checkbox' || element.type === 'radio')) {
      element.checked = values.includes(element.value);
    } else if (typeof value === 'string') {
      element.value = value;
    }
  }
}

/**
 * `useForm` for forms that post to a Server Action.
 *
 * React 19 resets a form after its action finishes, so when the server rejects a submission
 * (e.g. "Bu TC ile kayıtlı bir öğrenci var.") every field would go back to its default and the user's input is lost.
 * After such a reply the submitted values are written back into the fields and the server errors stay.
 * Password fields are never refilled, and secrets are kept out of replies with `hideFields`.
 * With `successMessage`, an accepted submission shows a success toast; errors always stay inline.
 */
export function useServerForm<Schema extends Record<string, unknown>, FormValue = Schema, FormError = string[]>(
  options: UseFormOptions<Schema, FormValue, FormError> & {
    /** Toast shown when the server accepts a submission and the form stays on the page (redirects use `setFlash`). */
    successMessage?: string;
  },
) {
  const { successMessage, ...formOptions } = options;
  const [form, fields] = useForm<Schema, FormValue, FormError>(formOptions);
  const { lastResult } = options;

  useEffect(() => {
    if (successMessage && lastResult?.status === 'success') toast.success(successMessage);
    // Only a new reply should toast, not a changed message text.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastResult]);
  const formId = form.id;
  // React's reset makes Conform hand out new field keys, which remounts the inputs with their old defaults.
  // Restoring again whenever the key changes covers that second render.
  const formKey = form.key;

  useEffect(() => {
    if (lastResult?.status !== 'error' || !lastResult.initialValue) return;
    const element = document.getElementById(formId);
    if (element instanceof HTMLFormElement) restoreFields(element, lastResult.initialValue);
  }, [lastResult, formId, formKey]);

  return [form, fields] as const;
}
