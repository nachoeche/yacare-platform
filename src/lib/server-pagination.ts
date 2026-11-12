/** Bounded server-side page selection. Tenant scoping stays in every database query. */
export const PAGE_SIZE = 50;
const MAX_PAGE = 1000; // Prevent unbounded OFFSET costs; cursor pagination is a later evolution.
export type PageInput = { page?: string | string[] | undefined };

export function parsePage(input: PageInput): number {
  const raw = Array.isArray(input.page) ? input.page[0] : input.page;
  if (!raw || !/^\d{1,7}$/.test(raw)) return 1;
  const n = Number(raw);
  return Math.max(1, Math.min(MAX_PAGE, n));
}

export function pageQuery(page: number) {
  return { skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE };
}
