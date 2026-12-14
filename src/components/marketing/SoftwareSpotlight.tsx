// i18n: explicit source copy
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { translate as tr } from '@/i18n/core';

const products = [
  { name: 'REBITES', label: 'Per locali e ristorazione', description: 'Ricevi ordini d’asporto dal tuo menù online e seguili fino al ritiro.', href: '/rebites', action: 'Scopri REBITES', demo: '/rebites/demo', image: '/rebites/screens/menu-desktop.webp', width: 1440, height: 900, tone: 'orange', status: 'Demo interattiva' },
  { name: 'RE: Showroom', label: 'Per showroom e punti vendita', description: 'Clienti, preventivi, prodotti e magazzino nello stesso gestionale.', href: '/software', action: 'Scopri Showroom', demo: '/demo', image: '/images/software/showroom-demo.webp', width: 1024, height: 592, tone: 'blue', status: 'Demo con dati di esempio' },
  { name: 'RE: Fabbriche', label: 'Per chi produce', description: 'Segui una commessa mentre passa da un reparto all’altro.', href: '/fabbriche', action: 'Scopri Fabbriche', demo: '/fabbriche#prova-reparti', image: '/images/software/fabbriche-demo.webp', width: 1024, height: 592, tone: 'green', status: 'Simulazione con dati di esempio' },
];

export function SoftwareSpotlight() {
  return (
    <section className="rf-software-spotlight rf-editorial-products" id="i-nostri-software" aria-labelledby="rf-software-heading">
      <div className="rf-wrap">
        <div className="rf-editorial-section-heading">
          <h2 id="rf-software-heading">{tr('I nostri software')}</h2>
          <p>{tr('Tre strumenti per il lavoro quotidiano. Scegli quale esplorare in base alla tua attività.')}</p>
        </div>
        <div className="rf-editorial-product-grid">
          {products.map(product => {
            const content = <>
              <div className="rf-editorial-product-image"><img src={product.image} width={product.width} height={product.height} alt="" loading="lazy" decoding="async" /></div>
              <div className="rf-editorial-product-copy">
                <span>{tr(product.label)}</span>
                <h3>{product.name}</h3>
                <p>{tr(product.description)}</p>
                <span className="rf-editorial-product-action">{tr(product.action)} <ArrowUpRight size={17} aria-hidden="true" /></span>
              </div>
            </>;
            return <article className={'rf-editorial-product rf-editorial-product--' + product.tone} key={product.href}>
              {product.href === '/rebites'
                ? <a className="rf-software-card" href={product.href}>{content}</a>
                : <Link className="rf-software-card" to={product.href}>{content}</Link>}
              {product.href === '/rebites'
                ? <a className="rf-editorial-demo-link" href={product.demo}>{tr(product.status)} <ArrowUpRight size={15} aria-hidden="true" /></a>
                : <Link className="rf-editorial-demo-link" to={product.demo}>{tr(product.status)} <ArrowUpRight size={15} aria-hidden="true" /></Link>}
            </article>;
          })}
        </div>
      </div>
    </section>
  );
}
