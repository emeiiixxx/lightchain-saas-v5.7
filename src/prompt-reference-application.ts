import type { PromptReferenceImage } from './prompt-types';

// Keep library order and data intact; each application owns its reference IDs.
export function copyPromptReferences(images: readonly PromptReferenceImage[]): PromptReferenceImage[] {
  return images.map(image => ({ ...image, id: crypto.randomUUID() }));
}

// Retain complete objects so canvas bindings, IDs and drawing guides survive.
// A separate main-image slot is preserved by its owner, outside this list.
export function applyPromptReferences<T extends { id: string }>(
  existing: readonly T[], incoming: readonly T[], mode: 'replace' | 'append',
  { keepFirst = true, canvasFirst = false } = {},
): T[] {
  const retained = mode === 'append' ? existing : keepFirst ? existing.slice(0, 1) : [];
  return [...retained, ...incoming.map((image, index) => ({
    ...image, sourceImageId: undefined,
    thumbnailOnly: !(canvasFirst && !retained.length && index === 0),
  }))];
}
