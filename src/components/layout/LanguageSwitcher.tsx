import { Segmented } from 'antd';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, type LanguageCode } from '../../i18n';

export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();

  return (
    <Segmented<LanguageCode>
      size="small"
      className={className}
      aria-label={t('common.language')}
      value={i18n.resolvedLanguage as LanguageCode}
      onChange={(lng) => void i18n.changeLanguage(lng)}
      options={LANGUAGES.map((l) => ({ label: l.label, value: l.code }))}
    />
  );
}
