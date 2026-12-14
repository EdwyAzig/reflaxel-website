import { useEffect } from 'react';
import { company } from '@/data/company';
import { getSiteUrl } from '@/utils/siteUrl';
import { seoPages, socialImage, socialImageAlt } from '@/data/seo';
import { pageStructuredData } from '@/data/structuredData';
import { getLocale, locales, localizedPath, intlLocales, translate as tr } from '@/i18n/core';

type SeoProps = {
  title: string;
  description: string;
  path: string;
  imagePath?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  const selector = `meta[${attr}="${cssEscape(key)}"]`;
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string) {
  const selector = `link[rel="${cssEscape(rel)}"]`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function removeMeta(name: string) {
  const selector = `meta[name="${cssEscape(name)}"]`;
  document.head.querySelectorAll(selector).forEach((n) => n.remove());
}

function upsertJsonLd(id: string, data: Record<string, unknown>) {
  const selector = `script[data-seo-jsonld="${cssEscape(id)}"]`;
  let el = document.head.querySelector(selector) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.setAttribute('data-seo-jsonld', id);
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function removeJsonLdScripts() {
  document.head.querySelectorAll('script[data-seo-jsonld]').forEach((n) => n.remove());
}

function cssEscape(value: string) {
  return value.replace(/"/g, '\\"');
}

export function Seo({ title:inputTitle, description:inputDescription, path, imagePath = socialImage, noIndex:inputNoIndex, jsonLd }: SeoProps) {
  const page=seoPages[path];
  const locale=getLocale(),localizedRoute=localizedPath(path,locale);
  const title=tr(page?.title??inputTitle),description=tr(page?.description??inputDescription),noIndex=(page?.noIndex??inputNoIndex)||!!import.meta.env.VITE_NOINDEX;
  useEffect(() => {
    document.title = title;

    const siteUrl = getSiteUrl();
    document.documentElement.lang=locale;
    const url = siteUrl ? new URL(localizedRoute, siteUrl).toString() : localizedRoute;
    const imageUrl = siteUrl ? new URL(imagePath, siteUrl).toString() : imagePath;

    upsertMeta('name', 'description', description);
    upsertLink('canonical', url);
    document.head.querySelectorAll('link[data-language-alternate]').forEach(node=>node.remove());
    if (!noIndex) {
      for (const language of [...locales, 'x-default'] as const) {
        const alternate = document.createElement('link');
        alternate.rel = 'alternate';
        alternate.hreflang = language;
        alternate.href = new URL(localizedPath(path, language === 'x-default' ? 'it' : language), siteUrl).href;
        alternate.dataset.languageAlternate = 'true';
        document.head.appendChild(alternate);
      }
    }

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', intlLocales[locale].replace('-','_'));
    upsertMeta('property', 'og:site_name', company.name);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', imageUrl);
    upsertMeta('property', 'og:image:width', '1200');
    upsertMeta('property', 'og:image:height', '630');
    upsertMeta('property', 'og:image:type', 'image/png');
    upsertMeta('property', 'og:image:alt', tr(socialImageAlt));

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);
    upsertMeta('name', 'twitter:image:alt', tr(socialImageAlt));

    if (noIndex) {
      upsertMeta('name', 'robots', 'noindex,nofollow');
    } else {
      upsertMeta('name', 'robots', 'index,follow,max-image-preview:large');
    }

    removeJsonLdScripts();
    const structured=noIndex?undefined:page?pageStructuredData(siteUrl,localizedRoute,{...page,title,description,service:page.service?tr(page.service):undefined},company,locale):jsonLd;
    if (structured) {
      const items = Array.isArray(structured) ? structured : [structured];
      items.forEach((item, i) => upsertJsonLd(`seo-${i}`, item));
    }

    return () => {
      removeJsonLdScripts();
    };
  }, [title, description, path, localizedRoute, locale, imagePath, noIndex, jsonLd]);

  return null;
}
