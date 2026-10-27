import {build} from 'esbuild';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
/** Bundle actual sources, including translations, for Node assertions. */
export async function loadSource(relative,cacheKey=''){
 const result=await build({entryPoints:[path.resolve(root,relative)],bundle:true,write:false,platform:'node',format:'esm',target:'es2022',alias:{'@':path.join(root,'src')},logLevel:'silent'});
 return import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64')+'#'+cacheKey);
}
