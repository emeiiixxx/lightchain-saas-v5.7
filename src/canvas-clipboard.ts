import { batchMainImages, isMultiInputWorkflow, isReferenceOnlyFusion, workflowHeight, workflowWidth, fusionPosition, fusionReferences, type CanvasImage, type FusionReference } from './canvas';
import { createCopyFilenameAllocator, type CopyFilenameSource } from './canvas-copy-filename';

type CopyOptions = { preserveSelectedInputs?: boolean; existing?: ReadonlyArray<CopyFilenameSource> };

// Snapshot visible vertices independently, including legacy image/editor pairs.
// Relationships in this snapshot use snapshot IDs (editor IDs end in :fusion).
// Keep only edges whose two endpoints are copied; never attach to the originals.
// Node-owned thumbnails survive copies. Canvas input connections survive only
// when their endpoints are copied together under the existing selection rules.
export function copyCanvasSelection(items: CanvasImage[], selected: string[], options?: CopyOptions): CanvasImage[] {
  const ids = new Set(selected);
  const imageIds = new Set(items.filter(item => !item.nodeOnly && !item.generation && ids.has(item.id)).map(item => item.id));
  const editorIds = new Set(items.filter(item => item.fusion && ids.has(`${item.id}:fusion`)).map(item => item.id));
  return items.flatMap(item => {
    const copies: CanvasImage[] = [];
    if (imageIds.has(item.id)) {
      // Cutout provenance wins over inherited legacy generation metadata, even
      // when its source is outside the selection. Do not resurrect a stale edge.
      const sourceImageId = item.sourceImageId && imageIds.has(item.sourceImageId) ? item.sourceImageId : undefined;
      const generatedByEditorId = item.sourceImageId == null && item.generatedByEditorId && editorIds.has(item.generatedByEditorId)
        ? `${item.generatedByEditorId}:fusion` : undefined;
      copies.push({ id: item.id, name: item.name, url: item.url, x: item.x, y: item.y, width: item.width, height: item.height,
        naturalWidth: item.naturalWidth, naturalHeight: item.naturalHeight, referencePendingDimensions: item.referencePendingDimensions,
        generatedFile: item.generatedFile ? { ...item.generatedFile } : undefined,
        sourceImageId, generatedByEditorId, generatedFromReferenceId: item.generatedFromReferenceId && imageIds.has(item.generatedFromReferenceId) ? item.generatedFromReferenceId : undefined });
    }
    if (item.fusion && editorIds.has(item.id)) {
      const position = { ...fusionPosition(item) };
      const sourceId = item.editorSourceId ?? (!item.nodeOnly ? item.id : undefined);
      copies.push({
        id: `${item.id}:fusion`, name: '', url: '', ...position,
        width: workflowWidth(item.fusion), height: workflowHeight(item.fusion), nodeOnly: true,
        editorSourceId: !isMultiInputWorkflow(item.fusion) && sourceId && imageIds.has(sourceId) ? sourceId : undefined,
        fusion: {
          kind: item.fusion.kind, position, prompt: item.fusion.prompt, ratio: item.fusion.ratio, ratioMode: item.fusion.ratioMode, resolution: item.fusion.resolution,
          customRatioInput: item.fusion.customRatioInput ? { ...item.fusion.customRatioInput } : undefined,
          batchFlat: item.fusion.batchFlat, flatRegion: item.fusion.flatRegion, flatFace: item.fusion.flatFace, grid: item.fusion.grid,
          count: item.fusion.count, smartExpand: item.fusion.smartExpand,
          mainImage: item.fusion.mainImage ? { ...item.fusion.mainImage, id: crypto.randomUUID(), sourceImageId: undefined, thumbnailOnly: true } : undefined,
          drawingGuide: item.fusion.mainImage || sourceId && imageIds.has(sourceId) ? item.fusion.drawingGuide : undefined,
          mainImages: item.fusion.kind === 'batch' ? batchMainImages(item.fusion)
            .filter(reference => reference.thumbnailOnly || options?.preserveSelectedInputs && imageIds.has(reference.sourceImageId ?? reference.id))
            .map(reference => ({ ...reference, id: reference.thumbnailOnly ? crypto.randomUUID() : reference.id })) : undefined,
          references: isMultiInputWorkflow(item.fusion) && !isReferenceOnlyFusion(item.fusion) && item.fusion.kind !== 'batch' && item.fusion.kind !== 'gridSplit' && item.fusion.kind !== 'quick'
            ? fusionReferences(item.fusion).filter(reference => reference.thumbnailOnly || options?.preserveSelectedInputs && imageIds.has(reference.sourceImageId ?? reference.id))
              .map(reference => ({ ...reference, id: reference.thumbnailOnly ? crypto.randomUUID() : reference.id }))
            : fusionReferences(item.fusion).map(reference => ({ ...reference,
            id: reference.sourceImageId && imageIds.has(reference.sourceImageId) ? reference.id : crypto.randomUUID(),
            sourceImageId: reference.sourceImageId && imageIds.has(reference.sourceImageId) ? reference.sourceImageId : undefined,
            thumbnailOnly: reference.sourceImageId && imageIds.has(reference.sourceImageId) ? reference.thumbnailOnly : true })),
          directedPoints: item.fusion.directedPoints?.map(point => ({ ...point, reference: { ...point.reference,
            id: point.reference.sourceImageId && imageIds.has(point.reference.sourceImageId) ? point.reference.id : crypto.randomUUID(),
            sourceImageId: point.reference.sourceImageId && imageIds.has(point.reference.sourceImageId) ? point.reference.sourceImageId : undefined } })),
        },
      });
    }
    return copies;
  });
}

export function pasteCanvasSelection(items: CanvasImage[], dx: number, dy: number, options?: CopyOptions): CanvasImage[] {
  items = items.filter(item => !item.generation);
  // Allocate all IDs first so forward edges, branches and repeated pastes map
  // exclusively to this batch, regardless of the order of snapshot records.
  const newIds = new Map(items.map(item => [item.id, crypto.randomUUID()]));
  const imageIds = new Set(items.filter(item => !item.nodeOnly).map(item => item.id));
  const editorIds = new Set(items.filter(item => item.fusion).map(item => item.id));
  const nextFilename = createCopyFilenameAllocator(options?.existing ?? items);
  const names = new Map(items.filter(item => !item.nodeOnly).map(item => [item.id, nextFilename(item)]));
  const remapImage = (id?: string) => id && imageIds.has(id) ? newIds.get(id) : undefined;
  const remapEditor = (id?: string) => id && editorIds.has(id) ? newIds.get(id) : undefined;
  return items.map(item => {
    const position = { x: item.x + dx, y: item.y + dy };
    return {
      ...item, id: newIds.get(item.id)!, name: names.get(item.id) ?? item.name, ...position, positionPinned: undefined,
      projectCover: undefined, coverOrder: undefined,
      generatedTaskId: undefined, generation: undefined,
      editorSourceId: isMultiInputWorkflow(item.fusion) ? undefined : remapImage(item.editorSourceId),
      sourceImageId: remapImage(item.sourceImageId),
      generatedFromReferenceId: remapImage(item.generatedFromReferenceId),
      generatedByEditorId: item.sourceImageId == null ? remapEditor(item.generatedByEditorId) : undefined,
      fusion: item.fusion ? {
        ...item.fusion, position, positionPinned: undefined, reference: undefined,
        mainImage: item.fusion.mainImage ? { ...item.fusion.mainImage, id: crypto.randomUUID(), sourceImageId: undefined, thumbnailOnly: true } : undefined,
        mainImages: item.fusion.kind === 'batch' ? batchMainImages(item.fusion).flatMap<FusionReference>(reference => {
            if (reference.thumbnailOnly) return [{ ...reference, id: crypto.randomUUID(), sourceImageId: undefined }];
            if (!options?.preserveSelectedInputs) return [];
            const originalId = reference.sourceImageId ?? reference.id;
            const sourceImageId = remapImage(originalId);
            return sourceImageId ? [{ ...reference, name: names.get(originalId) ?? reference.name, id: sourceImageId, sourceImageId }] : [];
          }) : undefined,
        references: fusionReferences(item.fusion).filter(reference => reference.thumbnailOnly || !isMultiInputWorkflow(item.fusion)
          || isReferenceOnlyFusion(item.fusion) || item.fusion!.kind === 'batch' || item.fusion!.kind === 'gridSplit' || item.fusion!.kind === 'quick' || options?.preserveSelectedInputs).map(reference => {
          const originalId = reference.sourceImageId ?? (isMultiInputWorkflow(item.fusion) && !isReferenceOnlyFusion(item.fusion) ? reference.id : undefined);
          const sourceImageId = remapImage(originalId);
          return { ...reference, name: originalId ? names.get(originalId) ?? reference.name : reference.name, id: sourceImageId ?? crypto.randomUUID(), sourceImageId,
            thumbnailOnly: sourceImageId ? reference.thumbnailOnly : true };
        }),
        directedPoints: item.fusion.directedPoints?.map(point => ({ ...point, id: crypto.randomUUID(), reference: { ...point.reference,
          id: crypto.randomUUID(), sourceImageId: remapImage(point.reference.sourceImageId),
            name: point.reference.sourceImageId ? names.get(point.reference.sourceImageId) ?? point.reference.name : point.reference.name } })),
      } : undefined,
    };
  });
}
