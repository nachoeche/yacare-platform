"use client";
import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";
function useEscape(open:boolean,close:()=>void) { useEffect(()=>{if(!open)return;const handler=(event:KeyboardEvent)=>{if(event.key==="Escape")close();};window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler);},[open,close]); }
export function Dialog({open,onClose,title,children,footer}:{open:boolean;onClose:()=>void;title:string;children:ReactNode;footer?:ReactNode}) {
  useEscape(open,onClose);if(!open)return null;
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><section role="dialog" aria-modal="true" aria-label={title} className="ds-panel w-full max-w-lg p-6"><header className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2><Button intent="ghost" size="sm" aria-label="Cerrar" onClick={onClose}><X size={18}/></Button></header><div>{children}</div>{footer&&<footer className="mt-6 flex justify-end gap-2">{footer}</footer>}</section></div>;
}
export function Drawer({open,onClose,title,children}:{open:boolean;onClose:()=>void;title:string;children:ReactNode}) {
  useEscape(open,onClose);if(!open)return null;
  return <div className="fixed inset-0 z-50 bg-black/50" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}><aside role="dialog" aria-modal="true" aria-label={title} className="ml-auto flex h-full w-full max-w-md flex-col bg-surface p-5 shadow-2xl"><header className="mb-5 flex justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2><Button size="sm" intent="ghost" aria-label="Cerrar" onClick={onClose}><X size={18}/></Button></header><div className="min-h-0 flex-1 overflow-y-auto">{children}</div></aside></div>;
}
