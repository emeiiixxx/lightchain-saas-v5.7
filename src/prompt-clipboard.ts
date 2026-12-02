import { MAX_PROMPT_REFERENCE_IMAGES, type PromptReferenceImage } from './prompt-types';

type PromptClipboard = { version: 1; content: string; referenceImages: PromptReferenceImage[] };
const marker = 'data-lightchain-prompt';
const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function copyPromptToClipboard(content: string, images: readonly PromptReferenceImage[] = []): Promise<void> {
  if (!images.length) { await navigator.clipboard.writeText(content); return; }
  const payload: PromptClipboard = { version: 1, content, referenceImages: images.slice(0, MAX_PROMPT_REFERENCE_IMAGES) };
  // The payload travels with the clipboard across the parent canvas and iframe.
  // Plain-text destinations still receive only the prompt text.
  const html = `<div ${marker}="${escapeHtml(encodeURIComponent(JSON.stringify(payload)))}">${escapeHtml(content)}</div>`;
  await navigator.clipboard.write([new ClipboardItem({
    'text/plain': new Blob([content], { type: 'text/plain' }),
    'text/html': new Blob([html], { type: 'text/html' }),
  })]);
}

export function readPromptClipboard(data: DataTransfer): PromptClipboard | null {
  const html = data.getData('text/html');
  if (!html.includes(marker)) return null;
  try {
    const encoded = new DOMParser().parseFromString(html, 'text/html').querySelector(`[${marker}]`)?.getAttribute(marker);
    if (!encoded) return null;
    const value = JSON.parse(decodeURIComponent(encoded));
    if (value?.version !== 1 || typeof value.content !== 'string' || value.content !== data.getData('text/plain')
      || !Array.isArray(value.referenceImages) || !value.referenceImages.length || value.referenceImages.length > MAX_PROMPT_REFERENCE_IMAGES) return null;
    const referenceImages: PromptReferenceImage[] = value.referenceImages.map((image: PromptReferenceImage) => {
      if (!image || typeof image.id !== 'string' || typeof image.name !== 'string'
        || typeof image.url !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(image.url)
        || !Number.isFinite(image.width) || image.width <= 0 || !Number.isFinite(image.height) || image.height <= 0) throw new Error('Invalid reference');
      return { id: image.id, name: image.name, url: image.url, width: image.width, height: image.height };
    });
    return { version: 1, content: value.content, referenceImages };
  } catch { return null; }
}
