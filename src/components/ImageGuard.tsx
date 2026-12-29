'use client';

import { useEffect } from 'react';

/**
 * Global image protection against casual saving:
 * blocks right-click context menu and drag-to-save on embedded images
 * across the site, except payment QR codes marked with data-allow-save="true".
 */
export function ImageGuard() {
  useEffect(() => {
    const isProtectedTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      if (target.closest('[data-allow-save="true"]')) return false;

      const tag = target.tagName.toUpperCase();
      if (tag === 'IMG' || tag === 'PICTURE') return true;
      if (target.closest('[data-protect-img]')) return true;

      // Also catch right-click / long-press on compact wrappers holding a non-exempt image
      const img = target.querySelector('img:not([data-allow-save="true"])');
      if (img && target.getBoundingClientRect().width <= 640 && target.getBoundingClientRect().height <= 640) {
        return true;
      }

      return false;
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    document.addEventListener('dragstart', handleDragStart, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      document.removeEventListener('dragstart', handleDragStart, { capture: true });
    };
  }, []);

  return null;
}
