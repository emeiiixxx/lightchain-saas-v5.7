import { useEffect, useRef, type RefObject } from 'react';

// Listen directly to the trigger's ancestors. Scrolls inside a portaled menu
// must remain independent, including keyboard navigation through its options.
export function useCloseOnAncestorScroll(enabled: boolean, anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!enabled || !anchor.current) return;
    const ancestors: HTMLElement[] = [];
    const dismiss = () => {
      close.current();
      const active = document.activeElement;
      if (active instanceof HTMLElement && (active === anchor.current || popup.current?.contains(active))) active.blur();
    };
    for (let parent = anchor.current.parentElement; parent; parent = parent.parentElement) {
      ancestors.push(parent);
      parent.addEventListener('scroll', dismiss, { passive: true });
    }
    return () => ancestors.forEach(parent => parent.removeEventListener('scroll', dismiss));
  }, [enabled, anchor, popup]);
}
