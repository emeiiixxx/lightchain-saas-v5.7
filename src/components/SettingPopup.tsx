import { useLayoutEffect, useRef, type HTMLAttributes, type RefObject } from 'react';
import { createPortal } from 'react-dom';

type Props = HTMLAttributes<HTMLDivElement> & {
  anchor: RefObject<HTMLButtonElement | null>;
  popupRef: RefObject<HTMLDivElement | null>;
  open: boolean;
  phase: 'enter' | 'exit';
  disabled?: boolean;
  container?: Element | null;
  boundary?: Element | null;
  width?: number | 'trigger';
  maxHeight?: number;
  placement?: 'top';
  onDismiss: () => void;
};

// Shared top-layer surface for option menus and custom setting controls.
// Placement is measured from the rendered content; data-side also drives the
// shared entry/exit animation, so flipping never keeps the old motion direction.
export function SettingPopup({ anchor, popupRef, open, phase, disabled, container, boundary, width, maxHeight, placement,
  onDismiss, className = '', children, ...props }: Props) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;

  useLayoutEffect(() => {
    // Preserve both placement and direction while the closing animation runs.
    if (!open || phase === 'exit' || !popupRef.current) return;
    const popup = popupRef.current;
    if (!popup.matches(':popover-open')) popup.showPopover();
    const style = getComputedStyle(popup);
    const borderHeight = (Number.parseFloat(style.borderTopWidth) || 0) + (Number.parseFloat(style.borderBottomWidth) || 0);
    const lastPixels = { width: NaN, maxHeight: NaN, left: NaN, top: NaN };
    const setPixels = (property: keyof typeof lastPixels, value: number) => {
      if (lastPixels[property] === value) return;
      lastPixels[property] = value;
      popup.style[property] = `${value}px`;
    };
    let frame = 0;
    const position = () => {
      const trigger = anchor.current;
      if (!trigger?.isConnected || boundary?.isConnected === false) { dismiss.current(); return; }
      const rect = trigger.getBoundingClientRect();
      const bounds = boundary?.getBoundingClientRect();
      const topEdge = Math.max(8, (bounds?.top ?? 0) + 8);
      const bottomEdge = Math.min(innerHeight - 8, (bounds?.bottom ?? innerHeight) - 8);
      const leftEdge = Math.max(8, (bounds?.left ?? 0) + 8);
      const rightEdge = Math.min(innerWidth - 8, (bounds?.right ?? innerWidth) - 8);
      if (bottomEdge <= topEdge || rightEdge <= leftEdge || rect.bottom <= topEdge || rect.top >= bottomEdge || rect.right <= leftEdge || rect.left >= rightEdge) {
        dismiss.current(); return;
      }
      setPixels('width', Math.min(width === 'trigger' ? rect.width : width ?? Math.max(228, rect.width), rightEdge - leftEdge));
      // A capped option list scrolls independently of its footer. Include that
      // hidden content when choosing a side instead of measuring its clipped box.
      const list = popup.querySelector<HTMLElement>('.lc-select-option-list');
      const listOverflow = list ? Math.max(0, list.scrollHeight - list.clientHeight) : 0;
      const naturalHeight = popup.scrollHeight + borderHeight + listOverflow;
      const desiredHeight = Math.min(naturalHeight, maxHeight ?? Infinity);
      const available = {
        bottom: Math.max(0, bottomEdge - rect.bottom - 4),
        top: Math.max(0, rect.top - topEdge - 4),
      };
      const preferred = placement ?? 'bottom';
      const opposite = preferred === 'bottom' ? 'top' : 'bottom';
      const side = available[preferred] >= desiredHeight ? preferred
        : available[opposite] >= desiredHeight ? opposite
        : available[preferred] >= available[opposite] ? preferred : opposite;
      if (available[side] <= 0) { dismiss.current(); return; }
      if (popup.dataset.side !== side) popup.dataset.side = side;
      setPixels('maxHeight', Math.min(maxHeight ?? Infinity, available[side]));
      const popupWidth = popup.offsetWidth;
      const left = rect.left + popupWidth > rightEdge ? rect.right - popupWidth : rect.left;
      setPixels('left', Math.max(leftEdge, Math.min(left, rightEdge - popupWidth)));
      const top = side === 'bottom' ? rect.bottom + 4 : rect.top - popup.offsetHeight - 4;
      setPixels('top', Math.max(topEdge, Math.min(top, bottomEdge - popup.offsetHeight)));
      frame = requestAnimationFrame(position);
    };
    position();
    return () => cancelAnimationFrame(frame);
  }, [anchor, popupRef, open, phase, boundary, width, maxHeight, placement]);

  return createPortal(<div {...props} ref={popupRef} popover="manual" className={`lc-select-popup ${className}`}
    data-select-popup data-overlay data-phase={phase} inert={phase === 'exit' || disabled}>
    {children}
  </div>, container ?? document.body);
}
