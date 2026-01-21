import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import tr from './locales/tr.json';

// Available languages
export const languages = {
    en: { name: 'English', flag: '🇬🇧' },
    tr: { name: 'Türkçe', flag: '🇹🇷' }
};

export type LanguageCode = keyof typeof languages;

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
            tr: { translation: tr }
        },
        lng: 'en', // Default to English
        fallbackLng: 'en',
        debug: false,
        interpolation: {
            escapeValue: false // React already handles XSS
        },
        detection: {
            order: ['localStorage'], // Only check localStorage, default is English
            caches: ['localStorage'],
            lookupLocalStorage: 'accessimind-language'
        }
    });

export default i18n;
