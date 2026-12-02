export const MAX_PROMPT_REFERENCE_IMAGES = 10;
export type PromptReferenceImage = { id: string; name: string; url: string; width: number; height: number };
export type PromptEntry = { id: string; name: string; content: string; pinned?: boolean; coverUrl?: string; category?: string; referenceImages?: PromptReferenceImage[] };
