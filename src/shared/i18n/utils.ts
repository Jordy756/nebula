import { ui } from '@shared/i18n/ui';

export const defaultLocale = 'en';
export const locales = ['en', 'es'] as const;

export type Locale = (typeof locales)[number];

export const getCurrentLocale = (currentLocale: string | undefined): Locale => {
  return (currentLocale ?? defaultLocale) as Locale;
};

export const useTranslations = (locale: Locale) => {
  return function t<K extends keyof (typeof ui)[typeof defaultLocale]>(key: K): (typeof ui)[typeof defaultLocale][K] {
    return (ui[locale]?.[key] ?? ui[defaultLocale][key]) as (typeof ui)[typeof defaultLocale][K];
  };
};

// import { content, ui } from '@i18n/ui.ts';
//
// export const defaultLocale = 'es';
// export const locales = ['es', 'en'] as const;
// export type Locale = (typeof locales)[number];
//
// export const getCurrentLocale = (locale: string | undefined): Locale => (locale ?? defaultLocale) as Locale;
//
// export const interpolate = (template: string, values: Record<string, string>): string =>
//   template.replace(/{{(\w+)}}/g, (_, key: string) => values[key] ?? `{{${key}}}`);
//
// export const useContent = (locale: Locale) => content[locale];
//
// export const useTranslations = (lang: keyof typeof ui) => {
//   const localizedUI: Record<string, string> = ui[lang];
//   return function t(key: keyof (typeof ui)[typeof defaultLocale]) {
//     return key in localizedUI ? localizedUI[key] : ui[defaultLocale][key];
//   };
// };
