import { useId } from 'react';
import type { Locale } from '../i18n';
import { ChoiceChip } from './ChoiceChip';

const copy = {
  'zh-CN': { label: '是否带入当前参考图', yes: '是', no: '否' },
  en: { label: 'Include current reference images?', yes: 'Yes', no: 'No' },
  ja: { label: '現在の参照画像を含めますか', yes: 'はい', no: 'いいえ' },
};

export function PromptSaveReferencesField({ locale, referenceCount, value, disabled, onChange }: {
  locale: Locale;
  referenceCount: number;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  const labelId = useId();
  if (!referenceCount) return null;
  const t = copy[locale];
  return <div className="prompt-save-references-field" role="group" aria-labelledby={labelId}>
    <span id={labelId} className="prompt-save-label">{t.label}<em className="prompt-required">*</em></span>
    <div className="prompt-save-references-choices">
      <ChoiceChip size="m" selected={value} disabled={disabled} onClick={() => onChange(true)}>{t.yes}</ChoiceChip>
      <ChoiceChip size="m" selected={!value} disabled={disabled} onClick={() => onChange(false)}>{t.no}</ChoiceChip>
    </div>
  </div>;
}
