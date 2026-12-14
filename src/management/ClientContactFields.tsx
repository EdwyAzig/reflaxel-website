import { useState } from 'react';
import { BusinessDetailsFields } from '@/components/forms/BusinessDetailsFields';
import { EmailInput, PhoneInput } from '@/components/forms/ContactInputs';
import { emptyBusiness, fillBusinessBlanks } from '@/services/businessDetails';
import { translate as tr } from '@/i18n/core';
import type { Client } from './types';
import { Field } from './ui';

export function ClientContactFields({client, isClient}: {client?: Client; isClient: boolean}) {
  const [name, setName] = useState(client?.name);
  const [business, setBusiness] = useState(client?.business ?? emptyBusiness);

  return <>
    <Field label={tr('Nome / azienda')}>
      <input name="name" autoComplete="organization" required maxLength={200} value={name ?? business.legalName}
        onChange={event => setName(event.currentTarget.value)}/>
    </Field>
    <div className="rm-field">
      <label htmlFor="studio-client-email">Email</label>
      <EmailInput id="studio-client-email" name="email" defaultValue={client?.email}/>
    </div>
    <Field label={tr('Telefono')}><PhoneInput name="phone" defaultValue={client?.phone}/></Field>
    {!isClient && <div className="rm-wide">
      <BusinessDetailsFields value={business} onChange={setBusiness}
        onFound={found => setBusiness(current => fillBusinessBlanks(current, found))}/>
      <input type="hidden" name="vatNumber" value={business.vatNumber}/>
      <input type="hidden" name="legalName" value={business.legalName}/>
      <input type="hidden" name="registeredOffice" value={business.registeredOffice}/>
    </div>}
    <details className="rm-wide rm-client-extra" open={Boolean(client)}>
      <summary>{tr('Dati aggiuntivi (facoltativi)')}</summary>
      <div className="rm-form-grid">
        <Field label={tr('Sito web')}><input name="website" autoComplete="url" defaultValue={client?.website}/></Field>
        {!isClient && <Field label={tr('Note interne')} wide><textarea name="notes" rows={3} defaultValue={client?.notes}/></Field>}
      </div>
    </details>
  </>;
}
