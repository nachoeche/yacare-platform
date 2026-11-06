import type { ReactNode } from "react";
import { cx } from "@/lib/design-system";
export function EmptyState({title,description,action}:{title:string;description?:string;action?:ReactNode}) { return <div className="ds-panel flex flex-col items-center gap-3 px-6 py-12 text-center"><h3 className="text-base font-semibold text-foreground">{title}</h3>{description&&<p className="max-w-md text-sm text-muted">{description}</p>}{action}</div>; }
export function Skeleton({className}:{className?:string}) { return <div role="status" aria-label="Cargando" className={cx("animate-pulse rounded-lg bg-surface-subtle",className??"h-5 w-full")}/>; }
