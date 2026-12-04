import type { PromptReferenceImage } from './prompt-types';

// Keep library order and data intact; each application owns its reference IDs.
export function copyPromptReferences(images: readonly PromptReferenceImage[]): PromptReferenceImage[] {
  return images.map(image => ({ ...image, id: crypto.randomUUID() }));
}

// Text-only prompts and append keep existing bindings intact.
// A prompt with references replaces the whole reference list in replace mode.
// Flow scene normalization creates canvas images and links for incoming references.
export function applyPromptReferences<T extends { id: string }>(
  existing: readonly T[], incoming: readonly T[], mode: 'replace' | 'append',
): T[] {
  const retained = mode === 'append' || incoming.length === 0 ? existing : [];
  return [...retained, ...incoming.map(image => ({
    ...image, sourceImageId: undefined, thumbnailOnly: false,
  }))];
}
