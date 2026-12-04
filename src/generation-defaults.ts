import { isValidFusionCustomRatio } from './fusion-aspect-ratio';

export type GenerationFeature = 'design-quick' | 'design-local' | 'design-print' | 'fusion' | 'video-frames' | 'video-references';
export type GenerationParameters = {
  ratio: string; resolution: string; count: string;
  ratioMode?: 'custom'; customRatioInput?: { width: string; height: string };
  generationMode: 'fast' | 'professional'; duration: string; audio: 'auto' | 'mute';
};
export type GenerationPreference = { mode: 'last' | 'custom'; values: GenerationParameters };
type Preferences = Partial<Record<GenerationFeature, GenerationPreference>>;
type StoredDefaults = { version: 1; preferences: Preferences; last: Partial<Record<GenerationFeature, Partial<GenerationParameters>>> };

const key = 'lc-v57-generation-defaults:demo-account';
export const generationDefaultsEvent = 'lc-generation-defaults-change';
export const defaultImageRatios = ['auto', '2:3', '3:4', '4:5', '9:16', '1:1', '3:2', '4:3', '5:4', '16:9', '21:9'];
const features: GenerationFeature[] = ['design-quick', 'design-local', 'design-print', 'fusion', 'video-frames', 'video-references'];
let fallback: StoredDefaults = { version: 1, preferences: {}, last: {} };
let failedWrite: string | undefined;
let storedBeforeFailure: string | null | undefined;

function initialValues(feature: GenerationFeature): GenerationParameters {
  return { ratio: 'auto', resolution: feature.startsWith('video-') ? '768p' : '2K', count: '1', generationMode: 'fast', duration: '5s', audio: 'auto' };
}
function validValues(value: unknown, feature: GenerationFeature): Partial<GenerationParameters> {
  if (!value || typeof value !== 'object') return {};
  const candidate = value as Partial<GenerationParameters>;
  const result: Partial<GenerationParameters> = {};
  const customRatio = feature === 'fusion' && candidate.ratioMode === 'custom' && typeof candidate.ratio === 'string' && isValidFusionCustomRatio(candidate.ratio);
  if (typeof candidate.ratio === 'string' && (defaultImageRatios.includes(candidate.ratio) || customRatio)) {
    result.ratio = candidate.ratio;
    if (feature === 'fusion') result.ratioMode = customRatio ? 'custom' : undefined;
  }
  if (feature === 'fusion' && typeof candidate.customRatioInput?.width === 'string' && typeof candidate.customRatioInput.height === 'string') {
    result.customRatioInput = { width: candidate.customRatioInput.width, height: candidate.customRatioInput.height };
  }
  if (typeof candidate.resolution === 'string' && ['1K', '2K', '4K', '768p', '480p', '720p', '1080p'].includes(candidate.resolution)) result.resolution = candidate.resolution;
  if (typeof candidate.count === 'string' && ['1', '2', '3', '4'].includes(candidate.count)) result.count = candidate.count;
  if (candidate.generationMode === 'fast' || candidate.generationMode === 'professional') result.generationMode = candidate.generationMode;
  if (typeof candidate.duration === 'string' && /^([1-9]|[12][0-9]|30)s$/.test(candidate.duration)) result.duration = candidate.duration;
  if (candidate.audio === 'auto' || candidate.audio === 'mute') result.audio = candidate.audio;
  return result;
}
function read(): StoredDefaults {
  try {
    const raw = window.localStorage.getItem(key);
    if (failedWrite && raw === storedBeforeFailure) return fallback;
    if (!raw) return { version: 1, preferences: {}, last: {} };
    const value = JSON.parse(raw) as Partial<StoredDefaults>;
    if (value.version !== 1) return fallback;
    const preferences: Preferences = {}, last: StoredDefaults['last'] = {};
    for (const feature of features) {
      const preference = value.preferences?.[feature];
      if (preference) preferences[feature] = { mode: preference.mode === 'custom' ? 'custom' : 'last', values: { ...initialValues(feature), ...validValues(preference.values, feature) } };
      last[feature] = validValues(value.last?.[feature], feature);
    }
    fallback = { version: 1, preferences, last };
    failedWrite = undefined;
  } catch { /* Keep choices usable for this session when browser storage is unavailable. */ }
  return fallback;
}
function write(value: StoredDefaults) {
  fallback = value;
  try {
    storedBeforeFailure = window.localStorage.getItem(key);
    window.localStorage.setItem(key, JSON.stringify(value));
    failedWrite = undefined;
  } catch { failedWrite = JSON.stringify(value); }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(generationDefaultsEvent));
}
export function getGenerationPreference(feature: GenerationFeature): GenerationPreference {
  return read().preferences[feature] ?? { mode: 'last', values: initialValues(feature) };
}
export function saveGenerationPreference(feature: GenerationFeature, patch: Partial<GenerationPreference>) {
  const state = read();
  const previous = state.preferences[feature] ?? { mode: 'last', values: initialValues(feature) };
  write({ ...state, preferences: { ...state.preferences, [feature]: { ...previous, ...patch, values: { ...previous.values, ...validValues(patch.values, feature) } } } });
}
export function resetGenerationPreferences() {
  // Reset the policy, not the user's actual last-used configuration or existing drafts.
  write({ ...read(), preferences: {} });
}
export function resolveGenerationDefaults<T extends Partial<GenerationParameters>>(feature: GenerationFeature, original: T): T {
  const state = read(), preference = state.preferences[feature];
  const values = preference?.mode === 'custom' ? preference.values : state.last[feature];
  const result = { ...original };
  for (const field of Object.keys(original) as (keyof T & keyof GenerationParameters)[]) {
    if (values?.[field] !== undefined) Object.assign(result, { [field]: values[field] });
  }
  return result;
}
export function rememberGenerationParameters(feature: GenerationFeature, values: Partial<GenerationParameters>) {
  const state = read();
  write({ ...state, last: { ...state.last, [feature]: { ...state.last[feature], ...validValues(values, feature) } } });
}
export function subscribeGenerationDefaults(listener: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === key || event.key === null) listener(); };
  window.addEventListener(generationDefaultsEvent, listener);
  window.addEventListener('storage', storage);
  return () => { window.removeEventListener(generationDefaultsEvent, listener); window.removeEventListener('storage', storage); };
}
