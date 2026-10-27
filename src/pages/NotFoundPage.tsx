// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
﻿import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { Seo } from '@/components/Seo';

export function NotFoundPage() {
  const t = useContent();

  return (
    <div className="pt-32 pb-20 text-center min-h-screen flex items-center section-muted" id="page-not-found">
      <Seo
        title={tr("Pagina non trovata — RE: Flaxel")}
        description={tr("La pagina richiesta non esiste. Torna alla home o prova la demo guidata.")}
        path="/404"
        noIndex
      />
      <Container>
        <p className="text-8xl font-black flexius-shimmer-text mb-4">404</p>
        <h1 className="text-2xl font-bold text-slate-900 mb-2">{t.notFound.title}</h1>
        <p className="text-slate-600 mb-8">{t.notFound.subtitle}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/">
            <Button>{t.notFound.cta}</Button>
          </Link>
          <Link to="/demo">
            <Button variant="outline">{t.notFound.ctaDemo}</Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}
