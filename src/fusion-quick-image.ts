import { fusionPosition, fusionReferences, type CanvasImage, type FusionSettings } from './canvas';
import type { MaterialWorkflow } from './material-workflow';

// The fusion canvas owns the graph; the video workspace owns the shared form.
export function fusionQuickImageWorkflow(editor: CanvasImage): MaterialWorkflow {
  const settings = editor.fusion!;
  return {
    id: editor.id, ...fusionPosition(editor), kind: 'quick',
    references: fusionReferences(settings).map(reference => ({ ...reference, kind: 'image' as const })),
    view: ['front'], grid: 4, prompt: settings.prompt,
    smartExpand: settings.smartExpand ?? false,
    ratio: settings.ratio, resolution: settings.resolution, count: settings.count ?? 1,
  };
}

export function fusionQuickImagePatch(patch: Partial<MaterialWorkflow>): Partial<FusionSettings> {
  return {
    ...(patch.prompt !== undefined ? { prompt: patch.prompt } : {}),
    ...(patch.references !== undefined ? { references: patch.references, reference: undefined } : {}),
    ...(patch.ratio !== undefined ? { ratio: patch.ratio } : {}),
    ...(patch.resolution !== undefined ? { resolution: patch.resolution } : {}),
    ...(patch.count !== undefined ? { count: patch.count } : {}),
    ...(patch.smartExpand !== undefined ? { smartExpand: patch.smartExpand } : {}),
  };
}
