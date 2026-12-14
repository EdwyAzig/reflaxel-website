// i18n: explicit source copy
import { Link } from 'react-router-dom';
import { Container } from '@/components/ui/Container';
import { company } from '@/data/company';
import { translate as tr } from '@/i18n/core';

const legalContact = {
 operator: import.meta.env.VITE_LEGAL_OPERATOR?.trim() || company.legalName,
 address: import.meta.env.VITE_LEGAL_ADDRESS?.trim(),
 vat: import.meta.env.VITE_LEGAL_VAT?.trim(),
};

export function LegalContact({terms=false}:{terms?:boolean}){
 return <section>
  <h2>{tr(terms?'Prestatore e contatti':'Titolare e contatti')}</h2>
  <p>{legalContact.operator}</p>
  {legalContact.address&&<p>{tr('Recapito postale')} · {legalContact.address}</p>}
  {legalContact.vat&&<p>{tr('Partita IVA')} · {legalContact.vat}</p>}
  <p><a href={'mailto:'+company.contact.email}>{company.contact.email}</a></p>
 </section>;
}

export function LegalLayout({id,title,intro,children}:{id:string;title:string;intro:string;children:import('react').ReactNode}){
 return <div id={id} className="rf-legal-page">
  <Container className="max-w-3xl">
   <h1>{title}</h1>
   <p>{intro}</p>
   <div className="rf-legal-body">{children}</div>
   <nav aria-label={tr('Informazioni')}>
    <Link to="/privacy">{tr('Privacy')}</Link><Link to="/cookie">{tr('Cookie Policy')}</Link><Link to="/terms">{tr('Condizioni commerciali')}</Link>
   </nav>
  </Container>
 </div>;
}
