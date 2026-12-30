import { useRef } from 'react';

/**
 * Gives the focus back to what opened a dialog. Radix only does it for its own `Trigger`,
 * and these dialogs are opened by state.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: (event: Event) => {
      const active = document.activeElement;
      if (!(event.currentTarget as Element | null)?.contains(active)) opener.current = active;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) return; // Already moved on purpose
      const target = opener.current;
      if (target instanceof HTMLElement && target.isConnected && target !== document.body) target.focus();
      else document.querySelector('main')?.focus({ preventScroll: true });
    },
  };
}
