import i18n from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { initReactI18next } from 'react-i18next';
import { en } from './locales/en';
import { vi } from './locales/vi';

export const LANGUAGES = [
  { code: 'vi', label: 'VI' },
  { code: 'en', label: 'EN' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      vi: { translation: vi },
      en: { translation: en },
    },
    fallbackLng: 'vi',
    supportedLngs: LANGUAGES.map((l) => l.code),
    // Mặc định tiếng Việt; chỉ đổi khi người dùng đã chọn (lưu trong localStorage)
    detection: {
      order: ['localStorage'],
      caches: ['localStorage'],
      lookupLocalStorage: 'dat.lang',
    },
    interpolation: { escapeValue: false }, // React đã tự escape
  });

// Đồng bộ thuộc tính lang của <html> (quan trọng cho SEO & trình đọc màn hình)
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
});

export default i18n;
