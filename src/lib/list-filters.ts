/** Safe, bounded URL search filters. Every caller must additionally scope by companyId. */
export type ListFilterInput = { page?: string | string[]; q?: string | string[]; status?: string | string[]; category?: string | string[]; operational?: string | string[] };
function single(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }
export function listSearch(input: ListFilterInput) { return (single(input.q) ?? "").trim().slice(0, 100); }
export function listOption(input: ListFilterInput, key: "status" | "category" | "operational") { return (single(input[key]) ?? "").trim().slice(0, 80); }
export function queryString(input: ListFilterInput) {
 const params = new URLSearchParams();
 const q = listSearch(input); if (q) params.set("q", q);
 for (const key of ["status", "category", "operational"] as const) { const v = listOption(input,key); if (v && v !== "ALL") params.set(key,v); }
 return params.toString();
}
