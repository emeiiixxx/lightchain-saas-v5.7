export const patternStyles = [
  { id: 'vintage-floral', name: '复古碎花' },
  { id: 'color-block', name: '几何拼色' },
  { id: 'diagonal-stripe', name: '斜纹条纹' },
  { id: 'polka-dot', name: '经典波点' },
  { id: 'seigaiha', name: '日式水波' },
  { id: 'woven-plaid', name: '织物格纹' },
  { id: 'tropical-leaf', name: '热带叶影' },
  { id: 'paisley', name: '佩斯利纹' },
  { id: 'abstract-brush', name: '抽象笔触' },
  { id: 'leopard', name: '豹纹肌理' },
].map(style => ({ ...style, preview: `/assets/design-workbench/pattern-styles/${style.id}.svg` }));

export function getPatternStyle(id?: string) {
  return patternStyles.find(style => style.id === id);
}

// Local result fixture only; an omitted style stays omitted in the draft and task.
export function patternDemoPreview(id?: string) {
  return getPatternStyle(id)?.preview ?? '/assets/design-workbench/pattern-styles/text-only.svg';
}
