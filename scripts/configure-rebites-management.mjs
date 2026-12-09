import {readFile,writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline';
import path from 'node:path';
import {passwordHash} from '../server/rebites-management.mjs';
const root=path.resolve(import.meta.dirname,'..');
const parse=text=>Object.fromEntries(text.split(/\r?\n/).flatMap(line=>{const m=line.match(/^([A-Z][A-Z_0-9]*)=(.*)$/);return m?[[m[1],m[2].trim().replace(/^(['"])(.*)\1$/,'$2')]]:[];}));
if(process.stdin.isTTY)process.stdin.setRawMode(true);
const input=createInterface({input:process.stdin,terminal:false});
console.log('Configurazione: invia una riga JSON tramite stdin. Nessuna credenziale viene stampata.');
input.once('line',async line=>{input.close();if(process.stdin.isTTY)process.stdin.setRawMode(false);process.stdin.pause();try{
 const values=JSON.parse(line);line='';
 if(typeof values.email!=='string'||typeof values.password!=='string'||values.password.length<10)throw Error('Credenziali operatore non valide.');
 const backend=parse(await readFile(path.resolve(root,'../kebab-systems-main/webapp/.env'),'utf8'));
 if(!backend.SUPABASE_URL||!backend.SUPABASE_SERVICE_ROLE_KEY)throw Error('Configurazione server REBITES assente.');
 const file=path.join(root,'.env.local');let current=await readFile(file,'utf8').catch(()=>''),previous=parse(current);
 const saved={REFLAXEL_MANAGEMENT_EMAIL:values.email.trim().toLowerCase(),REFLAXEL_MANAGEMENT_PASSWORD_HASH:passwordHash(values.password),REFLAXEL_MANAGEMENT_SESSION_SECRET:previous.REFLAXEL_MANAGEMENT_SESSION_SECRET||randomBytes(48).toString('hex'),REBITES_SUPABASE_URL:backend.SUPABASE_URL,REBITES_SUPABASE_SERVICE_ROLE_KEY:backend.SUPABASE_SERVICE_ROLE_KEY};
 values.password='';
 for(const [key,value]of Object.entries(saved)){const record=key+'='+JSON.stringify(value);const expression=new RegExp('^'+key+'=.*$','m');current=expression.test(current)?current.replace(expression,record):current.trimEnd()+'\n'+record+'\n';}
 await writeFile(file,current);console.log('Configurazione server salvata in .env.local, esclusa da Git. Password conservata solo come hash.');
}catch(error){console.error(error.message);process.exitCode=1;}});
