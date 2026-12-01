import { commerceCropPresets } from './commerce-crop-presets';
import type { Locale } from './i18n';

export type CropPreset = {
  id: string; label: string; ratio: number | null; outputWidth?: number; outputHeight?: number;
  kind?: 'commerce'; ratioLabel?: string; outputMimeType?: 'image/png' | 'image/jpeg'; maxOutputBytes?: number;
};
export type CustomCropPreset = CropPreset & { outputWidth: number; outputHeight: number };

export const FREE_CROP_PRESET: CropPreset = { id: 'free', label: '自由', ratio: null };
export const MAX_CUSTOM_CROP_PRESETS = 20;
export const MIN_CUSTOM_CROP_PRESET_EDGE = 100;
// Custom presets also validate the crop encoder's total-pixel limit before saving.
export const DEMO_MAX_CUSTOM_CROP_PRESET_EDGE = 10000;
export const CROP_PRESETS_STORAGE_KEY = 'lc-v57-crop-presets';
export const CROP_PRESETS_CHANGED_EVENT = 'lc-v57-crop-presets-changed';
const LAST_CROP_PRESET_KEY = 'lc-v57-last-crop-preset';

function ratioGroup(id: 'general' | 'social' | 'video' | 'website', ratios: string[]) {
  const presets = ratios.map((ratio): CropPreset => {
    if (ratio === 'free') return FREE_CROP_PRESET;
    const [width, height] = ratio.split(':').map(Number);
    return { id: `${id}:${ratio}`, label: ratio, ratio: width / height };
  });
  return { id, presets };
}

export function cropPresetGroups(locale: Locale) {
  return [
    ratioGroup('general', ['free', '1:1', '3:4', '2:3', '9:16', '4:3', '3:2', '16:9']),
    { id: 'commerce' as const, presets: commerceCropPresets(locale) },
    ratioGroup('social', ['3:4', '4:5']),
    ratioGroup('video', ['9:16', '16:9']),
    ratioGroup('website', ['21:9']),
  ];
}

export function readLastCropPreset(locale: Locale): CropPreset {
  try {
    const id = localStorage.getItem(LAST_CROP_PRESET_KEY);
    if (!id || id === FREE_CROP_PRESET.id) return FREE_CROP_PRESET;
    const presets = id.startsWith('custom:') ? readCustomCropPresets() : cropPresetGroups(locale).flatMap(group => group.presets);
    return presets.find(preset => preset.id === id) ?? FREE_CROP_PRESET;
  } catch { return FREE_CROP_PRESET; }
}

export function rememberCropPreset(id: string) {
  try { localStorage.setItem(LAST_CROP_PRESET_KEY, id); }
  catch { /* The current selection still works without storage. */ }
}

export function customCropPreset(id: string, width: number, height: number): CustomCropPreset {
  return { id, label: `${width}*${height}`, ratio: width / height, outputWidth: width, outputHeight: height };
}

export function readCustomCropPresets(): CustomCropPreset[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CROP_PRESETS_STORAGE_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    const ids = new Set<string>();
    return saved.flatMap(value => {
      if (!value || typeof value !== 'object') return [];
      const { id, outputWidth: width, outputHeight: height } = value;
      if (typeof id !== 'string' || !id.startsWith('custom:') || ids.has(id)
        || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) return [];
      ids.add(id);
      return [customCropPreset(id, width, height)];
    });
  } catch { return []; }
}

export function saveCustomCropPresets(presets: CustomCropPreset[], source: string): void {
  try {
    localStorage.setItem(CROP_PRESETS_STORAGE_KEY, JSON.stringify(presets));
    window.dispatchEvent(new CustomEvent(CROP_PRESETS_CHANGED_EVENT, { detail: { source } }));
  } catch { /* Keep the current editor's presets available when local storage is full. */ }
}
