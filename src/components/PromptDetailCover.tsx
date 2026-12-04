import type { Locale } from '../i18n';
import './prompt-detail-cover.css';

const labels: Record<Locale, string> = {
  'zh-CN': '输出结果示例',
  en: 'Example output',
  ja: '出力結果の例',
};

// Read-only prompt details; editing uses PromptCoverField.
export function PromptDetailCover({ src, alt, locale }: { src: string; alt: string; locale: Locale }) {
  return <div className="prompt-detail-cover-container">
    <img className="prompt-detail-cover" src={src} alt={alt}/>
    <span className="prompt-category-badge prompt-detail-cover-label" data-node-id="516:46071"><span>{labels[locale]}</span></span>
  </div>;
}
