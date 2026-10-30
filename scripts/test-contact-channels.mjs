import assert from 'node:assert/strict';
import {loadSource} from './load-source.mjs';
const {validContactRequest:valid,contactRequestText:text,contactWhatsAppUrl:whatsapp,contactEmailUrl:email}=await loadSource('src/services/contactChannels.ts');
const sample={name:'Test & Company',company:'A + B',email:'test@example.invalid',phone:'+39 000 000000',operators:'',package:'undecided',service:'factory',message:'RE: Factory OS\n625 € alla firma\n625 € al collaudo',privacy:true};
assert.ok(valid(sample,'email'));assert.ok(valid({...sample,email:''},'whatsapp'));assert.equal(valid({...sample,email:''},'email'),false);
for(const input of [{...sample,name:''},{...sample,privacy:false},{...sample,email:'invalid'}])assert.equal(valid(input,'whatsapp'),false);
const url=new URL(whatsapp(sample));assert.equal(url.origin,'https://wa.me');assert.equal(url.pathname,'/393512924452');assert.equal(url.searchParams.get('text'),text(sample));assert.match(url.searchParams.get('text'),/625 € alla firma/);assert.match(url.searchParams.get('text'),/A \+ B/);
const mail=new URL(email(sample));assert.equal(mail.protocol,'mailto:');assert.equal(mail.pathname,'info.reflaxel@gmail.com');assert.equal(mail.searchParams.get('body'),text(sample));assert.match(mail.searchParams.get('subject'),/Test & Company/);
for(const service of ['sites','marketing','software','factory','growth','custom','ecosystem','undecided']){const request={...sample,service,program:'referral',websiteSummary:'Website selected offer',marketingSummary:'Marketing selected offer'};const body=new URL(whatsapp(request)).searchParams.get('text');assert.ok(body.includes('Website selected offer'));assert.ok(body.includes('Marketing selected offer'));assert.ok(body.includes(sample.message));}
assert.throws(()=>whatsapp({...sample,message:'x'.repeat(6100)}),/whatsapp-length/);
console.log('PASS: email/WhatsApp validation, optional email on WhatsApp, fixed destinations, correct URL encoding, complete selected offers and no external messages sent.');
