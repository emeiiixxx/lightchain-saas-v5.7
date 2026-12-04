import type { Locale } from '../i18n';
import { Icon } from './ui';
import './prompt-replace-notice.css';

const message: Record<Locale, string> = {
  'zh-CN': '应用并覆盖原文时，提示词附带的参考图也会替换原有参考图。',
  en: 'Apply and replace input also replaces existing reference images with those in this prompt.',
  ja: '「適用して上書き」では、このプロンプトの参照画像で既存の参照画像も置き換えます。',
};

export function PromptReplaceNotice({ locale }: { locale: Locale }) {
  return <p className="prompt-replace-notice"><Icon name="promptCategoryInfo" size={16}/><span>{message[locale]}</span></p>;
}
