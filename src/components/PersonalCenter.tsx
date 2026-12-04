import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { assets } from '../assets';
import type { Locale } from '../i18n';
import { usePresence } from '../usePresence';
import { clampVideoDuration, videoGenerationConfig, videoResolutionLabel } from '../video-workflow';
import { defaultImageRatios, getGenerationPreference, resetGenerationPreferences, saveGenerationPreference, subscribeGenerationDefaults, type GenerationFeature, type GenerationParameters } from '../generation-defaults';
import { Button, Dialog, Icon } from './ui';
import { SettingSelect } from './SettingSelect';
import { FusionRatioSelect } from './FusionRatioSelect';
import { SettingSelectTrigger } from './SettingSelectTrigger';
import { SettingPopup } from './SettingPopup';
import { Slider } from './Slider';
import { notify } from './Toast';
import { useCloseOnAncestorScroll } from './useCloseOnAncestorScroll';
import './personal-center.css';

const artwork = (name: string) => `${import.meta.env.BASE_URL}assets/personal-center-v57/${name}.svg`;
const translations: Record<string, [string, string]> = {
  '个人中心': ['Personal center', '個人センター'], '默认生成配置': ['Generation defaults', '生成の初期設定'],
  '团队管理': ['Team management', 'チーム管理'], '积分详情': ['Credit details', 'クレジット詳細'], '购买记录': ['Purchase history', '購入履歴'],
  'AI合规标识': ['AI content label', 'AIコンテンツ表示'], '退出登录': ['Sign out', 'ログアウト'], '任务管理': ['Task management', 'タスク管理'], '资产中心': ['Asset center', 'アセットセンター'],
  '管理员': ['Administrator', '管理者'], '积分余额': ['Credit balance', 'クレジット残高'], '账户菜单': ['Account menu', 'アカウントメニュー'],
  '全部恢复默认': ['Reset all defaults', 'すべて初期設定に戻す'], '关闭': ['Close', '閉じる'],
  '设置AI功能的默认配置项，以减少频繁设置': ['Set defaults for AI features to avoid repeating your settings.', 'AI機能の初期設定を指定し、毎回の設定を省略できます。'],
  '设计生产工作台': ['Design workspace', 'デザインワークスペース'], '万能穿搭融合': ['Outfit fusion', 'コーディネート融合'], '视频工作台': ['Video workspace', '動画ワークスペース'],
  '快捷生图': ['Quick image generation', 'クイック画像生成'], '局部修改': ['Local editing', '部分編集'], '印花设计': ['Print design', 'プリントデザイン'], '一键融合': ['One-click fusion', 'ワンクリック融合'],
  '服装短视频': ['Fashion short video', 'ファッション短編動画'], '专业服装视频': ['Professional fashion video', 'プロ向けファッション動画'],
  '跟随上次': ['Use last settings', '前回の設定を使用'], '自定义': ['Custom', 'カスタム'], '图片比例': ['Aspect ratio', '画像比率'], '清晰度': ['Resolution', '解像度'],
  '生成数量': ['Image count', '生成枚数'], '生成模式': ['Generation mode', '生成モード'], '视频时长': ['Duration', '動画の長さ'], '音频': ['Audio', '音声'],
  '比例': ['Ratio', '比率'], '自适应': ['Auto', '自動'],
  '智能': ['Auto', '自動'], '自动': ['Auto', '自動'], '快速': ['Fast', '高速'], '高清': ['HD', '高画質'], '超清': ['Ultra HD', '超高画質'], '静音': ['Mute', 'ミュート'],
  '快捷模式': ['Fast mode', 'クイックモード'], '专业模式': ['Professional mode', 'プロモード'],
  '已恢复默认配置': ['Generation defaults reset', '生成の初期設定に戻しました'], '此功能暂不作演示': ['This feature is not included in the demo.', 'この機能はデモ対象外です。'],
};
type Translate = (text: string) => string;
const translate = (locale: Locale): Translate => text => locale === 'zh-CN' ? text : translations[text]?.[locale === 'en' ? 0 : 1] ?? text;
function ProfileIcon({ name, size = 20 }: { name: string; size?: number }) {
  return <span className="icon" aria-hidden="true" style={{ width: size, height: size, '--icon-url': `url("${artwork(name)}")` } as CSSProperties} />;
}

// The avatar belongs to App's shared shell, so all workspaces open the same dialog.
export function AccountMenu({ locale, onCredits }: { locale: Locale; onCredits: () => void }) {
  const t = translate(locale);
  const [open, setOpen] = useState(false);
  const [center, setCenter] = useState(false);
  const shown = usePresence(open ? true : null), dialog = usePresence(center ? true : null);
  const trigger = useRef<HTMLButtonElement>(null), menu = useRef<HTMLDivElement>(null);
  const id = useId(), keyboardOpen = useRef(false);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event.target instanceof Node && !menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) setOpen(false);
    };
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('focusin', dismiss, true);
    // The design workspace is an iframe; a click there moves focus off this document.
    const blur = () => setOpen(false);
    window.addEventListener('blur', blur);
    return () => { window.removeEventListener('pointerdown', dismiss, true); window.removeEventListener('focusin', dismiss, true); window.removeEventListener('blur', blur); };
  }, [open]);
  useLayoutEffect(() => {
    if (!shown.value || !menu.current || !trigger.current) return;
    const popup = menu.current;
    if (!popup.matches(':popover-open')) popup.showPopover();
    const position = () => {
      const rect = trigger.current!.getBoundingClientRect();
      popup.style.left = `${Math.max(8, Math.min(rect.right - popup.offsetWidth, innerWidth - popup.offsetWidth - 8))}px`;
      popup.style.top = `${rect.bottom + 8}px`;
      popup.style.maxHeight = `${Math.max(120, innerHeight - rect.bottom - 16)}px`;
    };
    position();
    if (open && keyboardOpen.current) { popup.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus(); keyboardOpen.current = false; }
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [shown.value, open]);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  const unavailable = () => { close(); notify(t('此功能暂不作演示')); };
  const items = [
    [{ label: '个人中心', icon: 'personal', action: () => { close(); setCenter(true); } }],
    [{ label: '任务管理', icon: 'task' }, { label: '资产中心', icon: 'asset' }],
    [{ label: '购买记录', icon: 'purchase' }, { label: '团队管理', icon: 'team' }],
    [{ label: 'AI合规标识', icon: 'compliance' }],
    [{ label: '退出登录', icon: 'signout' }],
  ];
  return <>
    <button ref={trigger} type="button" className="avatar account-avatar" aria-label={t('账户菜单')} aria-haspopup="menu" aria-expanded={open} aria-controls={id}
      onClick={event => { keyboardOpen.current = event.detail === 0; setOpen(!open); }}
      onKeyDown={event => { if (event.key === 'ArrowDown') { event.preventDefault(); keyboardOpen.current = true; setOpen(true); } if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); close(); } }}>
      <img src={assets.imgImageFill} alt="" width="32" height="32" />
    </button>
    {shown.value && createPortal(<div ref={menu} id={id} popover="manual" role="menu" aria-label={t('账户菜单')} className="account-menu" data-overlay data-phase={shown.phase} inert={shown.phase === 'exit'}
      onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
        const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.key === 'ArrowDown' ? (index + 1) % buttons.length : event.key === 'ArrowUp' ? (index - 1 + buttons.length) % buttons.length : event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : -1;
        if (next >= 0) { event.preventDefault(); event.stopPropagation(); buttons[next].focus(); }
      }}>
      <div className="account-identity"><img src={assets.imgImageFill} alt="" /><div><strong>谢绮媚</strong><span>{t('管理员')}</span></div></div>
      <button type="button" role="menuitem" className="account-balance" onClick={() => { close(); onCredits(); }}><span>{t('积分余额')}<strong>99999</strong></span><Icon name="imgChevron" size={16} /></button>
      {items.map((group, index) => <div className="account-menu-group" key={index} role="group">{group.map(item => <button key={item.label} type="button" role="menuitem" onClick={'action' in item ? item.action : unavailable}>
        {item.icon === 'task' ? <Icon name="canvasTaskListIcon" size={18} /> : item.icon === 'asset' ? <Icon name="saveAsset" size={18} /> : <ProfileIcon name={item.icon} size={18} />}<span>{t(item.label)}</span>
      </button>)}</div>)}
    </div>, document.body)}
    {dialog.value && <PersonalCenter locale={locale} phase={dialog.phase} onClose={() => setCenter(false)} />}
  </>;
}

const groups: { title: string; features: { id: GenerationFeature; title: string }[] }[] = [
  { title: '设计生产工作台', features: [{ id: 'design-quick', title: '快捷生图' }, { id: 'design-local', title: '局部修改' }, { id: 'design-print', title: '印花设计' }] },
  { title: '万能穿搭融合', features: [{ id: 'fusion', title: '一键融合' }] },
  { title: '视频工作台', features: [{ id: 'video-frames', title: '服装短视频' }, { id: 'video-references', title: '专业服装视频' }] },
];
const navigation = [{ title: '个人中心', icon: 'personal' }, { title: '默认生成配置', icon: 'settings' }, { title: '团队管理', icon: 'team' }, { title: '积分详情', icon: 'points' }, { title: '购买记录', icon: 'purchase' }, { title: 'AI合规标识', icon: 'compliance' }];
function PersonalCenter({ locale, phase, onClose }: { locale: Locale; phase: 'enter' | 'exit'; onClose: () => void }) {
  const t = translate(locale);
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [, refresh] = useState(0);
  useEffect(() => subscribeGenerationDefaults(() => refresh(value => value + 1)), []);
  return <Dialog title={t('个人中心')} closeLabel={t('关闭')} phase={phase} onClose={onClose} header={false} isolateEvents closeOnBackdrop={false} closeOnEscape={false} className="personal-center">
    <div ref={setPortal} className="personal-center-layout" data-node-id="551:47135">
      <aside className="personal-center-sidebar">
        <div className="personal-center-brand"><img src={artwork('logo')} width={24} height={24} alt="" /><span className="icon personal-center-wordmark" role="img" aria-label="Lightchain" style={{ '--icon-url': `url("${artwork('wordmark')}")` } as CSSProperties} /></div>
        <nav aria-label={t('个人中心')}>{navigation.map(item => <button type="button" key={item.title} aria-current={item.title === '默认生成配置' ? 'page' : undefined} onClick={() => { if (item.title !== '默认生成配置') notify(t('此功能暂不作演示')); }}><ProfileIcon name={item.icon} /><span>{t(item.title)}</span></button>)}<div className="personal-center-sidebar-divider" /><button type="button" onClick={() => notify(t('此功能暂不作演示'))}><ProfileIcon name="signout" /><span>{t('退出登录')}</span></button></nav>
      </aside>
      <section className="personal-center-main" aria-label={t('默认生成配置')}>
        <header className="personal-center-header"><h2>{t('默认生成配置')}</h2><Button variant="secondary" size="s" onClick={() => { resetGenerationPreferences(); notify(t('已恢复默认配置'), 'success'); }}>{t('全部恢复默认')}</Button><Button aria-label={t('关闭')} className="personal-center-close" onClick={onClose}><ProfileIcon name="close" /></Button></header>
        <div className="personal-center-scroll"><p className="personal-center-description">{t('设置AI功能的默认配置项，以减少频繁设置')}</p>
          <div className="generation-default-groups">{groups.map(group => <section key={group.title} className="generation-default-group"><h3>{t(group.title)}</h3>{group.features.map(feature => <FeatureDefaults key={feature.id} feature={feature.id} title={t(feature.title)} t={t} locale={locale} portal={portal} />)}</section>)}</div>
        </div>
      </section>
    </div>
  </Dialog>;
}

function FeatureDefaults({ feature, title, t, locale, portal }: { feature: GenerationFeature; title: string; t: Translate; locale: Locale; portal: Element | null }) {
  const preference = getGenerationPreference(feature), values = preference.values;
  const custom = preference.mode === 'custom', video = feature.startsWith('video-');
  const radioName = useId();
  const config = videoGenerationConfig[values.generationMode];
  const update = (patch: Partial<GenerationParameters>) => {
    const next = { ...values, ...patch };
    if (video) {
      const nextConfig = videoGenerationConfig[next.generationMode];
      if (!(nextConfig.resolutions as readonly string[]).includes(next.resolution)) next.resolution = nextConfig.defaultResolution;
      next.duration = clampVideoDuration(next.duration, next.generationMode);
      if (next.generationMode === 'fast') next.audio = 'auto';
    }
    saveGenerationPreference(feature, { values: next });
  };
  const imageCount = (value: string) => locale === 'zh-CN' ? `${value}张` : locale === 'ja' ? `${value}枚` : `${value} ${value === '1' ? 'image' : 'images'}`;
  const field = (name: Exclude<keyof GenerationParameters, 'ratioMode' | 'customRatioInput'>, label: string, choices: { value: string; label: string }[], icon?: 'fusionRatio' | 'fusionHd') => <SettingSelect key={name} label={`${title} · ${t(label)}`} value={custom ? values[name] : ''} options={choices} disabled={!custom} onChange={value => update({ [name]: value })} portalContainer={portal} popupBoundary={portal} closeOnAncestorScroll className="generation-default-select" popupClassName="generation-default-popup" icon={custom ? icon : undefined} menuTitle={t(label)} menuWidth={feature === 'fusion' && name === 'resolution' ? 'trigger' : 222} showSelectedCheck={false} displayValue={custom ? `${name === 'generationMode' ? '' : `${t(label)}：`}${choices.find(item => item.value === values[name])?.label ?? values[name]}` : t(label)} />;
  return <div className="generation-default-feature">
    <div className="generation-default-feature-header"><h4>{title}</h4><div className="generation-default-policy" role="radiogroup" aria-label={title}>
      {(['last', 'custom'] as const).map(mode => <label key={mode}><input type="radio" name={radioName} value={mode} checked={preference.mode === mode} onChange={() => saveGenerationPreference(feature, { mode })} /><span className="generation-default-radio" style={{ '--selected-radio': `url("${artwork('radio-selected')}")`, '--selected-radio-hover': `url("${artwork('radio-selected-hover')}")` } as CSSProperties} aria-hidden="true" /><span>{t(mode === 'last' ? '跟随上次' : '自定义')}</span></label>)}
    </div></div>
    <div className={`generation-default-fields${video ? ' generation-default-fields--video' : ''}`}>
      {video && field('generationMode', '生成模式', [{ value: 'fast', label: t('快捷模式') }, { value: 'professional', label: t('专业模式') }])}
      {feature === 'fusion' ? <FusionRatioSelect locale={locale} value={values.ratio} custom={values.ratioMode === 'custom'} savedInput={values.customRatioInput}
        disabled={!custom} label={`${title} · ${t('图片比例')}`} className="generation-default-select"
        displayValue={custom ? `${t('图片比例')}：${values.ratioMode === 'custom' ? `${t('自定义')} ${values.ratio}` : values.ratio === 'auto' ? t('自动') : values.ratio}` : t('图片比例')}
        portalContainer={portal} popupBoundary={portal} closeOnAncestorScroll onChange={update} />
        : feature !== 'video-frames' && field('ratio', video ? '比例' : '图片比例', (video ? ['auto', '21:9', '9:16', '16:9', '1:1', '3:4', '4:3'] : defaultImageRatios).map(value => ({ value, label: value === 'auto' ? t(video ? '自适应' : '智能') : value })), 'fusionRatio')}
      {field('resolution', '清晰度', video ? config.resolutions.map(value => ({ value, label: videoResolutionLabel(value, locale) })) : [{ value: '1K', label: `${t('快速')}1K` }, { value: '2K', label: `${t('高清')}2K` }, { value: '4K', label: `${t('超清')}4K` }], video ? undefined : 'fusionHd')}
      {!video && feature !== 'fusion' && field('count', '生成数量', ['1', '2', '3', '4'].map(value => ({ value, label: imageCount(value) })))}
      {video && <DurationSelect title={title} t={t} value={clampVideoDuration(values.duration, values.generationMode)} max={config.maxDuration} disabled={!custom} boundary={portal} onChange={duration => update({ duration })} />}
      {video && field('audio', '音频', config.audioOptions.map(value => ({ value, label: t(value === 'auto' ? '智能' : '静音') })))}
    </div>
  </div>;
}

function DurationSelect({ title, t, value, max, disabled, boundary, onChange }: { title: string; t: Translate; value: string; max: number; disabled: boolean; boundary: Element | null; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const shown = usePresence(open ? true : null);
  const trigger = useRef<HTMLButtonElement>(null), popup = useRef<HTMLDivElement>(null);
  const id = useId();
  useCloseOnAncestorScroll(open, trigger, popup, () => setOpen(false));
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => { if (event.target instanceof Node && !trigger.current?.contains(event.target) && !popup.current?.contains(event.target)) setOpen(false); };
    const other = (event: Event) => { if ((event as CustomEvent<string>).detail !== id) setOpen(false); };
    document.addEventListener('pointerdown', dismiss, true); document.addEventListener('focusin', dismiss, true); document.addEventListener('lc-select-open', other);
    return () => { document.removeEventListener('pointerdown', dismiss, true); document.removeEventListener('focusin', dismiss, true); document.removeEventListener('lc-select-open', other); };
  }, [open, id]);
  useLayoutEffect(() => {
    if (shown.value && open) popup.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, [shown.value, open]);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  const expand = (fromKeyboard: boolean) => {
    if (disabled) return;
    if (open && fromKeyboard) { popup.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }); return; }
    document.dispatchEvent(new CustomEvent('lc-select-open', { detail: id }));
    setOpen(true);
  };
  return <div className="generation-default-select generation-default-duration">
    <SettingSelectTrigger ref={trigger} disabled={disabled} label={`${title} · ${t('视频时长')}`} aria-haspopup="dialog" aria-controls={id}
      open={open} onOpen={expand} onClose={close} value={`${t('视频时长')}${disabled ? '' : `：${value}`}`} />
    {shown.value && <SettingPopup anchor={trigger} popupRef={popup} open={open} phase={shown.phase} disabled={disabled} container={boundary} boundary={boundary} width={240} onDismiss={() => setOpen(false)}
      id={id} role="dialog" aria-label={`${title} · ${t('视频时长')}`} className="generation-default-duration-popup" data-node-id="577:51647" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }}>
      <div className="generation-default-duration-heading"><span>{t('视频时长')}</span><output>{value}</output></div><div className="generation-default-duration-range"><span>1s</span><Slider min={1} max={max} step={1} value={Number.parseInt(value, 10)} aria-label={`${title} · ${t('视频时长')}`} aria-valuetext={value} data-tooltip={value} data-tooltip-position="range" data-tooltip-suffix="s" onChange={event => onChange(`${event.currentTarget.value}s`)} /><span>{max}s</span></div>
    </SettingPopup>}
  </div>;
}
