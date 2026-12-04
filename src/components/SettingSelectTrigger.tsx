import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Icon, type IconName } from './ui';

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'onKeyDown' | 'value'> & {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  value: ReactNode;
  open: boolean;
  onOpen: (fromKeyboard: boolean) => void;
  onClose: () => void;
  icon?: IconName;
  chevron?: ReactNode;
  variant?: 'secondary-button';
};

// Beta Select M trigger. Its visuals and keyboard behavior are independent of
// whether the popup contains options, a slider, or another settings control.
export function SettingSelectTrigger({ ref, label, value, open, onOpen, onClose, icon, chevron, variant, className = '', ...props }: Props) {
  return <button {...props} ref={ref} type="button" className={`${variant === 'secondary-button' ? 'lc-button lc-button--secondary lc-button--s' : 'lc-setting-select'} ${className}`}
    data-node-id="66:71" aria-label={label} aria-expanded={open}
    onClick={event => open ? onClose() : onOpen(event.detail === 0)}
    onKeyDown={event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); onOpen(true); }
      if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); onClose(); }
    }}>
    {icon && <Icon name={icon} size={16} />}
    <span className="lc-setting-select-value">{value}</span>
    {chevron ?? <Icon name="imgChevron" size={16} className="lc-setting-select-chevron" />}
  </button>;
}
