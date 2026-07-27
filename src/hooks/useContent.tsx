import { createContext, useContext, type ReactNode } from 'react';
import { getContent } from '@/data';
import type { Content } from '@/data/content/it';
import type { Locale } from '@/data/types';

const ContentContext = createContext<Content>(getContent('it'));

export function ContentProvider({
  children,
  locale = 'it',
}: {
  children: ReactNode;
  locale?: Locale;
}) {
  return (
    <ContentContext.Provider value={getContent(locale)}>{children}</ContentContext.Provider>
  );
}

export function useContent(): Content {
  return useContext(ContentContext);
}
