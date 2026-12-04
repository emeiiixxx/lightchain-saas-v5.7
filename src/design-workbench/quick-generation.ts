import type { CanvasImage } from './useCanvas';

export const QUICK_GENERATION_REFERENCE_LIMIT = 9;
export const SEAMLESS_PATTERN_OUTPUT_COUNT = 4;
export type QuickGenerationKind = 'image' | 'seamless-pattern';
export const quickGenerationDraftKey = (image: CanvasImage) => `${image.quickGenerationKind === 'seamless-pattern' ? 'pattern' : 'generate'}:${image.id}`;

export function quickGenerationPlaceholderSize(ratio: string) {
  const [width, height] = ratio.split(':').map(Number);
  const aspect = width > 0 && height > 0 ? width / height : 1;
  return { width: Math.round(aspect >= 1 ? 2048 : 2048 * aspect), height: Math.round(aspect >= 1 ? 2048 / aspect : 2048) };
}

// A draft is a canvas anchor, never an input image. Keep a decodable blank
// source so it can use the canvas's existing persistence and undo lifecycle.
export function createQuickGenerationPlaceholder(name: string, ratio = '1:1', kind: QuickGenerationKind = 'image'): Omit<CanvasImage, 'x' | 'y'> {
  const size = quickGenerationPlaceholderSize(ratio);
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}"/>`)}`;
  return { id: crypto.randomUUID(), name, image, url: image.src, ...size, quickGenerationDraft: true, quickGenerationKind: kind };
}
