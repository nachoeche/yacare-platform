"use client";

import { useEffect, useRef } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

type Options = { open?: boolean; onClose: () => void; disabled?: boolean; dirty?: boolean; onDirtyClose?: () => void };

/** Compatibility adapter for legacy overlays. Prefer Dialog/Drawer for new UI. */
export function useModalDismiss({open=true,onClose,disabled=false,dirty=false,onDirtyClose}:Options) {
  const callbackRef = useRef({onClose,onDirtyClose});
  callbackRef.current={onClose,onDirtyClose};
  const requestClose = () => {
    if(disabled)return;
    if(dirty){callbackRef.current.onDirtyClose?.();return;}
    callbackRef.current.onClose();
  };
  useEffect(()=>{
    if(!open)return;
    const lastFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    const root=Array.from(document.querySelectorAll<HTMLElement>('.fixed.inset-0')).at(-1);
    const panel=root?.firstElementChild as HTMLElement|null;
    const previousOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const target=panel?.querySelector<HTMLElement>('[autofocus], input:not([disabled]),button:not([disabled])')??panel;
    target?.focus();
    const keyHandler=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&!disabled){event.preventDefault();event.stopPropagation();if(dirty)callbackRef.current.onDirtyClose?.();else callbackRef.current.onClose();}
      if(event.key!=='Tab'||!panel)return;
      const els=Array.from(panel.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(x=>x.getClientRects().length>0);
      if(!els.length)return;
      if(event.shiftKey&&document.activeElement===els[0]){event.preventDefault();els[els.length-1].focus();}
      else if(!event.shiftKey&&document.activeElement===els[els.length-1]){event.preventDefault();els[0].focus();}
    };
    document.addEventListener('keydown',keyHandler,true);
    return()=>{document.removeEventListener('keydown',keyHandler,true);document.body.style.overflow=previousOverflow;lastFocus?.focus();};
  },[open,disabled,dirty]);
  function handleBackdropMouseDown(event:ReactMouseEvent<HTMLDivElement>){if(event.target===event.currentTarget)requestClose();}
  return {handleBackdropMouseDown};
}
