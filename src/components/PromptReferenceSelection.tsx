import { BadgeCounter } from './BadgeCounter';
import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Locale } from '../i18n';
import { MAX_PROMPT_REFERENCE_IMAGES, type PromptReferenceImage } from '../prompt-types';
import { copyPromptReferences } from '../prompt-reference-application';
import { usePresence } from '../usePresence';
import { ProgressiveImage } from './ProgressiveImage';
import { Button, Dialog, Icon } from './ui';
import '../asset-picker.css';
import './prompt-reference-images.css';
import './prompt-reference-selection.css';

const copy = {
  'zh-CN': { title: '选择要填入的参考图', hint: (limit: number) => `当前功能最多支持 ${limit} 张参考图，请选择要填入的图片。`, selected: '已选择', image: '参考图', cancel: '取消', confirm: '确认并应用', close: '关闭' },
  en: { title: 'Choose reference images', hint: (limit: number) => `This feature supports up to ${limit} reference images. Choose the images to apply.`, selected: 'Selected', image: 'Reference', cancel: 'Cancel', confirm: 'Confirm and apply', close: 'Close' },
  ja: { title: '適用する参照画像を選択', hint: (limit: number) => `この機能の参照画像は最大 ${limit} 枚です。適用する画像を選択してください。`, selected: '選択済み', image: '参照画像', cancel: 'キャンセル', confirm: '選択して適用', close: '閉じる' },
};

type SelectionRequest = {
  id: string;
  images: PromptReferenceImage[];
  capacity: number;
  preserveExisting: boolean;
  onConfirm: (images: PromptReferenceImage[]) => void;
};

// Delay the entire application until selection is confirmed. Cancel only closes
// this dialog; it never updates the target input or the saved library record.
export function usePromptReferenceSelection(locale: Locale, limit: number, preserveExisting = false) {
  const [pending, setPending] = useState<SelectionRequest | null>(null);
  const active = useRef<SelectionRequest | null>(null);
  const shown = usePresence(pending);
  const capacity = Math.max(0, Math.floor(limit));
  const cancel = () => { active.current = null; setPending(null); };
  const selectReferences = (images: PromptReferenceImage[] | undefined, onConfirm: SelectionRequest['onConfirm'], options?: { limit: number; preserveExisting: boolean }) => {
    const requestCapacity = options ? Math.max(0, Math.floor(options.limit)) : capacity;
    const references = (images ?? []).slice(0, MAX_PROMPT_REFERENCE_IMAGES);
    if (!requestCapacity || references.length <= requestCapacity) {
      onConfirm(copyPromptReferences(requestCapacity ? references : []));
      return;
    }
    const request = { id: crypto.randomUUID(), images: references.map(image => ({ ...image })), capacity: requestCapacity, preserveExisting: options?.preserveExisting ?? preserveExisting, onConfirm };
    active.current = request;
    setPending(request);
  };
  const referenceSelection = shown.value && createPortal(<PromptReferenceSelection
    key={shown.value.id} images={shown.value.images.slice(0, MAX_PROMPT_REFERENCE_IMAGES)} locale={locale} limit={shown.value.capacity} preserveExisting={shown.value.preserveExisting} phase={shown.phase} onCancel={cancel}
    onConfirm={indexes => {
      const request = active.current;
      if (!request || request.id !== shown.value?.id) return;
      // Use the original library order, regardless of the order of checkbox clicks.
      const selected = request.images.slice(0, MAX_PROMPT_REFERENCE_IMAGES).filter((_, index) => indexes.includes(index));
      if (!selected.length || selected.length > request.capacity) return;
      cancel();
      request.onConfirm(copyPromptReferences(selected));
    }} />, document.body);
  return { selectReferences, referenceSelection };
}

function PromptReferenceSelection({ images, locale, limit, preserveExisting, phase, onCancel, onConfirm }: {
  images: PromptReferenceImage[]; locale: Locale; limit: number; preserveExisting: boolean; phase: 'enter' | 'exit';
  onCancel: () => void; onConfirm: (indexes: number[]) => void;
}) {
  const t = copy[locale];
  const hint = preserveExisting
    ? locale === 'en' ? `Existing images will be kept. Choose up to ${limit} more reference images.`
      : locale === 'ja' ? `既存の画像は保持されます。追加する参照画像を最大 ${limit} 枚選択してください。`
        : `已有图片将保留，还可填入 ${limit} 张参考图，请选择要填入的图片。`
    : t.hint(limit);
  const [selected, setSelected] = useState<number[]>([]);
  const titleId = useId(), hintId = useId();
  return <Dialog title={t.title} closeLabel={t.close} phase={phase} onClose={onCancel} isolateEvents
    className="prompt-reference-selection" labelledBy={titleId}
    header={<header className="prompt-reference-selection-header"><h2 id={titleId}>{t.title}</h2><Button aria-label={t.close} onClick={onCancel}><Icon name="close" /></Button></header>}>
    <p className="prompt-reference-selection-hint" id={hintId}>{hint}</p>
    <div className="asset-grid prompt-reference-selection-grid" role="group" aria-label={t.title} aria-describedby={hintId}>
      {images.map((image, index) => {
        const checked = selected.includes(index);
        return <button key={index} type="button" className="asset-card asset-card--multiple" aria-label={`${t.image} ${index + 1} · ${image.name}`} aria-pressed={checked}
          disabled={!checked && selected.length >= limit}
          onClick={() => setSelected(previous => previous.includes(index) ? previous.filter(value => value !== index) : previous.length < limit ? [...previous, index] : previous)}>
          <ProgressiveImage src={image.url} alt="" fit="contain" />
          <span className="asset-checkbox" aria-hidden="true"><Icon name="selectionCheck" size={24} /></span>
          <BadgeCounter size="m" className="prompt-reference-number" aria-hidden="true" value={index + 1}/>
        </button>;
      })}
    </div>
    <footer className="asset-footer"><div className="asset-counter" role="status"><span>{t.selected}</span><strong>{selected.length} / {limit}</strong></div>
      <Button variant="secondary" size="m" onClick={onCancel}>{t.cancel}</Button>
      <Button variant="primary" size="m" disabled={!selected.length || selected.length > limit} onClick={() => onConfirm(selected)}>{t.confirm}</Button>
    </footer>
  </Dialog>;
}
