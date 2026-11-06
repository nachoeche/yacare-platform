import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cx, type Intent } from "@/lib/design-system";
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { intent?: Intent; size?: "sm" | "md" | "lg"; loading?: boolean };
const intents: Record<Intent, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "border border-border bg-surface text-foreground hover:bg-surface-subtle",
  ghost: "text-foreground hover:bg-surface-subtle",
  danger: "bg-danger text-white hover:opacity-90 dark:text-black",
};
const sizes = { sm: "min-h-8 px-3 text-xs", md: "min-h-10 px-4 text-sm", lg: "min-h-11 px-5 text-sm" };
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ intent = "primary", size = "md", loading = false, className, disabled, children, type = "button", ...props }, ref) {
  return <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={cx("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50", intents[intent], sizes[size], className)} {...props}>{children}</button>;
});
