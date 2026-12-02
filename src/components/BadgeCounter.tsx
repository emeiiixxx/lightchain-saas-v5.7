import type { HTMLAttributes } from 'react';
import './badge-counter.css';

type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & { value: number; size?: 'm' };

// Lightchain Beta Badge/Counter — Brand, M; use native component geometry.
export function BadgeCounter({ value, size = 'm', className = '', ...props }: Props) {
  return <span {...props} data-component="Badge/Counter" data-size={size.toUpperCase()} className={`lc-badge-counter lc-badge-counter--${size} ${className}`}>{value}</span>;
}
