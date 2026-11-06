"use client";
import { cx } from "@/lib/design-system";
export type TabOption = { value: string; label: string; disabled?: boolean };
export function Tabs({items,value,onChange,label="Secciones"}:{items:TabOption[];value:string;onChange:(next:string)=>void;label?:string}) {
  return <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 border-b border-border">{items.map(item=><button key={item.value} type="button" role="tab" aria-selected={value===item.value} disabled={item.disabled} onClick={()=>onChange(item.value)} className={cx("rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium disabled:opacity-50", value===item.value?"border-primary text-primary":"border-transparent text-muted hover:text-foreground")}>{item.label}</button>)}</div>;
}
