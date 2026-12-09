import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..');
const files=[...new Set(execFileSync('git',['-C',root,'ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean))];
const findings=[];let total=0;
for(const relative of files){
 const file=path.join(root,relative),stat=await fs.stat(file).catch(()=>null);if(!stat?.isFile())continue;
 total+=stat.size;
 if(stat.size>95*1024*1024)findings.push({file:relative,reason:'File exceeds 95 MiB'});
 if(/(^|\/)\.env(?:\.|$)/.test(relative)&&!relative.endsWith('.env.example')&&!relative.endsWith('supabase.env.example'))findings.push({file:relative,reason:'Environment file'});
 if(/\.(?:sqlite|db|pem|key|p12|zip|7z)$/i.test(relative))findings.push({file:relative,reason:'Database, credential or archive file'});
 if(!/\.(?:ts|tsx|js|jsx|mjs|json|md|toml|yml|yaml|txt|example)$/i.test(relative)||stat.size>3*1024*1024)continue;
 const text=await fs.readFile(file,'utf8');
 if(/(?<![A-Za-z0-9_])(?:sk-proj-|sk-|ghp_|github_pat_|sb_secret_)[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text))findings.push({file:relative,reason:'Possible credential; inspect before publishing'});
}
console.log(JSON.stringify({files:files.length,megabytes:Math.round(total/1024/1024*10)/10,findings},null,2));
if(findings.length)process.exitCode=1;
