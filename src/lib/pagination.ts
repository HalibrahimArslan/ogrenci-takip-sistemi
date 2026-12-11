// Page-number pagination for list screens. The page lives in the URL (`?page=2`); any filter form or
// sort link that omits it sends the user back to page 1.

export const PAGE_SIZE = 25;

export type PageInfo = {
  /** Current page, clamped to 1…pageCount. */
  page: number;
  pageCount: number;
  total: number;
  /** SQL OFFSET / LIMIT for this page. */
  offset: number;
  limit: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function parsePage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Page details for `total` rows; an out-of-range page (e.g. after deletions) falls back to the last page. */
export function getPageInfo(total: number, requestedPage: number, pageSize: number = PAGE_SIZE): PageInfo {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  return { page, pageCount, total, offset: (page - 1) * pageSize, limit: pageSize };
}

/** Slices an already-loaded list (used where filtering or totals need every row). */
export function paginate<T>(rows: T[], requestedPage: number, pageSize: number = PAGE_SIZE): { items: T[]; pageInfo: PageInfo } {
  const pageInfo = getPageInfo(rows.length, requestedPage, pageSize);
  return { items: rows.slice(pageInfo.offset, pageInfo.offset + pageInfo.limit), pageInfo };
}

/** Same path and query with only the page changed; page 1 drops the parameter. */
export function pageHref(path: string, searchParams: SearchParams, page: number): string {
  const p = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (key === 'page' || value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) if (v !== '') p.append(key, v);
  }
  if (page > 1) p.set('page', String(page));
  const qs = p.toString();
  return qs ? `${path}?${qs}` : path;
}
