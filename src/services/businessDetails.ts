export interface BusinessDetails {
  vatNumber: string;
  legalName: string;
  registeredOffice: string;
}

export const emptyBusiness: BusinessDetails = {vatNumber: '', legalName: '', registeredOffice: ''};

const viesCountries = new Set('AT BE BG CY CZ DE DK EE EL ES FI FR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK XI'.split(' '));

export function readVatNumber(value: string) {
  const clean = value.toUpperCase().replace(/[\s.-]/g, '');
  const match = clean.match(/^([A-Z]{2})?([A-Z0-9]{2,12})$/);
  if (!match) return null;
  const countryCode = match[1] === 'GR' ? 'EL' : match[1] || 'IT';
  const vatNumber = match[2];
  if (!viesCountries.has(countryCode) || !/\d/.test(vatNumber)) return null;
  if (countryCode === 'IT') {
    if (!/^\d{11}$/.test(vatNumber) || /^0+$/.test(vatNumber)) return null;
    const sum = Array.from(vatNumber.slice(0, 10), Number).reduce((total, digit, index) => {
      const weighted = digit * (index % 2 + 1);
      return total + (weighted > 9 ? weighted - 9 : weighted);
    }, 0);
    if ((10 - sum % 10) % 10 !== Number(vatNumber[10])) return null;
  }
  return {countryCode, vatNumber, normalized: countryCode + vatNumber};
}

export function fillBusinessBlanks(current: BusinessDetails, found: BusinessDetails): BusinessDetails {
  if (readVatNumber(current.vatNumber)?.normalized !== found.vatNumber) return current;
  return {
    vatNumber: found.vatNumber,
    legalName: current.legalName.trim() ? current.legalName : found.legalName,
    registeredOffice: current.registeredOffice.trim() ? current.registeredOffice : found.registeredOffice,
  };
}
