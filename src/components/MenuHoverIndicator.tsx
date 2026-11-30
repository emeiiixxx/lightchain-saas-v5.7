import { useLayoutEffect, useRef } from 'react';

/** One hover surface for a list of sibling options, including the gaps between them. */
export function MenuHoverIndicator() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const indicator = ref.current;
    const menu = indicator?.parentElement;
    if (!indicator || !menu) return;

    let active: HTMLElement | null = null;
    const position = () => {
      if (!active) return;
      if (active.parentElement !== menu || active.matches(':disabled, [aria-disabled="true"]')) {
        hide();
        return;
      }
      indicator.style.left = `${active.offsetLeft}px`;
      indicator.style.top = `${active.offsetTop}px`;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.height = `${active.offsetHeight}px`;
    };
    const resize = new ResizeObserver(position);
    resize.observe(menu);

    const hide = () => {
      if (!active) return;
      resize.unobserve(active);
      active = null;
      indicator.removeAttribute('data-visible');
    };
    let pointer: { x: number; y: number } | undefined;
    const trackTarget = (target: EventTarget | null, x: number, y: number) => {
      const row = target instanceof Element ? target.closest<HTMLElement>('.lc-select-option') : null;
      if (row?.parentElement === menu && !row.matches(':disabled, [aria-disabled="true"]')) {
        if (row === active) return;
        if (active) resize.unobserve(active);
        active = row;
        resize.observe(row);
        position();
        // A selected row already paints this same surface.
        indicator.toggleAttribute('data-selected', row.matches('[aria-checked="true"], [aria-selected="true"]'));
        indicator.setAttribute('data-visible', '');
        return;
      }
      if (active && target === menu) {
        const bounds = active.getBoundingClientRect();
        const above = y < bounds.top;
        const neighbor = above ? active.previousElementSibling : active.nextElementSibling;
        if (neighbor?.matches('.lc-select-option:not(:disabled, [aria-disabled="true"])')
          && x >= bounds.left && x <= bounds.right) {
          const next = neighbor.getBoundingClientRect();
          if (above ? y >= next.bottom : y >= bounds.bottom && y <= next.top) return;
        }
      }
      hide();
    };
    const track = (event: PointerEvent) => {
      if (event.pointerType === 'touch') { clearPointer(); return; }
      pointer = { x: event.clientX, y: event.clientY };
      trackTarget(event.target, pointer.x, pointer.y);
    };
    const clearPointer = () => { pointer = undefined; hide(); };
    const onScroll = () => {
      if (pointer) trackTarget(menu.ownerDocument.elementFromPoint(pointer.x, pointer.y), pointer.x, pointer.y);
    };
    menu.addEventListener('pointerover', track);
    menu.addEventListener('pointermove', track);
    menu.addEventListener('pointerleave', clearPointer);
    menu.addEventListener('pointercancel', clearPointer);
    menu.addEventListener('keydown', clearPointer);
    menu.addEventListener('scroll', onScroll);
    return () => {
      resize.disconnect();
      menu.removeEventListener('pointerover', track);
      menu.removeEventListener('pointermove', track);
      menu.removeEventListener('pointerleave', clearPointer);
      menu.removeEventListener('pointercancel', clearPointer);
      menu.removeEventListener('keydown', clearPointer);
      menu.removeEventListener('scroll', onScroll);
    };
  }, []);
  return <span ref={ref} data-menu-hover-indicator="" aria-hidden="true" />;
}
