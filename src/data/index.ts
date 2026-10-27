import { contentIt } from './content/it';
import { contentEn } from './content/en';
import { contentRo } from './content/ro';
import type { Locale } from './types';
import type { Content } from './content/it';

export function getContent(locale: Locale = 'it'): Content {
  return {it:contentIt,en:contentEn,ro:contentRo}[locale];
}

export { contentIt, contentEn, contentRo };
