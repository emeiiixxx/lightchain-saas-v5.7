import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePresence } from '../usePresence';
import { Icon, type IconName } from './ui';
import { MenuHoverIndicator } from './MenuHoverIndicator';
import { useCloseOnAncestorScroll } from './useCloseOnAncestorScroll';
import { SettingSelectTrigger } from './SettingSelectTrigger';
import { SettingPopup } from './SettingPopup';

type Props = {
  label: string;
  value: string;
  placeholder?: string;
  displayValue?: ReactNode;
  icon?: IconName;
  chevron?: ReactNode;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  portalContainer?: Element | null;
  popupBoundary?: Element | null;
  closeOnAncestorScroll?: boolean;
  disabled?: boolean;
  className?: string;
  popupClassName?: string;
  triggerVariant?: 'secondary-button';
  menuTitle?: string;
  menuWidth?: number | 'trigger';
  menuMaxHeight?: number;
  placement?: 'top';
  showSelectedCheck?: boolean;
  footerActions?: readonly { label: string; icon?: IconName; disabled?: boolean; onClick: () => void }[];
  onOpenChange?: (open: boolean) => void;
};

const resolutionIcons: Record<string, IconName> = { '1K': 'resolution1k', '2K': 'resolution2k', '4K': 'resolution4k' };
const ratioIcons: Record<string, IconName> = {
  auto: 'ratioAuto', '1:1': 'ratio1x1', '2:3': 'ratio2x3', '3:2': 'ratio3x2',
  '3:4': 'ratio3x4', '4:3': 'ratio4x3', '4:5': 'ratio4x5', '5:4': 'ratio5x4',
  '9:16': 'ratio9x16', '16:9': 'ratio16x9', '21:9': 'ratio21x9',
};

// 5.1 Beta Select 66:194 + DropdownMenuContent 891:4592 + Option 380:2728.
// The trigger belongs to its node. The menu belongs to the viewport's top layer.
export function SettingSelect({ label, value, placeholder, displayValue, icon, chevron, options, onChange, portalContainer, popupBoundary, closeOnAncestorScroll = false, disabled = false, className = '', popupClassName = '', triggerVariant, menuTitle, menuWidth, menuMaxHeight, placement, showSelectedCheck = true, footerActions = [], onOpenChange }: Props) {
  const isResolutionMenu = icon === 'fusionHd';
  const menuKind = isResolutionMenu ? 'resolution' : icon === 'fusionRatio' ? 'ratio' : undefined;
  const optionIcons = menuKind === 'ratio' ? ratioIcons : isResolutionMenu ? resolutionIcons : undefined;
  const triggerIcon = optionIcons?.[value] ?? icon;
  const [open, setOpenState] = useState(false);
  const openRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const setOpen = useCallback((next: boolean) => {
    if (openRef.current === next) return;
    openRef.current = next;
    setOpenState(next);
    onOpenChangeRef.current?.(next);
  }, []);
  const shown = usePresence(open ? true : null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const keyboardOpen = useRef(false);
  const id = useId();
  const actionCount = footerActions.length;
  useCloseOnAncestorScroll(open && closeOnAncestorScroll, trigger, menu, () => setOpen(false));

  useLayoutEffect(() => { if (disabled) setOpen(false); }, [disabled, setOpen]);
  useEffect(() => () => {
    if (openRef.current) {
      openRef.current = false;
      onOpenChangeRef.current?.(false);
    }
  }, []);

  useEffect(() => {
    const outside = (target: EventTarget | null) => target instanceof Node && !trigger.current?.contains(target) && !menu.current?.contains(target);
    const dismiss = (event: PointerEvent) => {
      if (!outside(event.target)) return;
      setOpen(false);
      const active = document.activeElement;
      if (active instanceof HTMLElement && (active === trigger.current || menu.current?.contains(active))) active.blur();
    };
    const focus = (event: FocusEvent) => { if (outside(event.target)) setOpen(false); };
    const otherSelect = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) setOpen(false); };
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('focusin', focus, true);
    document.addEventListener('lc-select-open', otherSelect);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('focusin', focus, true);
      document.removeEventListener('lc-select-open', otherSelect);
    };
  }, [id, setOpen]);

  useLayoutEffect(() => {
    if (!shown.value || !open || !keyboardOpen.current || !menu.current) return;
    const popup = menu.current;
    (popup.querySelector<HTMLButtonElement>('[aria-checked="true"]:not(:disabled)') ?? popup.querySelector<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled), [role="menuitem"]:not(:disabled)'))?.focus();
    keyboardOpen.current = false;
  }, [shown.value, open]);

  function expand(fromKeyboard = false) {
    if (disabled) return;
    keyboardOpen.current = fromKeyboard;
    document.dispatchEvent(new CustomEvent('lc-select-open', { detail: id }));
    setOpen(true);
  }
  function close(restoreFocus: boolean) { setOpen(false); if (restoreFocus) trigger.current?.focus(); }

  const optionRows = shown.value && options.map(option =>
    <button type="button" key={option.value} className="lc-select-option" data-node-id={value === option.value ? '380:2704' : '380:2696'} role="menuitemradio" aria-checked={value === option.value} tabIndex={value === option.value ? 0 : -1}
      onClick={() => { onChange(option.value); close(true); }}>{optionIcons?.[option.value] && <Icon name={optionIcons[option.value]} size={16} className="lc-select-option-icon" />}<span className="lc-select-option-label">{option.label}</span>{showSelectedCheck && value === option.value && <Icon name="check" size={16} />}</button>);

  return <div className={`fusion-setting ${className}`}>
    <SettingSelectTrigger ref={trigger} variant={triggerVariant} disabled={disabled} label={label} aria-haspopup="menu" aria-controls={id}
      open={open} onOpen={expand} onClose={() => close(false)} icon={triggerIcon} chevron={chevron}
      value={displayValue ?? options.find(option => option.value === value)?.label ?? placeholder} />
    {shown.value && <SettingPopup anchor={trigger} popupRef={menu} open={open} phase={shown.phase} disabled={disabled}
      container={portalContainer} boundary={popupBoundary} width={menuWidth} maxHeight={menuMaxHeight} placement={placement} onDismiss={() => setOpen(false)}
      className={popupClassName} data-setting-kind={menuKind} data-node-id="891:4592" role="menu" tabIndex={-1} id={id} aria-label={label}
      onKeyDown={event => {
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled), [role="menuitem"]:not(:disabled)'));
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.key === 'ArrowDown' ? (index + 1) % buttons.length : event.key === 'ArrowUp' ? (Math.max(index, 0) - 1 + buttons.length) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
        if (next >= 0) { event.preventDefault(); event.stopPropagation(); buttons[next]?.focus(); }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
        if (event.key === 'Tab') { close(true); }
      }}>
      {menuTitle && <div className="lc-select-menu-title">{menuTitle}</div>}
      {menuMaxHeight === undefined ? optionRows : <div className="lc-select-option-list" role="group">{optionRows}<MenuHoverIndicator /></div>}
      {actionCount > 0 && <div role="separator" className="lc-select-menu-divider" />}
      {footerActions.map(action => <button key={action.label} type="button" role="menuitem" tabIndex={-1} disabled={action.disabled} className="lc-select-option lc-select-menu-action"
        onClick={() => { close(true); action.onClick(); }}>{action.icon && <Icon name={action.icon} size={20} className="lc-select-option-icon" />}<span className="lc-select-option-label">{action.label}</span></button>)}
      <MenuHoverIndicator />
    </SettingPopup>}
  </div>;
}
