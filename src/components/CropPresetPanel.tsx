import { iconAssetUrl } from '../inline-icons';
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Locale } from '../i18n';
import { Button } from './ui';
import { GenerateTaskButton } from './GenerateTaskButton';
import { ToolbarHoverMenu } from './ToolbarHoverMenu';
import {
  CROP_PRESETS_CHANGED_EVENT, CROP_PRESETS_STORAGE_KEY, FREE_CROP_PRESET, MAX_CUSTOM_CROP_PRESETS_PER_MODE, MIN_CUSTOM_CROP_PRESET_EDGE, DEMO_MAX_CUSTOM_CROP_PRESET_EDGE,
  cropPresetGroups, customCropPreset, customRatioPreset, readCustomCropPresets, saveCustomCropPresets, type CropPreset, type CustomCropPreset,
} from '../crop-presets';
import '../crop-preset-panel.css';
import { MAX_CROP_OUTPUT_PIXELS } from '../image-crop';

export type { CropPreset } from '../crop-presets';

const copy = {
  'zh-CN': { title: '预设', add: '添加自定义预设', custom: '自定义预设', general: '通用', commerce: '电商商品图', social: '社媒封面', video: '短视频封面', website: '官网横幅', free: '自由', width: '宽', height: '高', cancel: '取消', confirm: '确认', edit: '编辑', remove: '删除', more: '更多', lock: '锁定宽高比', unlock: '解除宽高比锁定', invalid: '请输入有效的正整数宽高', submit: '开始 AI 生成', busy: '生成中…' },
  en: { title: 'Presets', add: 'Add custom preset', custom: 'Custom presets', general: 'General', commerce: 'E-commerce images', social: 'Social covers', video: 'Video covers', website: 'Website banners', free: 'Free', width: 'Width', height: 'Height', cancel: 'Cancel', confirm: 'Save', edit: 'Edit', remove: 'Delete', more: 'More actions', lock: 'Lock aspect ratio', unlock: 'Unlock aspect ratio', invalid: 'Enter positive whole numbers for width and height', submit: 'Start AI generation', busy: 'Generating…' },
  ja: { title: 'プリセット', add: 'カスタムを追加', custom: 'カスタムプリセット', general: '汎用', commerce: 'EC商品画像', social: 'SNSカバー', video: '動画カバー', website: 'Webサイトバナー', free: '自由', width: '幅', height: '高さ', cancel: '取消', confirm: '確定', edit: '編集', remove: '削除', more: 'その他の操作', lock: '縦横比を固定', unlock: '縦横比の固定を解除', invalid: '幅と高さに正の整数を入力してください', submit: 'AI生成を開始', busy: '生成中…' },
};

const typeCopy = {
  'zh-CN': { ratio: '比例', pixels: '像素', ratioGroup: '指定比例', pixelsGroup: '指定像素' },
  en: { ratio: 'Aspect ratio', pixels: 'Pixels', ratioGroup: 'Aspect ratios', pixelsGroup: 'Pixel dimensions' },
  ja: { ratio: '比率', pixels: 'ピクセル', ratioGroup: '比率指定', pixelsGroup: 'ピクセル指定' },
};

const presetDimensionLimitCopy = {
  'zh-CN': `宽高须为 ${MIN_CUSTOM_CROP_PRESET_EDGE}–${DEMO_MAX_CUSTOM_CROP_PRESET_EDGE}px，请重新输入`,
  en: `Width and height must be ${MIN_CUSTOM_CROP_PRESET_EDGE}–${DEMO_MAX_CUSTOM_CROP_PRESET_EDGE}px. Please enter valid values.`,
  ja: `幅と高さは${MIN_CUSTOM_CROP_PRESET_EDGE}〜${DEMO_MAX_CUSTOM_CROP_PRESET_EDGE}pxで入力してください。`,
};

const presetPixelLimitCopy = {
  'zh-CN': '图片尺寸过大，请减小宽度或高度',
  en: 'Image dimensions are too large. Reduce the width or height.',
  ja: '画像サイズが大きすぎます。幅または高さを小さくしてください。',
};

function PresetIcon({ name, size = 20 }: { name: string; size?: 16 | 20 }) {
  // Reuse the Beta library's portrait icon for 5:6, which has no dedicated variant.
  const iconName = name === 'ratio-5-6' ? 'ratio-4-5' : name;
  return <span aria-hidden="true" className="icon crop-preset-icon" style={{ width: size, height: size,
    '--icon-url': `url("${iconAssetUrl(`${import.meta.env.BASE_URL}assets/crop-presets-v57/${iconName}.svg`)}")` } as CSSProperties} />;
}

function positiveInteger(value: string) {
  const number = Number(value);
  return /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0 ? number : null;
}

function dimensionOutOfRange(value: number) {
  return value < MIN_CUSTOM_CROP_PRESET_EDGE || value > DEMO_MAX_CUSTOM_CROP_PRESET_EDGE;
}

type PresetMode = CustomCropPreset['mode'];
type PresetDraft = { id: string | null; mode: PresetMode; width: string; height: string; lockedRatio: number | null };
type Props = { locale: Locale; selectedId: string; onSelect: (preset: CropPreset) => void; submitDisabled: boolean; busy: boolean; onSubmit: () => void; onNotice: (message: string) => void; outputInfo?: ReactNode };

export function CropPresetPanel({ locale, selectedId, onSelect, submitDisabled, busy, onSubmit, onNotice, outputInfo }: Props) {
  const t = copy[locale], types = typeCopy[locale], instanceId = useId();
  const groups = useMemo(() => cropPresetGroups(locale), [locale]);
  const [customPresets, setCustomPresets] = useState(readCustomCropPresets);
  const presetsByMode = {
    ratio: customPresets.filter(preset => preset.mode === 'ratio'),
    pixels: customPresets.filter(preset => preset.mode === 'pixels'),
  };
  const [browsedGroup, setExpandedGroup] = useState<string | null>();
  const selectedGroup = selectedId === FREE_CROP_PRESET.id ? 'general' : selectedId.split(':', 1)[0];
  const expandedGroup = browsedGroup === undefined ? selectedGroup : browsedGroup;
  const [draft, setDraft] = useState<PresetDraft | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [formError, setFormError] = useState<'invalid' | 'outOfRange' | 'tooManyPixels' | null>(null);
  const [moreId, setMoreId] = useState<string | null>(null);
  const widthInput = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const groupBeforeDraft = useRef<string | null>(null);
  const hasDraft = draft !== null;
  const validWidth = draft ? positiveInteger(draft.width) : null, validHeight = draft ? positiveInteger(draft.height) : null;
  const widthError = Boolean(formError && (formError === 'tooManyPixels' || !validWidth || (formError === 'outOfRange' && dimensionOutOfRange(validWidth))));
  const heightError = Boolean(formError && (formError === 'tooManyPixels' || !validHeight || (formError === 'outOfRange' && dimensionOutOfRange(validHeight))));
  const formErrorId = `${instanceId}-dimension-error`;
  const customExpanded = expandedGroup === 'custom', customBodyId = `${instanceId}-custom`;

  useEffect(() => {
    const sync = (event: Event) => {
      if (event instanceof StorageEvent && event.key !== null && event.key !== CROP_PRESETS_STORAGE_KEY) return;
      if (event instanceof CustomEvent && event.detail?.source === instanceId) return;
      const next = readCustomCropPresets();
      setCustomPresets(next);
      setDraft(previous => previous?.id && !next.some(preset => preset.id === previous.id) ? { ...previous, id: null } : previous);
      setMoreId(previous => next.some(preset => preset.id === previous) ? previous : null);
      if (selectedId.startsWith('custom:')) {
        const selected = next.find(preset => preset.id === selectedId);
        const previous = customPresets.find(preset => preset.id === selectedId);
        if (!selected) { onSelect(FREE_CROP_PRESET); setExpandedGroup(hasDraft ? 'custom' : 'general'); }
        else if (selected.mode !== previous?.mode || selected.label !== previous?.label) onSelect(selected);
      }
    };
    window.addEventListener('storage', sync);
    window.addEventListener(CROP_PRESETS_CHANGED_EVENT, sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener(CROP_PRESETS_CHANGED_EVENT, sync); };
  }, [instanceId, selectedId, onSelect, customPresets, hasDraft]);

  useEffect(() => { if (draft && customExpanded) widthInput.current?.focus(); }, [draft?.id, Boolean(draft), customExpanded]);

  useEffect(() => {
    if (!hasDraft) return;
    const cancelOnBlank = (event: PointerEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const target = event.target;
      const scope = panelRef.current?.closest('.crop-editor') ?? panelRef.current;
      if (!scope?.contains(target) || formRef.current?.contains(target)) return;
      // Disabled options are still controls, not blank space. Keep the draft
      // when they are clicked, and leave crop dragging and zoom controls alone.
      if (target.closest('button, a, input, textarea, select, [role="button"], [role="menu"], [contenteditable="true"], .crop-custom-preset, .crop-editor-image')) return;
      cancelDraft();
    };
    document.addEventListener('pointerdown', cancelOnBlank, true);
    return () => document.removeEventListener('pointerdown', cancelOnBlank, true);
  }, [hasDraft, customPresets.length, onNotice]);

  function cancelDraft() {
    const previousGroup = groupBeforeDraft.current;
    setExpandedGroup(previousGroup === 'custom' && customPresets.length === 0 ? 'general' : previousGroup);
    setDraft(null); setFormError(null); onNotice('');
  }
  function selectPreset(preset: CropPreset) {
    if (hasDraft) return;
    setMoreId(null);
    onSelect(preset);
  }
  function toggleGroup(group: string) {
    if (hasDraft) return;
    setMoreId(null);
    setExpandedGroup(expandedGroup === group ? null : group);
  }
  function updatePresets(next: CustomCropPreset[]) {
    setCustomPresets(next);
    saveCustomCropPresets(next, instanceId);
  }
  function hasRoomForPreset(mode: PresetMode) {
    const limit = MAX_CUSTOM_CROP_PRESETS_PER_MODE;
    if (presetsByMode[mode].length < limit) return true;
    const group = mode === 'pixels' ? types.pixelsGroup : types.ratioGroup;
    onNotice({
      'zh-CN': `「${group}」最多可添加${limit}个预设，请删除该组预设后再添加`,
      en: `You can save up to ${limit} presets in ${group}. Delete a preset from this group to add another.`,
      ja: `「${group}」のプリセットは${limit}件までです。このグループのプリセットを削除してから追加してください。`,
    }[locale]);
    return false;
  }
  function beginDraft(mode: PresetMode, preset?: CustomCropPreset) {
    if (hasDraft) return;
    if (!preset && !hasRoomForPreset(mode)) return;
    groupBeforeDraft.current = expandedGroup;
    onNotice('');
    setMoreId(null); setFormError(null);
    setExpandedGroup('custom');
    const width = preset?.mode === 'ratio' ? preset.ratioWidth : preset?.outputWidth;
    const height = preset?.mode === 'ratio' ? preset.ratioHeight : preset?.outputHeight;
    setDraft({ id: preset?.id ?? null, mode, width: String(width ?? ''), height: String(height ?? ''), lockedRatio: null });
  }
  function changeDimension(field: 'width' | 'height', value: string) {
    if (!/^\d*$/.test(value)) return;
    setFormError(null);
    setDraft(previous => {
      if (!previous) return previous;
      const next = { ...previous, [field]: value };
      const number = positiveInteger(value);
      if (previous.lockedRatio && number) {
        const other = Math.max(1, Math.round(field === 'width' ? number / previous.lockedRatio : number * previous.lockedRatio));
        next[field === 'width' ? 'height' : 'width'] = String(other);
      }
      return next;
    });
  }
  function confirmDraft() {
    if (!draft || !validWidth || !validHeight) { setFormError('invalid'); return; }
    if (draft.mode === 'pixels' && (dimensionOutOfRange(validWidth) || dimensionOutOfRange(validHeight))) {
      setFormError('outOfRange'); return;
    }
    if (draft.mode === 'pixels' && validWidth * validHeight > MAX_CROP_OUTPUT_PIXELS) {
      setFormError('tooManyPixels'); return;
    }
    const createPreset = draft.mode === 'ratio' ? customRatioPreset : customCropPreset;
    const candidate = createPreset(draft.id ?? `custom:${crypto.randomUUID()}`, validWidth, validHeight);
    const duplicate = customPresets.find(item => item.id !== draft.id && item.mode === candidate.mode && item.label === candidate.label);
    const editingExisting = draft.id && customPresets.some(item => item.id === draft.id);
    if (!editingExisting && !duplicate && !hasRoomForPreset(draft.mode)) return;
    const preset = duplicate ?? candidate;
    const next = editingExisting
      ? duplicate ? customPresets.filter(item => item.id !== draft.id) : customPresets.map(item => item.id === draft.id ? preset : item)
      : duplicate ? customPresets : [preset, ...customPresets];
    updatePresets(next);
    onNotice('');
    setDraft(null); setFormError(null); setExpandedGroup('custom'); onSelect(preset);
  }
  function removePreset(preset: CustomCropPreset) {
    if (hasDraft) return;
    onNotice('');
    setMoreId(null);
    updatePresets(customPresets.filter(item => item.id !== preset.id));
    if (selectedId === preset.id) { selectPreset(FREE_CROP_PRESET); setExpandedGroup('general'); }
  }

  const ratioDraft = draft?.mode === 'ratio';
  const form = draft && <form ref={formRef} className="crop-preset-form" data-mode={draft.mode} data-node-id={ratioDraft ? '489:42002' : undefined} onSubmit={event => { event.preventDefault(); confirmDraft(); }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancelDraft(); } }}>
    <div className="crop-preset-form-row">
      <div className="crop-preset-dimensions">
        <label className="crop-preset-input" data-component="Input" data-invalid={widthError || undefined}><span>W</span>
          <input ref={widthInput} aria-label={ratioDraft ? `${types.ratio} · ${t.width}` : `${t.width} (px)`} aria-invalid={widthError || undefined} aria-describedby={widthError ? formErrorId : undefined} inputMode="numeric" autoComplete="off" placeholder={t.width} value={draft.width} onChange={event => changeDimension('width', event.target.value)} />
        </label>
        {ratioDraft ? <span className="crop-preset-ratio-separator" aria-hidden="true">:</span> :
          <Button className="crop-preset-ratio-lock" aria-label={draft.lockedRatio ? t.unlock : t.lock} title={draft.lockedRatio ? t.unlock : t.lock} aria-pressed={Boolean(draft.lockedRatio)}
            disabled={!draft.lockedRatio && (!validWidth || !validHeight)} onClick={() => setDraft(previous => previous ? { ...previous, lockedRatio: previous.lockedRatio ? null : validWidth! / validHeight! } : null)}>
            <PresetIcon name={draft.lockedRatio ? 'locked' : 'unlocked'} size={16} />
          </Button>}
        <label className="crop-preset-input" data-component="Input" data-invalid={heightError || undefined}><span>H</span>
          <input aria-label={ratioDraft ? `${types.ratio} · ${t.height}` : `${t.height} (px)`} aria-invalid={heightError || undefined} aria-describedby={heightError ? formErrorId : undefined} inputMode="numeric" autoComplete="off" placeholder={t.height} value={draft.height} onChange={event => changeDimension('height', event.target.value)} />
        </label>
      </div>
      <div className="crop-preset-form-actions">
        <Button variant="secondary" onClick={cancelDraft}>{t.cancel}</Button>
        <Button variant="primary" type="submit" disabled={!validWidth || !validHeight}>{t.confirm}</Button>
      </div>
    </div>
    {formError && <p id={formErrorId} className="crop-preset-error" role="alert">{formError === 'outOfRange' ? presetDimensionLimitCopy[locale] : formError === 'tooManyPixels' ? presetPixelLimitCopy[locale] : t.invalid}</p>}
  </form>;

  function renderCustomRow(preset: CustomCropPreset) {
    if (draft?.id === preset.id) return <div key={preset.id}>{form}</div>;
    return <div key={preset.id} className="crop-custom-preset" data-selected={selectedId === preset.id} data-menu-open={moreId === preset.id} data-disabled={hasDraft || undefined}>
      <Button className="crop-custom-preset-select" disabled={hasDraft} aria-pressed={selectedId === preset.id} onClick={() => selectPreset(preset)}>
        <span>{preset.mode === 'ratio' ? preset.label : `${preset.outputWidth}×${preset.outputHeight} px`}</span>
      </Button>
      {!hasDraft && <ToolbarHoverMenu label={t.more} icon={<PresetIcon name="more" size={16} />} iconOnly openOnHover={false} chevron={null} group={instanceId} nodeId="32:4006"
        className="crop-preset-more-control" open={moreId === preset.id} onOpenChange={value => setMoreId(current => value ? preset.id : current === preset.id ? null : current)}
        items={[
          { label: t.edit, icon: <span className="crop-preset-menu-icon-slot"><PresetIcon name="edit" size={16} /></span>, onSelect: () => beginDraft(preset.mode, preset) },
          { label: t.remove, icon: <PresetIcon name="delete" />, onSelect: () => removePreset(preset) },
        ]} />}
    </div>;
  }

  return <aside ref={panelRef} className="crop-preset-panel" aria-label={t.title} data-node-id="8:641" lang={locale}>
    <header className="crop-preset-header"><h2>{t.title}</h2>
      <ToolbarHoverMenu className="crop-preset-add-menu" label={t.add} icon={<PresetIcon name="add" size={16} />} chevron={null}
        group={instanceId} openOnHover={false} disabled={hasDraft || busy} open={addMenuOpen && !hasDraft && !busy} onOpenChange={setAddMenuOpen}
        items={[
          { label: types.ratio, icon: null, onSelect: () => beginDraft('ratio') },
          { label: types.pixels, icon: null, onSelect: () => beginDraft('pixels') },
        ]} />
    </header>
    <div className="crop-preset-scroll" inert={busy} onScroll={() => { if (moreId) setMoreId(null); }}>
      {(draft || customPresets.length > 0) && <section className="crop-preset-group crop-custom-presets" aria-label={t.custom} data-expanded={customExpanded} data-node-id="26:2478">
        <Button className="crop-preset-accordion" disabled={hasDraft} aria-expanded={customExpanded} aria-controls={customBodyId} onClick={() => toggleGroup('custom')}>
          <span>{t.custom}</span><PresetIcon name={customExpanded ? 'chevron-down' : 'chevron-right'} size={16} />
        </Button>
        <div id={customBodyId} className="crop-preset-group-body" aria-hidden={!customExpanded} inert={!customExpanded}>
          <div className="crop-preset-group-clip"><div className="crop-preset-options crop-custom-preset-body">
          {draft && !draft.id && form}
          {customPresets.length > 0 && <div className="crop-custom-preset-list">
            {(['pixels', 'ratio'] as const).map(mode => {
              const presets = presetsByMode[mode];
              if (!presets.length) return null;
              const heading = mode === 'pixels' ? types.pixelsGroup : types.ratioGroup;
              return <div key={mode} role="group" aria-label={heading} className="crop-custom-preset-section">
                <h3>{heading}</h3>
                {presets.map(renderCustomRow)}
              </div>;
            })}
          </div>}
          </div></div>
        </div>
      </section>}
      {groups.map(group => {
        const expanded = expandedGroup === group.id;
        const bodyId = `${instanceId}-${group.id}`;
        return <section className="crop-preset-group" key={group.id} data-expanded={expanded}>
          <Button className="crop-preset-accordion" disabled={hasDraft} aria-expanded={expanded} aria-controls={bodyId} onClick={() => toggleGroup(group.id)}>
            <span>{t[group.id]}</span><PresetIcon name={expanded ? 'chevron-down' : 'chevron-right'} size={16} />
          </Button>
          <div id={bodyId} className="crop-preset-group-body" aria-hidden={!expanded} inert={!expanded}>
            <div className="crop-preset-group-clip"><div className="crop-preset-options">
              {group.id === 'commerce' ? group.presets.map(preset =>
                <Button className="crop-preset-option crop-commerce-option" disabled={hasDraft} key={preset.id} aria-pressed={selectedId === preset.id} onClick={() => selectPreset(preset)}>
                  <PresetIcon name={`ratio-${preset.ratioLabel!.replace(':', '-')}`} />
                  <span className="crop-commerce-option-copy"><span>{preset.label} · {preset.ratioLabel}</span>
                    <span className="crop-commerce-dimensions">{preset.outputWidth}×{preset.outputHeight} px</span>
                  </span>
                </Button>
              ) : group.presets.map(preset => {
                const isFree = preset.id === FREE_CROP_PRESET.id;
                return <Button className="crop-preset-option" disabled={hasDraft} key={preset.id} aria-pressed={selectedId === preset.id} onClick={() => selectPreset(preset)}>
                  <PresetIcon name={isFree ? 'free' : `ratio-${preset.label.replace(':', '-')}`} />
                  <span>{isFree ? t.free : preset.label}</span>
                </Button>;
              })}
            </div></div>
          </div>
        </section>;
      })}
    </div>
    <footer className="crop-preset-footer">{outputInfo}<GenerateTaskButton label={busy ? t.busy : t.submit} className="crop-preset-submit" disabled={submitDisabled || busy || Boolean(draft)} aria-busy={busy} onClick={onSubmit} /></footer>
  </aside>;
}
