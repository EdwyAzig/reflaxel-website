import { AsYouType, parsePhoneNumberFromString } from 'libphonenumber-js';

const extension = /(?:\s*(?:ext\.?|int\.?|x|#|;ext=)\s*\d+)\s*$/i;

function phoneSource(value: string) {
  return value.trim().replace(/^tel:/i, '').replace(/^00(?=\d)/, '+');
}

export function formatPhoneInput(value: string) {
  const raw = phoneSource(value);
  if (!raw || raw === '+' || raw === '00' || extension.test(raw)) return raw;
  if (!/^[+\d\s().-]+$/.test(raw)) return raw;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return raw;
  return new AsYouType().input(raw.startsWith('+') ? '+' + digits : '+39' + digits);
}

export function completePhoneInput(value: string) {
  const raw = phoneSource(value);
  if (!raw || raw === '+39') return '';
  if (extension.test(raw)) return raw;
  return formatPhoneInput(raw);
}

export function isValidPhone(value: string) {
  const phone = completePhoneInput(value);
  if (!phone) return true;
  return parsePhoneNumberFromString(phone.replace(extension, ''), {defaultCountry: 'IT', extract: false})?.isValid() ?? false;
}

const providerTypos: Readonly<Record<string, string>> = {
  'gamil.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'yaho.com': 'yahoo.com',
};

export function suggestEmail(value: string) {
  const match = value.trim().match(/^([^\s@]+)@([^\s@]+)$/);
  if (!match || !Object.hasOwn(providerTypos, match[2].toLowerCase())) return '';
  return match[1] + '@' + providerTypos[match[2].toLowerCase()];
}
