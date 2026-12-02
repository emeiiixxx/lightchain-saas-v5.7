import type { PromptEntry } from './prompt-types';

export const characterOutfitLegacyContent = '将图1中人物的服装替换为图2中的服装。完整还原图2服装的款式、颜色、材质、图案、logo位置和细节，不要自行添加或删减元素。图1人物的脸、发型、身材、姿势、表情，以及背景、光线、构图全部保持不变。衣服根据图1人物的姿势自然穿着，褶皱和光影匹配图1的光源，真实自然，无拼贴感。';

export const characterOutfitPreset: PromptEntry = {
  id: 'v57-character-outfit-change',
  name: '角色换装',
  category: 'all',
  content: '将图2中人物的服装替换为图1中的服装。完整还原图1服装的款式、颜色、材质、图案、logo位置和细节，不要自行添加或删减元素。图2人物的脸、发型、身材、姿势、表情，以及背景、光线、构图全部保持不变。衣服根据图2人物的姿势自然穿着，褶皱和光影匹配图2的光源，真实自然，无拼贴感。',
};

export const characterOutfitMedia = {
  coverPath: 'assets/prompt-character-outfit-v57/cover.jpg',
  references: [
    { id: 'v57-character-outfit-garment', name: 'ChatGPT 图像 2026年11月16日 12_59_47.png', path: 'assets/prompt-character-outfit-v57/garment.png', width: 1024, height: 1536 },
    { id: 'v57-character-outfit-person', name: '生成图片6.png', path: 'assets/prompt-character-outfit-v57/person.png', width: 1144, height: 2034 },
  ],
};
