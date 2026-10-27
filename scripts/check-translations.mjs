import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
import {sourceFiles,normalize} from './i18n-inventory.mjs';
const root=path.resolve(import.meta.dirname,'..');
const catalog=JSON.parse(await fs.readFile(path.join(root,'src/i18n/catalog.json'),'utf8'));
const keys=new Set(catalog.map(row=>normalize(row[0]))),missing=[],raw=[];
const unchanged=new Set(['Growth Hub','Growth Hub ↗','RE: Flaxel · EDO Industries','RE: FLAXEL /','Rossi — € 2.340','RE: Flaxel','Fatture in Cloud','Danea','&lt;/&gt;','RE:','RF','Aa','PNG','JPG','px','RE','by Flaxel','RE: CREATIVE STUDIO / 01']);
for(const row of catalog)if(row.length!==3||row.some(value=>typeof value!=='string'||!value.trim()))throw new Error('Incomplete translation: '+row[0]);
for(const file of await sourceFiles()){
 if(file.includes('/content/')||file.endsWith('Seo.tsx')||file.endsWith('LanguageSwitcher.tsx'))continue;
 const source=await fs.readFile(path.join(root,file),'utf8'),ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 function visit(node){
  if(ts.isCallExpression(node)&&node.expression.getText()==='tr'&&node.arguments.length&&ts.isStringLiteral(node.arguments[0])){const text=normalize(node.arguments[0].text);if(text&&!keys.has(text))missing.push({file,text});}
  if(ts.isJsxText(node)&&/[a-zA-ZÀ-ž]/.test(node.text)&&!keys.has(normalize(node.text))&&!unchanged.has(normalize(node.text)))raw.push({file,text:normalize(node.text)});
  if(ts.isCallExpression(node)&&/\.(createElement|querySelector|querySelectorAll|closest|getAttribute|setAttribute|getItem|setItem)$/.test(node.expression.getText())&&node.arguments.some(argument=>ts.isCallExpression(argument)&&argument.expression.getText()==='tr'))missing.push({file,text:'Technical identifier must not be translated: '+node.getText()});
  ts.forEachChild(node,visit);
 }visit(ast);
}
console.log(JSON.stringify({translations:catalog.length,duplicateKeys:catalog.length-keys.size,missing,untranslatedJsx:raw},null,2));
if(missing.length||raw.length||catalog.length!==keys.size)process.exitCode=1;
