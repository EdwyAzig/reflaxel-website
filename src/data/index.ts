import { contentIt } from './content/it';
import { contentEn } from './content/en';
import type { Locale } from './types';
import type { Content } from './content/it';

const locales: Record<Locale, Content> = {
  it: contentIt,
  en: contentEn,
};

export function getContent(locale: Locale = 'it'): Content {
  return locales[locale] ?? contentIt;
}

export { contentIt, contentEn };
