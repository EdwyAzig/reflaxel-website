// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
﻿import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { Seo } from '@/components/Seo';

export function CookiePage() {
  const t = useContent();

  return (
    <div className="pt-28 pb-16 min-h-screen section-muted" id="page-cookie">
      <Seo
        title={tr("Cookie Policy — RE: Flaxel")}
        description={tr("Informazioni su cookie tecnici e tecnologie simili utilizzate dal sito.")}
        path="/cookie"
      />
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{t.cookie.title}</h1>
        <p className="text-slate-600 mb-8">{t.cookie.subtitle}</p>

        <div className="card-light p-8 space-y-6 text-slate-700 leading-relaxed">
          {t.cookie.sections.map((s) => (
            <section key={s.title} className="space-y-2">
              <h2 className="text-lg font-semibold text-slate-900">{s.title}</h2>
              {s.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/">
            <Button variant="outline">{t.cookie.backHome}</Button>
          </Link>
          <Link to="/privacy">
            <Button variant="outline">{tr("Privacy Policy")}</Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}

