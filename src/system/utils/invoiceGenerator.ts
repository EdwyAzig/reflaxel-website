
import { Order, Client } from '../types';
import { getCompanyForDocuments } from './orgSettings';

const escapeXml = (unsafe: string) => {
    return unsafe.replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
};

export const generateInvoiceXML = (order: Order, client: Client): string => {
    const COMPANY = getCompanyForDocuments();
    const today = new Date().toISOString().split('T')[0];
    const cleanOrderNum = order.orderNumber.replace('#', '').replace('-', '/');
    
    // Determine Client Type codes
    const isPrivate = client.type === 'PRIVATE';
    const clientVat = client.vatNumber || '';
    const clientTaxId = client.taxId || client.vatNumber || '';
    const recipientCode = isPrivate ? '0000000' : '0000000'; // Default, Aruba handles PEC via TaxId usually or standard 0000000

    // XML Structure
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2 http://www.fatturapa.gov.it/export/fatturazione/sdi/fatturapa/v1.2/Schema_del_file_xml_FatturaPA_versione_1.2.xsd">
  <FatturaElettronicaHeader>
    <DatiTrasmissione>
      <IdTrasmittente>
        <IdPaese>IT</IdPaese>
        <IdCodice>${COMPANY.VatNumber}</IdCodice>
      </IdTrasmittente>
      <ProgressivoInvio>${order.id.substring(0, 5)}</ProgressivoInvio>
      <FormatoTrasmissione>FPR12</FormatoTrasmissione>
      <CodiceDestinatario>${recipientCode}</CodiceDestinatario>
    </DatiTrasmissione>
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA>
          <IdPaese>IT</IdPaese>
          <IdCodice>${COMPANY.VatNumber}</IdCodice>
        </IdFiscaleIVA>
        <CodiceFiscale>${COMPANY.TaxId}</CodiceFiscale>
        <Anagrafica>
          <Denominazione>${escapeXml(COMPANY.Name)}</Denominazione>
        </Anagrafica>
        <RegimeFiscale>${COMPANY.FiscalRegime}</RegimeFiscale>
      </DatiAnagrafici>
      <Sede>
        <Indirizzo>${escapeXml(COMPANY.Address)}</Indirizzo>
        <CAP>${COMPANY.Zip}</CAP>
        <Comune>${escapeXml(COMPANY.City)}</Comune>
        <Provincia>${COMPANY.Province}</Provincia>
        <Nazione>${COMPANY.Country}</Nazione>
      </Sede>
    </CedentePrestatore>
    <CessionarioCommittente>
      <DatiAnagrafici>
        ${!isPrivate ? `
        <IdFiscaleIVA>
          <IdPaese>IT</IdPaese>
          <IdCodice>${clientVat}</IdCodice>
        </IdFiscaleIVA>` : ''}
        <CodiceFiscale>${clientTaxId}</CodiceFiscale>
        <Anagrafica>
          ${isPrivate 
            ? `<Nome>${escapeXml(client.name)}</Nome><Cognome>${escapeXml(client.surname || '')}</Cognome>`
            : `<Denominazione>${escapeXml(client.name)}</Denominazione>`
          }
        </Anagrafica>
      </DatiAnagrafici>
      <Sede>
        <Indirizzo>${escapeXml(client.address || '')}</Indirizzo>
        <CAP>${client.zip || '00000'}</CAP>
        <Comune>${escapeXml(client.city || '')}</Comune>
        <Provincia>${client.province || 'TO'}</Provincia>
        <Nazione>IT</Nazione>
      </Sede>
    </CessionarioCommittente>
  </FatturaElettronicaHeader>
  <FatturaElettronicaBody>
    <DatiGenerali>
      <DatiGeneraliDocumento>
        <TipoDocumento>TD01</TipoDocumento>
        <Divisa>EUR</Divisa>
        <Data>${today}</Data>
        <Numero>${cleanOrderNum}</Numero>
        <ImportoTotaleDocumento>${order.payment.totalAmount.toFixed(2)}</ImportoTotaleDocumento>
        <Causale>Ordine N. ${cleanOrderNum}</Causale>
      </DatiGeneraliDocumento>
    </DatiGenerali>
    <DatiBeniServizi>
`;

    // Add Items
    order.items.forEach((item, index) => {
        const vatRate = order.payment.vatRate || 22;
        const taxable = item.totalPrice / (1 + (vatRate / 100));
        xml += `      <DettaglioLinee>
        <NumeroLinea>${index + 1}</NumeroLinea>
        <Descrizione>${escapeXml(item.productCode)} - ${escapeXml(item.description)}</Descrizione>
        <Quantita>${item.quantitySqm.toFixed(2)}</Quantita>
        <PrezzoUnitario>${item.unitPrice.toFixed(2)}</PrezzoUnitario>
        <PrezzoTotale>${(item.quantitySqm * item.unitPrice).toFixed(2)}</PrezzoTotale>
        <AliquotaIVA>${vatRate.toFixed(2)}</AliquotaIVA>
      </DettaglioLinee>
`;
    });

    xml += `    </DatiBeniServizi>
    <DatiPagamento>
      <CondizioniPagamento>TP02</CondizioniPagamento>
      <DettaglioPagamento>
        <ModalitaPagamento>MP05</ModalitaPagamento>
        <DataScadenzaPagamento>${today}</DataScadenzaPagamento>
        <ImportoPagamento>${order.payment.totalAmount.toFixed(2)}</ImportoPagamento>
      </DettaglioPagamento>
    </DatiPagamento>
  </FatturaElettronicaBody>
</p:FatturaElettronica>`;

    return xml;
};
