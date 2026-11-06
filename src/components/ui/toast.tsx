"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cx, type Tone } from "@/lib/design-system";
type Notice={id:number;message:string;tone:Tone};
const ToastContext=createContext<((message:string,tone?:Tone)=>void)|null>(null);
const tones:Record<Tone,string>={neutral:"border-border",success:"border-success",warning:"border-warning",danger:"border-danger"};
export function ToastProvider({children}:{children:ReactNode}) {
  const [notices,setNotices]=useState<Notice[]>([]);
  const notify=useCallback((message:string,tone:Tone="neutral")=>setNotices(prev=>[...prev,{id:Date.now()+Math.random(),message,tone}].slice(-4)),[]);
  return <ToastContext.Provider value={notify}>{children}<div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex max-w-sm flex-col gap-2" aria-live="polite">{notices.map(n=><div key={n.id} role={n.tone==="danger"?"alert":"status"} className={cx("pointer-events-auto rounded-xl border-l-4 bg-surface p-4 text-sm text-foreground shadow-lg",tones[n.tone])}><span>{n.message}</span><button type="button" className="ml-3 text-muted underline" onClick={()=>setNotices(p=>p.filter(x=>x.id!==n.id))}>Cerrar</button></div>)}</div></ToastContext.Provider>;
}
export function useToast(){const value=useContext(ToastContext);if(!value)throw new Error("useToast requiere ToastProvider");return value;}
