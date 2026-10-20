"use client";

import { useEffect } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

type Options = {
  open?: boolean;
  onClose: () => void;
  disabled?: boolean;
};

export function useModalDismiss({
  open = true,
  onClose,
  disabled = false,
}: Options) {
  useEffect(() => {
    if (!open || disabled) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, disabled]);

  function handleBackdropMouseDown(
    event: ReactMouseEvent<HTMLDivElement>
  ) {
    if (disabled) {
      return;
    }

    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return {
    handleBackdropMouseDown,
  };
}
