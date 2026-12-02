import { useRef, type ClipboardEvent } from 'react';
import type { Locale } from '../i18n';
import type { PromptReferenceImage } from '../prompt-types';
import { readPromptClipboard } from '../prompt-clipboard';
import { usePromptReferenceSelection } from './PromptReferenceSelection';
import { notify as defaultNotify } from './Toast';

type Options = {
  locale: Locale; value: string; referenceLimit: number; referenceCount: number; maxLength?: number;
  onApply: (text: string, images: PromptReferenceImage[]) => void;
  onNotify?: (message: string, tone: 'error') => void;
};

export function usePromptClipboardPaste(options: Options) {
  const latest = useRef(options); latest.current = options;
  const { selectReferences, referenceSelection } = usePromptReferenceSelection(options.locale, options.referenceLimit);
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>): boolean => {
    const payload = readPromptClipboard(event.clipboardData);
    if (!payload) return false;
    event.preventDefault(); event.stopPropagation();
    const current = latest.current;
    const notify = current.onNotify ?? defaultNotify;
    const field = event.currentTarget;
    const start = field.selectionStart, end = field.selectionEnd;
    const next = current.value.slice(0, start) + payload.content + current.value.slice(end);
    if (next.length > (current.maxLength ?? Infinity)) {
      notify(current.locale === 'en' ? 'The pasted prompt exceeds the character limit.' : current.locale === 'ja' ? '貼り付けると文字数の上限を超えます。' : '粘贴后超过字数上限，请先精简内容', 'error');
      return true;
    }
    const capacity = Math.max(0, current.referenceLimit - current.referenceCount);
    if (!capacity) {
      notify(current.locale === 'en' ? 'Reference slots are full. Remove an image before pasting.' : current.locale === 'ja' ? '参照画像の上限です。画像を削除してから貼り付けてください。' : '参考图数量已满，请先移除图片再粘贴', 'error');
      return true;
    }
    selectReferences(payload.referenceImages, images => {
      const active = latest.current;
      if (active.value !== current.value || images.length + active.referenceCount > active.referenceLimit) {
        notify(active.locale === 'en' ? 'The input changed. Please paste again.' : active.locale === 'ja' ? '入力内容が変更されました。もう一度貼り付けてください。' : '输入内容已变化，请重新粘贴', 'error');
        return;
      }
      active.onApply(next, images);
      requestAnimationFrame(() => { if (field.isConnected) field.setSelectionRange(start + payload.content.length, start + payload.content.length); });
    }, { limit: capacity, preserveExisting: current.referenceCount > 0 });
    return true;
  };
  return { onPaste, referenceSelection };
}
