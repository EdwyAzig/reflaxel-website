import fs from 'node:fs/promises';
import path from 'node:path';
import ts from 'typescript';
const root=path.resolve(import.meta.dirname,'..');
const scopes=['src/pages','src/sections','src/components','src/data','src/portal','src/management','src/studio'];
export const normalize=text=>text.replace(/\s+/g,' ').trim();
const ignored=new Set(['routes.ts','lexyMotionLibrary.ts']);
export async function sourceFiles(){const files=[];async function walk(dir){for(const item of await fs.readdir(path.join(root,dir),{withFileTypes:true})){const rel=dir+'/'+item.name;if(item.isDirectory())await walk(rel);else if(/\.tsx?$/.test(rel)&&(!ignored.has(item.name)||rel==='src/studio/engine.ts'||rel==='src/portal/connection.ts')&&!rel.endsWith('/content/en.ts'))files.push(rel);}}for(const scope of scopes)await walk(scope);return files;}
export function eligible(node){
 if(ts.isJsxText(node))return !!normalize(node.text);
 if(!ts.isStringLiteral(node)&&!ts.isNoSubstitutionTemplateLiteral(node)&&!ts.isTemplateHead(node)&&!ts.isTemplateMiddle(node)&&!ts.isTemplateTail(node))return false;
 const p=node.parent;
 if(ts.isCallExpression(p)&&p.expression.getText()==='tr')return false;
 if(ts.isImportDeclaration(p)||ts.isExportDeclaration(p)||ts.isLiteralTypeNode(p)||ts.isImportTypeNode(p)||ts.isPropertyAccessExpression(p))return false;
 if(ts.isPropertyAssignment(p)&&p.name===node||ts.isPropertySignature(p)||ts.isElementAccessExpression(p)&&p.argumentExpression===node)return false;
 if(ts.isJsxAttribute(p)&&!['alt','title','placeholder','aria-label','aria-description','label','hint','help','text','detail','note','children','message','emptyText','emptyTitle','subtitle','description','buttonText','tooltip','loadingText','errorMessage','caption','kicker','eyebrow','benefit'].includes(p.name.getText()))return false;
 if(ts.isPropertyAssignment(p)&&/^(id|key|href|to|src|image|className|class|icon|color|ink|paper|path|route|role|status|kind|type|service|category|value|font)$/i.test(p.name.getText())&&!/\s/.test(node.text))return false;
 if(ts.isBinaryExpression(p)&&[ts.SyntaxKind.EqualsEqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsEqualsToken,ts.SyntaxKind.EqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsToken].includes(p.operatorToken.kind))return false;
 return true;
}
if(process.argv[1]===import.meta.filename){
 const entries=new Map();
 for(const file of await sourceFiles()){
  const source=await fs.readFile(path.join(root,file),'utf8'),ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  function visit(node){if(eligible(node)){const text=normalize(node.text);const visible=ts.isJsxText(node)||ts.isJsxAttribute(node.parent);if(/[a-zA-ZÀ-ž]/.test(text)&&(visible||!/^[@#/.]|^https?:|^mailto:/.test(text)&&(!/^[\w-]+$/.test(text)||/^[A-ZÀ-Ž]/.test(text))&&!/^(rf-|mk-|sw-|rm-|ca-|bg-|text-|flex|grid|col-|mt-|mb-|px-|py-|border-|rounded-|hover:)/.test(text))){if(!entries.has(text))entries.set(text,new Set());entries.get(text).add(file);}}ts.forEachChild(node,visit);}visit(ast);
 }
 const previous=JSON.parse(await fs.readFile(path.join(root,'artifacts/i18n-inventory.json'),'utf8').catch(()=>'[]'));
 const known=new Set(previous.map(row=>row.source));
 const list=[...previous,...[...entries].filter(([source])=>!known.has(source)).map(([source,files],index)=>({id:previous.length+index,source,files:[...files]}))];
 await fs.mkdir(path.join(root,'artifacts'),{recursive:true});await fs.writeFile(path.join(root,'artifacts/i18n-inventory.json'),JSON.stringify(list,null,2));
 console.log(list.length+' candidate strings');
 const groups={};for(const row of list){const key=row.files[0].startsWith('src/data/content')?'legacy-content':row.files[0].split('/').slice(0,3).join('/');groups[key]=(groups[key]||0)+1;}console.log(groups);
}
