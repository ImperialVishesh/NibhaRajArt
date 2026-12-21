"use client";

import { useEffect } from "react";

function isDirectImageElement(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLImageElement ||
    target instanceof HTMLPictureElement ||
    (target instanceof Element && Boolean(target.closest("img, picture")))
  );
}

export function ImageProtection() {
  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      if (isDirectImageElement(event.target)) {
        event.preventDefault();
      }
    };

    const handleDragStart = (event: DragEvent) => {
      if (isDirectImageElement(event.target)) {
        event.preventDefault();
      }
    };

    document.addEventListener("contextmenu", handleContextMenu, true);
    document.addEventListener("dragstart", handleDragStart, true);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu, true);
      document.removeEventListener("dragstart", handleDragStart, true);
    };
  }, []);

  return null;
}
