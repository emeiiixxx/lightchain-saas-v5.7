import { readPromptCoverDataUrl } from './prompt-cover-image';
import { MAX_PROMPT_REFERENCE_IMAGES, type PromptReferenceImage } from './prompt-types';
import type { Locale } from './i18n';

export type PromptReferenceSource = { name: string; url: string; width?: number; height?: number; naturalWidth?: number; naturalHeight?: number };

export function promptReferenceSaveError(locale: Locale): string {
  return locale === 'en' ? 'Could not save reference images. Please try again (up to 10 images).' : locale === 'ja' ? '参照画像を保存できませんでした。再試行してください（最大10枚）。' : '参考图保存失败，请重试（最多10张）';
}

// Persist image bytes rather than temporary canvas URLs or source-node links.
export async function preparePromptReferences(images: readonly PromptReferenceSource[]): Promise<PromptReferenceImage[]> {
  if (images.length > MAX_PROMPT_REFERENCE_IMAGES) throw new Error('prompt_reference_limit');
  return Promise.all(images.map(async image => {
    const url = await readPromptCoverDataUrl(image.url);
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(url)) throw new Error('invalid_reference_image');
    let width = image.naturalWidth ?? image.width, height = image.naturalHeight ?? image.height;
    if (!width || !height || !Number.isFinite(width) || !Number.isFinite(height) || width < 0 || height < 0) {
      const decoded = new Image();
      decoded.src = url;
      await decoded.decode();
      width = decoded.naturalWidth; height = decoded.naturalHeight;
    }
    if (!width || !height) throw new Error('invalid_reference_dimensions');
    return { id: crypto.randomUUID(), name: image.name, url, width, height };
  }));
}
