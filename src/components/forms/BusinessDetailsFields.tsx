import { useEffect, useId, useRef, useState } from 'react';
import { Building2, Search } from 'lucide-react';
import { translate as tr } from '@/i18n/core';
import { readVatNumber, type BusinessDetails } from '@/services/businessDetails';
import './smart-fields.css';

type Result = 'invalid' | 'loading' | 'not_found' | 'verified' | 'limited' | 'unavailable';
const messages = {
  invalid: 'Controlla la partita IVA. Per l’Italia servono 11 cifre.',
  loading: 'Cerco i dati in VIES…',
  not_found: 'Partita IVA non presente in VIES. Puoi compilare i dati a mano.',
  verified: 'Dati VIES inseriti nei campi vuoti. Controllali prima di continuare.',
  limited: 'Partita IVA presente in VIES. Completa i dati mancanti a mano.',
  unavailable: 'VIES momentaneamente non disponibile. Puoi compilare a mano.',
};

interface Props {
  value: BusinessDetails;
  onChange: (value: BusinessDetails) => void;
  onFound: (value: BusinessDetails) => void;
  inputClass?: string;
}

export function BusinessDetailsFields({value, onChange, onFound, inputClass}: Props) {
  const [result, setResult] = useState<Result>();
  const request = useRef<AbortController | null>(null);
  const lastResult = useRef<Partial<BusinessDetails>>({});
  const latest = useRef(value);
  useEffect(() => { latest.current = value; }, [value]);
  const id = useId();
  useEffect(() => () => request.current?.abort(), []);

  function changeVat(vatNumber: string) {
    request.current?.abort();
    request.current = null;
    setResult(undefined);
    const previousResult = lastResult.current;
    const changingCompany = previousResult.vatNumber && readVatNumber(vatNumber)?.normalized !== previousResult.vatNumber;
    if (changingCompany) lastResult.current = {};
    onChange({
      vatNumber,
      legalName: changingCompany && value.legalName === previousResult.legalName ? '' : value.legalName,
      registeredOffice: changingCompany && value.registeredOffice === previousResult.registeredOffice ? '' : value.registeredOffice,
    });
  }

  async function lookup() {
    const vat = readVatNumber(value.vatNumber);
    if (!vat) return setResult('invalid');
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult('loading');
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('/api/company-lookup', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({vatNumber: vat.normalized}),
        signal: controller.signal,
      });
      const reply = response.ok ? await response.json() : null;
      if (request.current !== controller) return;
      if (reply?.status === 'not_found') return setResult('not_found');
      if (reply?.status !== 'verified' || reply.business?.vatNumber !== vat.normalized) return setResult('unavailable');
      const previous = lastResult.current.vatNumber === vat.normalized ? lastResult.current : {};
      lastResult.current = {
        vatNumber: vat.normalized,
        legalName: latest.current.legalName.trim() ? previous.legalName : reply.business.legalName,
        registeredOffice: latest.current.registeredOffice.trim() ? previous.registeredOffice : reply.business.registeredOffice,
      };
      onFound(reply.business);
      setResult(reply.business.legalName && reply.business.registeredOffice ? 'verified' : 'limited');
    } catch {
      if (request.current === controller) setResult('unavailable');
    } finally {
      clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  return <details className="smart-business">
    <summary><Building2 size={17} aria-hidden="true"/>{tr('Dati aziendali (facoltativi)')}</summary>
    <div className="smart-business-content">
      <label htmlFor={id}>{tr('Partita IVA')}</label>
      <div className="smart-lookup-row">
        <input id={id} onChange={event => changeVat(event.currentTarget.value.toUpperCase())}
          aria-describedby={id + '-help'} aria-invalid={result === 'invalid' || undefined}
          autoCapitalize="characters" spellCheck={false} autoComplete="off"
          value={value.vatNumber} placeholder="IT 00000000000" maxLength={40} className={inputClass} />
        <button type="button" className="smart-lookup-button" onClick={lookup}
          disabled={!value.vatNumber.trim() || result === 'loading'}>
          <Search size={16} aria-hidden="true"/>{tr('Cerca azienda')}
        </button>
      </div>
      <small id={id + '-help'}>{tr('La ricerca invia solo la partita IVA a VIES, il servizio della Commissione europea.')}</small>
      <small role="status" className={result === 'invalid' ? 'smart-field-error' : undefined}>{result ? tr(messages[result]) : ''}</small>
      <label>{tr('Ragione sociale')}<input autoComplete="organization" value={value.legalName}
        maxLength={200} className={inputClass} onChange={event => onChange({vatNumber: value.vatNumber, legalName: event.currentTarget.value, registeredOffice: value.registeredOffice})}/></label>
      <label>{tr('Sede legale')}<input autoComplete="street-address" value={value.registeredOffice}
        maxLength={300} className={inputClass} onChange={event => onChange({vatNumber: value.vatNumber, legalName: value.legalName, registeredOffice: event.currentTarget.value})}/></label>
    </div>
  </details>;
}
