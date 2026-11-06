import type { HTMLAttributes } from "react";
import { cx, type Tone } from "@/lib/design-system";
const tones: Record<Tone,string> = {neutral:"bg-surface-subtle text-foreground", success:"bg-success-soft text-success", warning:"bg-warning-soft text-warning", danger:"bg-danger-soft text-danger"};
export function Badge({tone="neutral",className,...props}:HTMLAttributes<HTMLSpanElement>&{tone?:Tone}) {
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",tones[tone],className)} {...props}/>;
}
