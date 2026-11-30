import { boundsOf, canvasNodes, type CanvasImage } from './canvas';
import { FLOW_BRANCH_GAP, type FlowLayoutRect } from './canvas-connected-layout';

export type ImageOutput = { sourceId: string; sourceUrl: string; url: string; name: string; width?: number; height?: number };

function clearResultY(occupied: FlowLayoutRect[], { x, y, width, height }: FlowLayoutRect) {
  let collisions;
  while ((collisions = occupied.filter(item => x < item.x + item.width + 16 && x + width + 16 > item.x && y < item.y + item.height + 16 && y + height + 16 > item.y)).length) {
    y = Math.max(...collisions.map(item => item.y + item.height)) + FLOW_BRANCH_GAP;
  }
  return y;
}

export function appendFusionResults(current: CanvasImage[], editorId: string, slots: CanvasImage[]): CanvasImage[] {
  const occupied = canvasNodes(current);
  const siblings = current.filter(item => !item.nodeOnly && !item.sourceImageId && item.generatedByEditorId === editorId);
  // After a manual move, start from the editor's center again. Every existing
  // image still participates in collision detection, including the moved one.
  const appendAtBottom = siblings.length > 0 && siblings.every(item => !item.positionPinned);
  let nextY = appendAtBottom ? Math.max(...siblings.map(item => item.y + item.height)) + FLOW_BRANCH_GAP : undefined;
  const additions = slots.map(slot => {
    const placed = { ...slot, y: clearResultY(occupied, { ...slot, y: nextY ?? slot.y }) };
    occupied.push(placed);
    nextY = placed.y + placed.height + FLOW_BRANCH_GAP;
    return placed;
  });
  return [...current, ...additions];
}

export function createImageResults(current: CanvasImage[], outputs: ImageOutput[]): CanvasImage[] {
  const pairs = outputs.flatMap(output => {
    const source = current.find(item => item.id === output.sourceId && item.url === output.sourceUrl && !item.nodeOnly);
    return source ? [{ source, output }] : [];
  }).sort((a, b) => a.source.y - b.source.y || a.source.x - b.source.x);
  const bounds = boundsOf(pairs.map(pair => pair.source));
  if (!bounds) return [];
  const occupied = canvasNodes(current);
  const results: CanvasImage[] = [];
  const x = bounds.x + bounds.width + 80;
  for (const { source, output } of pairs) {
    const width = output.width ?? source.width, height = output.height ?? source.height;
    const y = clearResultY(occupied, { x, y: source.y + (source.height - height) / 2, width, height });
    // New image identity and exactly one direct-source edge; never inherit an
    // editor, its result edge, or the source's own upstream relationship.
    const result: CanvasImage = { id: crypto.randomUUID(), name: output.name, url: output.url, x, y, width, height, sourceImageId: source.id };
    results.push(result);
    occupied.push(result);
  }
  return results;
}
