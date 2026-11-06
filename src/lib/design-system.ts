/** Shared semantic variant utilities. Never add company-specific colors here. */
export type Intent = "primary" | "secondary" | "ghost" | "danger";
export type Tone = "neutral" | "success" | "warning" | "danger";
export function cx(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(" ");
}
