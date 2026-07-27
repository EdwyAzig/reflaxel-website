import { useEffect } from 'react';
import { company } from '@/data/company';
import { getSiteUrl } from '@/utils/siteUrl';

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

export function Seo({ title, description, path, imagePath = '/social-1200x630.svg', noIndex, jsonLd }: SeoProps) {
  useEffect(() => {
    document.title = title;

    const siteUrl = getSiteUrl();
    const url = siteUrl ? new URL(path, siteUrl).toString() : path;
    const imageUrl = siteUrl ? new URL(imagePath, siteUrl).toString() : imagePath;

    upsertMeta('name', 'description', description);
    upsertLink('canonical', url);

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', 'it_IT');
    upsertMeta('property', 'og:site_name', company.name);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', imageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', imageUrl);

    if (noIndex) {
      upsertMeta('name', 'robots', 'noindex,nofollow');
    } else {
      removeMeta('robots');
    }

    removeJsonLdScripts();
    if (jsonLd) {
      const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      items.forEach((item, i) => upsertJsonLd(`seo-${i}`, item));
    }

    return () => {
      removeJsonLdScripts();
    };
  }, [title, description, path, imagePath, noIndex, jsonLd]);

  return null;
}
