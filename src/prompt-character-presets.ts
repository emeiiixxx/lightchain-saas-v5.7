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

export const fixedModelScenePreset: PromptEntry = {
  id: 'v57-fixed-model-scene-outfit',
  name: '固定模特场景换装',
  category: 'all',
  content: '以人物场景参考图为底图，让其中的模特穿上本次上传的服装图中的服装。仅替换对应的穿着部分：上装替换上装，下装替换下装，连衣裙或套装替换对应的整套穿着，保留其他未涉及的单品。严格还原服装图中的版型、颜色、面料纹理、图案、印花、标识位置、领口、袖型、门襟及装饰细节，不混入模特原有服装的款式特征。保持人物场景图中的模特面部特征、发型、身材比例、姿势、表情和肤色不变，同时保持背景、光线、拍摄角度、构图及画幅比例不变。根据模特姿势自然调整服装贴合、褶皱、遮挡及阴影，呈现真实的商业摄影质感。不要新增人物、配饰、文字或水印。',
};

// Store only the reusable model/scene. Each use supplies a different garment.
export const fixedModelSceneMedia = {
  coverPath: 'assets/prompt-character-outfit-v57/fixed-model-scene-cover.png',
  previousCoverPath: 'assets/prompt-character-outfit-v57/cover.jpg',
  reference: {
    id: 'v57-fixed-model-scene-reference',
    name: '固定模特与棚拍场景',
    path: 'assets/prompt-character-outfit-v57/person.png',
    width: 1144,
    height: 2034,
  },
};
