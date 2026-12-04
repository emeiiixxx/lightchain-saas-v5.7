import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useLocale } from '../LocaleContext';
import { easeOut, MOTION_DURATION } from '../motion';
import { patternStyles } from '../pattern-styles';
import { Icon, IconButton } from './ui';
import './pattern-style-picker.css';

export function PatternStylePicker({ value, onChange }: { value?: string; onChange: (value: string | undefined) => void }) {
  const { t } = useLocale();
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const stopScroll = () => {
    if (animation.current !== null) cancelAnimationFrame(animation.current);
    animation.current = null;
  };
  const updateEdges = () => {
    const element = viewport.current;
    if (!element) return;
    const left = element.scrollLeft > 1;
    const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
    setEdges(previous => previous.left === left && previous.right === right ? previous : { left, right });
  };
  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return;
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    observer.observe(element);
    if (track.current) observer.observe(track.current);
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || element.scrollWidth <= element.clientWidth + 1) return;
      event.preventDefault(); event.stopPropagation(); stopScroll();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      element.scrollLeft += (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => { observer.disconnect(); element.removeEventListener('wheel', wheel); stopScroll(); };
  }, []);
  const scrollTo = (left: number) => {
    const element = viewport.current;
    if (!element) return;
    stopScroll();
    const target = Math.max(0, Math.min(left, element.scrollWidth - element.clientWidth));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { element.scrollLeft = target; return; }
    const start = element.scrollLeft, started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / MOTION_DURATION);
      element.scrollLeft = start + (target - start) * easeOut(progress);
      animation.current = progress < 1 ? requestAnimationFrame(tick) : null;
    };
    animation.current = requestAnimationFrame(tick);
  };
  const reveal = (index: number) => {
    const element = viewport.current, button = track.current?.children[index] as HTMLButtonElement | undefined;
    if (!element || !button) return;
    const gutter = 36;
    if (button.offsetLeft < element.scrollLeft + gutter) scrollTo(button.offsetLeft - gutter);
    else if (button.offsetLeft + button.offsetWidth > element.scrollLeft + element.clientWidth - gutter) scrollTo(button.offsetLeft + button.offsetWidth - element.clientWidth + gutter);
  };
  // Restore the selected style without scrolling the canvas or its editor.
  const selectedIndex = patternStyles.findIndex(style => style.id === value);
  useLayoutEffect(() => { if (selectedIndex >= 0) reveal(selectedIndex); }, [selectedIndex]);
  const page = (direction: number) => {
    const element = viewport.current;
    if (element) scrollTo(element.scrollLeft + direction * Math.max(72, element.clientWidth - 72));
  };
  return <div className="pattern-style-picker">
    <div ref={viewport} id={id} className="pattern-style-viewport" onScroll={updateEdges} onPointerDown={stopScroll}>
      <div ref={track} className="pattern-style-track" role="group" aria-label={t('风格（可选）')}>
        {patternStyles.map((style, index) => <button key={style.id} type="button" aria-pressed={value === style.id} tabIndex={index === Math.max(0, selectedIndex) ? 0 : -1}
          className="pattern-style-option" onClick={() => onChange(value === style.id ? undefined : style.id)} onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault(); event.stopPropagation();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? patternStyles.length - 1 : Math.max(0, Math.min(patternStyles.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1)));
            onChange(patternStyles[next].id);
            (track.current?.children[next] as HTMLButtonElement | undefined)?.focus({ preventScroll: true });
            reveal(next);
          }}>
          <img src={style.preview} alt="" draggable={false} />
          <span className="pattern-style-name" title={t(style.name)}>{t(style.name)}</span>
        </button>)}
      </div>
    </div>
    {edges.left && <div className="pattern-style-edge pattern-style-edge--left"><IconButton icon={<Icon name="menu-41-2700-imgStyleLinearNameChevronRight" size={16} className="pattern-style-arrow-left" />} variant="tonal" size="m" showTooltip={false} aria-label={t('查看前面的风格')} aria-controls={id} onClick={() => page(-1)} /></div>}
    {edges.right && <div className="pattern-style-edge pattern-style-edge--right"><IconButton icon={<Icon name="menu-41-2700-imgStyleLinearNameChevronRight" size={16} className="pattern-style-arrow-more" />} variant="tonal" size="m" showTooltip={false} aria-label={t('查看更多风格')} aria-controls={id} onClick={() => page(1)} /></div>}
  </div>;
}
