import { Client, Order } from '@cms/types';

export interface OrderClientFormData {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  clientCity: string;
  clientZip: string;
  clientProvince: string;
  clientTaxId: string;
}

export function clientDisplayName(client: Client): string {
  if (client.type === 'PRIVATE') {
    return `${client.name || ''} ${client.surname || ''}`.trim();
  }
  return client.name || '';
}

export function clientFormFromSources(client?: Client, order?: Order): OrderClientFormData {
  if (client) {
    return {
      clientName: clientDisplayName(client),
      clientPhone: client.phone || order?.clientPhone || '',
      clientEmail: client.email || order?.clientEmail || '',
      clientAddress: client.address || order?.clientAddress || '',
      clientCity: client.city || order?.clientCity || '',
      clientZip: client.zip || order?.clientZip || '',
      clientProvince: client.province || order?.clientProvince || '',
      clientTaxId:
        client.type === 'PRIVATE'
          ? client.taxId || order?.clientTaxId || ''
          : client.vatNumber || order?.clientTaxId || '',
    };
  }

  return {
    clientName: order?.clientName || '',
    clientPhone: order?.clientPhone || '',
    clientEmail: order?.clientEmail || '',
    clientAddress: order?.clientAddress || '',
    clientCity: order?.clientCity || '',
    clientZip: order?.clientZip || '',
    clientProvince: order?.clientProvince || '',
    clientTaxId: order?.clientTaxId || '',
  };
}

function parsePrivateName(fullName: string): { name: string; surname?: string } {
  const trimmed = fullName.trim();
  if (!trimmed) return { name: '' };
  const spaceIdx = trimmed.indexOf(' ');
  if (spaceIdx === -1) return { name: trimmed };
  return {
    name: trimmed.slice(0, spaceIdx),
    surname: trimmed.slice(spaceIdx + 1).trim() || undefined,
  };
}

function emptyToUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function clientPayloadFromForm(
  form: OrderClientFormData,
  currentClient: Client,
): Partial<Client> {
  const phone = emptyToUndefined(form.clientPhone);
  const email = emptyToUndefined(form.clientEmail);
  const address = emptyToUndefined(form.clientAddress);
  const city = emptyToUndefined(form.clientCity);
  const zip = emptyToUndefined(form.clientZip);
  const province = emptyToUndefined(form.clientProvince);

  if (currentClient.type === 'COMPANY') {
    return {
      type: currentClient.type,
      name: form.clientName.trim() || currentClient.name,
      vatNumber: emptyToUndefined(form.clientTaxId),
      phone,
      email,
      address,
      city,
      zip,
      province,
    };
  }

  const { name, surname } = parsePrivateName(form.clientName);
  return {
    type: currentClient.type,
    name: name || currentClient.name,
    surname,
    taxId: emptyToUndefined(form.clientTaxId),
    phone,
    email,
    address,
    city,
    zip,
    province,
  };
}

export function orderClientSnapshotFromForm(form: OrderClientFormData): Pick<
  Order,
  | 'clientName'
  | 'clientPhone'
  | 'clientEmail'
  | 'clientAddress'
  | 'clientCity'
  | 'clientZip'
  | 'clientProvince'
  | 'clientTaxId'
> {
  return {
    clientName: form.clientName.trim(),
    clientPhone: emptyToUndefined(form.clientPhone),
    clientEmail: emptyToUndefined(form.clientEmail),
    clientAddress: emptyToUndefined(form.clientAddress),
    clientCity: emptyToUndefined(form.clientCity),
    clientZip: emptyToUndefined(form.clientZip),
    clientProvince: emptyToUndefined(form.clientProvince),
    clientTaxId: emptyToUndefined(form.clientTaxId),
  };
}
