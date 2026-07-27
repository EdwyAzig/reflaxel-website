import React, { useMemo } from 'react';
import { getOrderDocumentBranding } from '../utils/orderDocumentBranding';

const DEFAULT_DOC_BRAND = getOrderDocumentBranding(null);

const CLAUSE_TEMPLATES: { title: string; body: string }[] = [
  {
    title: 'Oggetto della vendita',
    body: 'Il Cliente acquista i materiali indicati nel presente documento, identificati per codice, descrizione, formato, quantità, colli e valore/prezzo complessivo. Eventuali campioni, immagini, esposizioni o cataloghi hanno valore indicativo, salvo diversa indicazione scritta.',
  },
  {
    title: 'Materiale a stock, rimanenze e pronta consegna',
    body: 'Il Cliente prende atto che i materiali oggetto della vendita possono provenire da stock, rimanenze di magazzino, fine serie o partite non più replicabili. Tali materiali possono presentare imballi danneggiati, mancanti, aperti o non originali. Il prezzo applicato tiene conto della natura del materiale, della disponibilità limitata e delle condizioni di vendita.',
  },
  {
    title: 'Tono, calibro, grafica e variazioni estetiche',
    body: 'Per piastrelle, rivestimenti e materiali ceramici, il Cliente prende atto che possono esistere differenze di tono, calibro, venatura, grafica, sfumatura, superficie o lavorazione rispetto ai campioni esposti, alle immagini o a precedenti forniture. Tali variazioni possono essere caratteristiche proprie del prodotto, soprattutto in caso di materiali a stock, fine serie o rimanenze.',
  },
  {
    title: 'Controllo del materiale al ritiro o alla consegna',
    body: 'Il Cliente è tenuto a controllare attentamente il materiale al momento del ritiro o della consegna, verificando quantità, colli, integrità degli imballi, corrispondenza del materiale, eventuali rotture visibili e compatibilità di tono/calibro. Eventuali anomalie visibili devono essere segnalate immediatamente e annotate sul documento di vendita, ritiro o consegna.',
  },
  {
    title: 'Trasporto a cura del Cliente',
    body: 'Qualora il Cliente provveda al ritiro con autovetture, furgoni, mezzi propri o mezzi non idonei al trasporto di materiale fragile, il Cliente si assume la responsabilità del carico, della sistemazione e del trasporto della merce dal momento del ritiro. {{company}} non risponde di rotture, scheggiature, danneggiamenti o ammanchi verificatisi dopo il ritiro, salvo responsabilità inderogabili previste dalla legge.',
  },
  {
    title: 'Reclami su danni visibili, mancanze o difformità',
    body: 'Eventuali reclami relativi a danni visibili, rotture visibili, mancanze di colli, quantità errate, imballi compromessi o difformità apparenti devono essere comunicati prima della posa, del taglio, della lavorazione o dell’utilizzo del materiale e comunque entro 7 giorni dal ritiro o dalla consegna. Il reclamo dovrà essere presentato per iscritto, allegando documento di acquisto, fotografie e descrizione del problema.',
  },
  {
    title: 'Materiale posato, tagliato o lavorato',
    body: 'La posa, il taglio, la lavorazione o l’utilizzo anche parziale del materiale comportano accettazione delle caratteristiche visibili del prodotto. Non saranno accettati resi o contestazioni relativi a difetti, differenze estetiche, tono, calibro, quantità o caratteristiche visibili dopo la posa, il taglio o la lavorazione, salvo vizi occulti o diritti inderogabili previsti dalla legge.',
  },
  {
    title: 'Stock unico e impossibilità di sostituzione',
    body: 'Nel caso di materiale a stock, rimanenze, fine serie o partite uniche, {{company}} non garantisce la possibilità di riordino, integrazione o sostituzione del materiale oltre la quantità disponibile al momento dell’acquisto. Qualora venga riconosciuto un danno su materiale non sostituibile, {{company}} potrà proporre un rimborso economico proporzionato al valore del materiale danneggiato, previa restituzione del materiale interessato, salvo diversi diritti inderogabili previsti dalla legge.',
  },
  {
    title: 'Resi e cambi merce',
    body: 'Non si accettano cambi o resi totali o parziali su materiale a stock, rimanenze, fine serie, prodotti ordinati appositamente, materiali realizzati a misura, materiali posati, tagliati, lavorati, danneggiati o privi dell’imballo originale, salvo diversa autorizzazione scritta di {{company}} o diritti inderogabili previsti dalla legge. Per acquisti effettuati presso i locali commerciali non è previsto il diritto di recesso per semplice ripensamento.',
  },
  {
    title: 'Materiali venduti con difetti dichiarati o “NO GARANZIA”',
    body: 'I materiali eventualmente contrassegnati come “NO GARANZIA”, “seconda scelta”, “stock danneggiato”, “merce con difetti dichiarati” o formule equivalenti vengono venduti a condizioni economiche particolari perché possono presentare difetti estetici, imballi danneggiati, pezzi scheggiati, rotti o non perfettamente integri. Il Cliente dichiara di essere stato informato della natura del materiale e di acquistarlo nello stato in cui si trova, limitatamente ai difetti dichiarati, visibili o conoscibili al momento dell’acquisto. Restano salvi eventuali diritti inderogabili previsti dalla legge.',
  },
  {
    title: 'Saldo prima del ritiro',
    body: 'In caso di ritiro totale o parziale della merce, il Cliente è tenuto a provvedere al saldo integrale dell’ordine prima del ritiro del materiale, salvo diverso accordo scritto.',
  },
  {
    title: 'Ritiro parziale e giacenza materiale',
    body: 'In caso di ritiro parziale, il Cliente si impegna a ritirare il materiale residuo entro 7 giorni lavorativi dal primo ritiro o dalla comunicazione di merce pronta. Decorso tale termine, {{company}} potrà applicare costi di giacenza pari a € 5,00 al giorno per ogni collo e € 10,00 al giorno per ogni bancale, salvo diverso accordo scritto.',
  },
  {
    title: 'Mancato ritiro della merce',
    body: 'Qualora la merce non venga ritirata entro 7 giorni lavorativi dalla comunicazione di merce pronta, {{company}} potrà applicare i costi di giacenza indicati al punto 12. In caso di mancato ritiro prolungato e previa comunicazione al Cliente, {{company}} potrà considerare l’ordine annullato e rendere nuovamente disponibile la merce alla vendita, trattenendo eventuali importi dovuti per costi sostenuti, giacenza o danni subiti, nei limiti consentiti dalla legge.',
  },
  {
    title: 'Garanzia',
    body: 'Per i Clienti consumatori si applica la garanzia legale prevista dal Codice del Consumo. Per i Clienti professionali si applicano le disposizioni del Codice Civile in materia di vendita, salvo diverse pattuizioni scritte e nei limiti consentiti dalla legge. Eventuali limitazioni di garanzia non operano in caso di dolo, mala fede o diritti inderogabili previsti dalla normativa vigente.',
  },
  {
    title: 'Foro competente',
    body: 'Per i Clienti consumatori resta competente il foro previsto dalla normativa a tutela del consumatore. Per i Clienti professionali, salvo diversa previsione inderogabile, per ogni controversia sarà competente in via esclusiva il Foro di Torino.',
  },
  {
    title: 'Privacy',
    body: 'I dati personali del Cliente saranno trattati da {{company}} per finalità contrattuali, amministrative, contabili e fiscali connesse alla vendita, al ritiro e/o alla consegna della merce, nel rispetto della normativa applicabile in materia di protezione dei dati personali.',
  },
];

const APPROVED_CLAUSE_LABELS = [
  '2. Materiale a stock, rimanenze e pronta consegna',
  '3. Tono, calibro, grafica e variazioni estetiche',
  '4. Controllo del materiale al ritiro o alla consegna',
  '5. Trasporto a cura del Cliente',
  '6. Reclami su danni visibili, mancanze o difformità',
  '7. Materiale posato, tagliato o lavorato',
  '8. Stock unico e impossibilità di sostituzione',
  '9. Resi e cambi merce',
  '10. Materiali venduti con difetti dichiarati o “NO GARANZIA”',
  '11. Saldo prima del ritiro',
  '12. Ritiro parziale e giacenza materiale',
  '13. Mancato ritiro della merce',
  '14. Garanzia per Clienti professionali',
  '15. Foro competente per Clienti professionali',
];

const BODY: React.CSSProperties = {
  fontSize: '9px',
  lineHeight: 1.28,
  color: '#0f172a',
  textAlign: 'justify',
};

function buildClauses(companyName: string) {
  return CLAUSE_TEMPLATES.map((clause) => ({
    title: clause.title,
    body: clause.body.replace(/\{\{company\}\}/g, companyName),
  }));
}

interface SaleDeclarationClausesPageProps {
  contentRef?: React.Ref<HTMLDivElement>;
  scale?: number;
  companyLegalName?: string;
  companyAddressLine?: string;
}

export const SaleDeclarationClausesPage: React.FC<SaleDeclarationClausesPageProps> = ({
  contentRef,
  scale = 1,
  companyLegalName = DEFAULT_DOC_BRAND.clausesCompanyName,
  companyAddressLine = DEFAULT_DOC_BRAND.clausesAddressLine,
}) => {
  const clauses = useMemo(() => buildClauses(companyLegalName), [companyLegalName]);

  return (
    <div
      ref={contentRef}
      style={{
        width: scale !== 1 ? `${100 / scale}%` : '100%',
        height: '100%',
        transform: scale !== 1 ? `scale(${scale})` : undefined,
        transformOrigin: 'top left',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        color: '#0f172a',
      }}
    >
      <h2
        style={{
          fontSize: '11px',
          fontWeight: 700,
          textTransform: 'uppercase',
          textAlign: 'center',
          lineHeight: 1.2,
          margin: '0 0 8px',
          letterSpacing: '0.04em',
          color: '#0f172a',
        }}
      >
        CONDIZIONI GENERALI DI VENDITA, RITIRO E CONSEGNA
      </h2>

      <p style={{ ...BODY, margin: '0 0 8px' }}>
        Le presenti condizioni regolano la vendita, il ritiro e/o la consegna dei materiali indicati nel presente
        documento da parte di {companyLegalName}, con sede in {companyAddressLine}.
      </p>

      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          columnGap: '14px',
          rowGap: '5px',
          alignContent: 'start',
          marginBottom: '10px',
        }}
      >
        {clauses.map((clause, index) => (
          <p key={clause.title} style={{ ...BODY, margin: 0 }}>
            <strong>{index + 1}. {clause.title}. </strong>
            {clause.body}
          </p>
        ))}
      </div>

      <div style={{ ...BODY, flexShrink: 0 }}>
        <div style={{ borderTop: '1px solid #94a3b8', paddingTop: '8px' }}>
          <h3
            style={{
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              margin: '0 0 5px',
              color: '#0f172a',
            }}
          >
            APPROVAZIONE SPECIFICA DELLE CLAUSOLE
          </h3>
          <p style={{ ...BODY, margin: '0 0 5px' }}>
            Ai sensi e per gli effetti degli artt. 1341 e 1342 c.c., con la firma apposta dal Cliente in pagina 1
            del presente documento il Cliente dichiara di approvare specificamente le seguenti clausole:
          </p>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              columnGap: '12px',
              rowGap: '2px',
              fontSize: '8.5px',
              lineHeight: 1.25,
              marginBottom: '8px',
            }}
          >
            {APPROVED_CLAUSE_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>
          <p style={{ ...BODY, margin: 0, fontStyle: 'italic' }}>
            L&apos;accettazione delle presenti condizioni generali e l&apos;approvazione specifica delle clausole
            sopra elencate risultano dalla firma del Cliente apposta in pagina 1.
          </p>
        </div>
      </div>
    </div>
  );
};
