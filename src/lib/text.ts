// Text helpers shared by the browser and the server (no server-only imports).

/**
 * Comparison key for Turkish names: case-, accent- and spacing-insensitive.
 * "ATATÜRK  ortaokulu" and "Ataturk Ortaokulu" give the same key.
 * Keep in sync with `sqlSearchKey` in db.ts, which builds the same key inside SQLite for migrations.
 */
export function searchKey(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Trims and collapses inner whitespace, keeping the user's capitalisation. */
export function tidyName(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Upper-cases the first letter of every word (Turkish rules: i → İ), leaving the rest as typed,
 * so "bilge koleji" becomes "Bilge Koleji" while "TED koleji" stays "TED Koleji".
 */
export function capitalizeWords(text: string): string {
  return tidyName(text).replace(/(^|[\s(/-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase('tr'));
}
