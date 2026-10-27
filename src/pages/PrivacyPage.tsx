// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
﻿import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { useContent } from '@/hooks/useContent';
import { Seo } from '@/components/Seo';

export function PrivacyPage() {
  const t = useContent();

  return (
    <div className="pt-28 pb-16 min-h-screen section-muted" id="page-privacy">
      <Seo
        title={tr("Privacy Policy — RE: Flaxel")}
        description={tr("Informativa sul trattamento dei dati personali (GDPR) per richieste demo e contatti.")}
        path="/privacy"
      />
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">{t.privacy.title}</h1>
        <p className="text-slate-600 mb-8">{t.privacy.subtitle}</p>
        <div className="card-light p-8">
          <p className="text-slate-700 leading-relaxed">{t.privacy.placeholder}</p>
          <h2 className="text-lg font-semibold mt-8 mb-4 text-slate-900">{t.privacy.sectionsTitle}</h2>
          <ul className="list-disc pl-5 space-y-2 text-slate-600 text-sm">
            {t.privacy.sections.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="mt-8">
          <Link to="/">
            <Button variant="outline">{t.privacy.backHome}</Button>
          </Link>
        </div>
      </Container>
    </div>
  );
}
