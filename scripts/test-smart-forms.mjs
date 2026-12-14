import assert from 'node:assert/strict';
import { loadSource } from './load-source.mjs';

const { formatPhoneInput, completePhoneInput, isValidPhone, suggestEmail } = await loadSource('src/services/contactInput.ts');
const { readVatNumber, fillBusinessBlanks } = await loadSource('src/services/businessDetails.ts');
const { default: lookup } = await loadSource('netlify/functions/company-lookup.mts');
const { contactKind, contactSubject } = await loadSource('src/data/contactFields.ts');

assert.equal(formatPhoneInput('3512924452'), '+39 351 292 4452');
assert.equal(formatPhoneInput('0039 (011) 1234567'), '+39 011 123 4567');
assert.equal(formatPhoneInput('+447911123456'), '+44 7911 123456');
assert.equal(completePhoneInput('+39'), '');
assert.equal(isValidPhone('351292'), false);
assert.equal(isValidPhone('+39 011 1234567 int. 5'), true);
assert.equal(suggestEmail('persona@gmial.com'), 'persona@gmail.com');
assert.equal(suggestEmail('persona@miaimpresa.it'), '');
assert.equal(readVatNumber('IT 01234567897')?.normalized, 'IT01234567897');
assert.equal(readVatNumber('IT 01234567890'), null);
assert.equal(readVatNumber('00000000000'), null);
assert.equal(readVatNumber('RO12345678')?.countryCode, 'RO');
assert.equal(readVatNumber('https://example.invalid'), null);
assert.equal(contactKind({service: 'software', source: 'rebites-trial'}), 'rebites');
assert.equal(contactKind({service: 'software', program: 'REBITES'}), 'rebites');
assert.equal(contactSubject('growth'), '[RE: Flaxel] Growth Hub');

const manual = {vatNumber: '01234567897', legalName: 'Nome scritto a mano', registeredOffice: ''};
const found = {vatNumber: 'IT01234567897', legalName: 'Ragione sociale di prova', registeredOffice: 'Via di prova'};
assert.deepEqual(fillBusinessBlanks(manual, found), {...found, legalName: manual.legalName});
assert.equal(fillBusinessBlanks({...manual, vatNumber: 'RO12345678'}, found).vatNumber, 'RO12345678');

const originalFetch = globalThis.fetch;
let calls = 0;
const request = (vatNumber, headers = {}) => new Request('https://example.invalid/api/company-lookup', {
  method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify({vatNumber}),
});
function viesMock(response) {
  globalThis.fetch = async (target, options) => {
    calls += 1;
    assert.equal(target, 'https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number');
    assert.deepEqual(JSON.parse(options.body), {countryCode:'IT', vatNumber:'01234567897'});
    return Response.json(response);
  };
}
try {
  viesMock({valid: true, name: found.legalName, address: found.registeredOffice});
  assert.equal((await lookup(request('123'))).status, 400);
  assert.equal((await lookup(request(found.vatNumber, {'sec-fetch-site':'cross-site'}))).status, 403);
  assert.equal(calls, 0);
  const successful = await lookup(request(found.vatNumber));
  assert.equal(successful.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await successful.json(), {status:'verified', business:found});

  viesMock({valid: true, name: '---', address: '***'});
  assert.deepEqual((await (await lookup(request(found.vatNumber))).json()).business,
    {...found, legalName:'', registeredOffice:''});
  viesMock({valid:false, actionSucceed:false, errorWrappers:[{error:'MS_UNAVAILABLE'}]});
  assert.equal((await lookup(request(found.vatNumber))).status, 503);
  viesMock({valid:false});
  assert.deepEqual(await (await lookup(request(found.vatNumber))).json(), {status:'not_found'});
} finally {
  globalThis.fetch = originalFetch;
}
console.log('PASS: formatting, domain suggestions, VAT checks and controlled VIES responses, without external traffic.');
