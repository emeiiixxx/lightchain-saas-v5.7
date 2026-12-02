import { BadgeCounter } from './BadgeCounter';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { LibraryImage } from '../asset-library';
import type { CanvasImage } from '../canvas';
import type { Locale } from '../i18n';
import { MAX_PROMPT_REFERENCE_IMAGES, type PromptReferenceImage } from '../prompt-types';
import { readPromptCoverDataUrl } from '../prompt-cover-image';
import { usePresence } from '../usePresence';
import { AssetPicker } from './AssetPicker';
import { FullImageViewer } from './FullImageViewer';
import { ProgressiveImage } from './ProgressiveImage';
import { Button, Icon } from './ui';
import './prompt-reference-images.css';

const copy = {
  'zh-CN': { add: '参考图', remove: '移除', view: '查看大图', reading: '正在读取参考图', error: '参考图读取失败，请使用 20 MB 以内的 JPG、PNG 或 WebP 图片' },
  en: { add: 'Reference', remove: 'Remove', view: 'View image', reading: 'Reading reference image', error: 'Could not read the reference. Use a JPG, PNG or WebP image up to 20 MB.' },
  ja: { add: '参照画像', remove: '削除', view: '画像を拡大', reading: '参照画像を読み込み中', error: '参照画像を読み込めませんでした。20 MB 以下の JPG・PNG・WebP 画像を選択してください。' },
};

type Props = {
  images?: PromptReferenceImage[];
  locale: Locale;
  uploads?: LibraryImage[];
  onUpload?: (image: LibraryImage) => void;
  onChange?: (images: PromptReferenceImage[]) => void;
  onBusy?: (busy: boolean) => void;
  onNotify?: (message: string, type: 'error') => void;
  disabled?: boolean;
};

// References belong to the prompt draft. Applying a prompt remains a separate flow.
export function PromptReferenceImages({ images: storedImages = [], locale, uploads = [], onUpload, onChange, onBusy, onNotify, disabled = false }: Props) {
  const images = storedImages.slice(0, MAX_PROMPT_REFERENCE_IMAGES);
  const t = copy[locale];
  const limitMessage = locale === 'en' ? 'When creating or editing a prompt, you can add up to 10 reference images.' : locale === 'ja' ? 'プロンプトの新規作成・編集時に追加できる参照画像は最大10枚です。' : '提示词库新增或编辑时，最多添加10张参考图';
  const [pickerOpen, setPickerOpen] = useState(false);
  const picker = usePresence(pickerOpen ? true : null);
  const [preview, setPreview] = useState<PromptReferenceImage | null>(null);
  const viewer = usePresence(preview);
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const reading = useRef(false);
  const currentImages = useRef(images); currentImages.current = images;
  const busyCallback = useRef(onBusy); busyCallback.current = onBusy;
  useEffect(() => () => { request.current++; reading.current = false; busyCallback.current?.(false); }, []);

  const closePicker = () => {
    request.current++;
    reading.current = false;
    setBusy(false);
    onBusy?.(false);
    setPickerOpen(false);
  };
  const addImages = async (selectedImages: Omit<CanvasImage, 'x' | 'y'>[]) => {
    if (!onChange || !selectedImages.length || disabled || reading.current) return;
    if (currentImages.current.length + selectedImages.length > MAX_PROMPT_REFERENCE_IMAGES) { onNotify?.(limitMessage, 'error'); return; }
    const id = ++request.current;
    reading.current = true;
    setBusy(true);
    onBusy?.(true);
    try {
      const references = await Promise.all(selectedImages.map(async image => {
        const url = await readPromptCoverDataUrl(image.url);
        if (!/^data:image\/(png|jpeg|webp);base64,/.test(url)) throw new Error('invalid_reference_image');
        return { id: crypto.randomUUID(), name: image.name, url, width: image.width, height: image.height };
      }));
      if (request.current !== id) return;
      if (currentImages.current.length + references.length > MAX_PROMPT_REFERENCE_IMAGES) { onNotify?.(limitMessage, 'error'); return; }
      onChange([...currentImages.current, ...references]);
      setPickerOpen(false);
    } catch {
      if (request.current === id) onNotify?.(t.error, 'error');
    } finally {
      if (request.current === id) { reading.current = false; setBusy(false); onBusy?.(false); }
    }
  };

  if (!onChange && !images.length) return null;
  return <>
    <div className={`prompt-reference-images${onChange ? ' prompt-reference-images--editable' : ''}`} role="group" aria-label={t.add} aria-busy={busy}>
      {images.map((image, index) => <div className="prompt-reference-tile" key={image.id}>
        <button type="button" className="prompt-reference-preview" aria-label={`${t.view} · ${index + 1}`} disabled={busy || disabled} onClick={() => setPreview(image)}>
          <ProgressiveImage src={image.url} alt={image.name} width={64} height={64} fit="cover" />
        </button>
        <BadgeCounter size="m" className="prompt-reference-number" aria-hidden="true" value={index + 1}/>
        {onChange && <Button className="prompt-reference-remove" showTooltip={false} size="xs" variant="tonal" title={t.remove} aria-label={`${t.remove} · ${index + 1}`} disabled={busy || disabled} onClick={() => onChange(images.filter((_, i) => i !== index))}><Icon name="close" size={12} /></Button>}
      </div>)}
      {onChange && images.length < MAX_PROMPT_REFERENCE_IMAGES && <button type="button" className="prompt-reference-add" disabled={busy || disabled} onClick={() => setPickerOpen(true)}><Icon name="promptSaveAdd" size={24} /><span>{t.add}</span></button>}
    </div>
    {busy && <span className="prompt-reference-status" role="status">{t.reading}</span>}
    {picker.value && onUpload && createPortal(<AssetPicker locale={locale} phase={picker.phase} mediaKind="image" maxCount={Math.max(0, MAX_PROMPT_REFERENCE_IMAGES - images.length)} limitMessage={limitMessage} uploads={uploads} onUpload={onUpload} onConfirm={image => { void addImages([image]); }} onConfirmBatch={selectedImages => { void addImages(selectedImages); }} onClose={closePicker} />, document.body)}
    {viewer.value && createPortal(<FullImageViewer image={{ ...viewer.value, x: 0, y: 0 }} locale={locale} phase={viewer.phase} onClose={() => setPreview(null)} />, document.body)}
  </>;
}
