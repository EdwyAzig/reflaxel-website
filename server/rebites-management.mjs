import {createHmac,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';

const lifetime=2*60*60,cookieName='reflaxel_studio_session';
const equal=(a,b)=>a.length===b.length&&timingSafeEqual(a,b);
export function passwordHash(password,salt=randomBytes(16).toString('hex')){return salt+':'+scryptSync(password,salt,64).toString('hex');}
function verifyPassword(password,encoded){try{const [salt,hash]=encoded.split(':');return Boolean(salt&&/^[a-f0-9]{128}$/.test(hash)&&equal(Buffer.from(hash,'hex'),scryptSync(password,salt,64)));}catch{return false;}}
const response=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
class ApiError extends Error{constructor(message,status=400){super(message);this.status=status;}}
function configuration(env){
 const email=env.REFLAXEL_MANAGEMENT_EMAIL?.trim().toLowerCase(),hash=env.REFLAXEL_MANAGEMENT_PASSWORD_HASH,secret=env.REFLAXEL_MANAGEMENT_SESSION_SECRET;
 const url=env.REBITES_SUPABASE_URL?.trim(),key=env.REBITES_SUPABASE_SERVICE_ROLE_KEY?.trim();
 const origins=(env.REFLAXEL_MANAGEMENT_ORIGINS||'https://reflaxel.com,https://www.reflaxel.com,http://127.0.0.1:5174,http://localhost:5174').split(',').map(s=>s.trim()).filter(Boolean);
 let project='';try{const parsed=new URL(url);if(parsed.protocol==='https:'&&/^[a-z0-9]+\.supabase\.co$/.test(parsed.hostname))project=parsed.hostname;}catch{/* Unconfigured server. */}
 const authConfigured=Boolean(email&&hash&&secret?.length>=32);
 return{email,hash,secret,url,key,project,origins,authConfigured,configured:Boolean(authConfigured&&project&&key)};
}
function signature(payload,cfg){return createHmac('sha256',cfg.secret).update(cfg.hash).update('\0').update(payload).digest('base64url');}
function session(request,cfg,now){try{
 const token=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
 if(!token||token.length>2048)return null;const [payload,sig]=token.split('.');
 if(!payload||!sig||!equal(Buffer.from(sig),Buffer.from(signature(payload,cfg))))return null;
 const value=JSON.parse(Buffer.from(payload,'base64url').toString());
 return value.email===cfg.email&&value.project===cfg.project&&Number.isSafeInteger(value.expires)&&value.expires>now&&value.expires<=now+lifetime*1000?value:null;
}catch{return null;}}
function sessionCookie(value,request,clear=false){return `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${clear?0:lifetime}${new URL(request.url).protocol==='https:'?'; Secure':''}`;}
function safeUser(user){return{id:user.id,email:user.email,createdAt:user.created_at};}

/** Privileged SDK and operator credentials remain on the Reflaxel server. */
export function createRebitesManagementHandler({environment=()=>process.env,clock=()=>Date.now(),clientFactory}={}){
 const failures=new Map();let cachedKey='',cachedClient;
 function client(cfg){if(clientFactory)return clientFactory(cfg);const id=cfg.url+'\n'+cfg.key;if(id!==cachedKey){cachedClient=createClient(cfg.url,cfg.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})}});cachedKey=id;}return cachedClient;}
 async function findUser(api,email,clientId){
  for(let page=1;page<=100;page++){
   const {data,error}=await api.auth.admin.listUsers({page,perPage:100});
   if(error)throw new ApiError('Il collegamento a REBITES non è disponibile. Riprova.',502);
   const assigned=data.users.find(u=>u.app_metadata?.reflaxel_client_id===clientId);
   if(assigned&&assigned.email?.toLowerCase()!==email)throw new ApiError('Questa anagrafica ha già un account con un’altra email. Nessun nuovo accesso è stato creato.',409);
   const found=data.users.find(u=>u.email?.toLowerCase()===email);if(found)return found;
   if(data.users.length<100)return null;
  }
  throw new ApiError('Impossibile verificare l’account. Contatta l’amministrazione.',503);
 }
 return async function handle(request){
  try{
   const cfg=configuration(environment()),url=new URL(request.url),action=url.pathname.split('/').filter(Boolean).at(-1);
   if(!cfg.origins.includes(url.origin))throw new ApiError('Origine non autorizzata.',403);
   if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)throw new ApiError('Origine non autorizzata.',403);
   if(!['GET','POST'].includes(request.method))return response({error:'Metodo non disponibile.'},405);
   const logged=cfg.authConfigured?session(request,cfg,clock()):null;
   if(action==='session'&&request.method==='GET')return response({configured:cfg.authConfigured,rebitesConfigured:cfg.configured,authenticated:Boolean(logged),email:logged?cfg.email:null,project:logged?cfg.project:null});
   if(!cfg.authConfigured)throw new ApiError('L’accesso del gestionale Reflaxel deve essere configurato.',503);
   if(request.method!=='POST')throw new ApiError('Operazione non disponibile.',405);
   const raw=await request.text();if(raw.length>12000)throw new ApiError('Richiesta troppo grande.',413);
   let body;try{body=JSON.parse(raw);}catch{throw new ApiError('Richiesta non valida.');}
   if(!body||typeof body!=='object'||Array.isArray(body))throw new ApiError('Richiesta non valida.');
   if(action==='login'){
    const bucket=failures.get(cfg.email);if(bucket&&bucket.until>clock()&&bucket.count>=8)throw new ApiError('Troppi tentativi. Riprova tra quindici minuti.',429);
    const email=typeof body.email==='string'?body.email.trim().toLowerCase():'',password=typeof body.password==='string'&&body.password.length<=200?body.password:'';
    const valid=verifyPassword(password,cfg.hash)&&email===cfg.email;
    if(!valid){const previous=bucket&&bucket.until>clock()?bucket:{count:0,until:clock()+15*60000};failures.set(cfg.email,{...previous,count:previous.count+1});throw new ApiError('Email o password non valide.',401);}
    failures.delete(cfg.email);
    const payload=Buffer.from(JSON.stringify({email:cfg.email,project:cfg.project,expires:clock()+lifetime*1000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
    return response({authenticated:true,email:cfg.email,project:cfg.project},200,{'Set-Cookie':sessionCookie(payload+'.'+signature(payload,cfg),request)});
   }
   if(!logged)throw new ApiError('Accedi con l’account del gestionale Reflaxel.',401);
   if(action==='logout')return response({authenticated:false},200,{'Set-Cookie':sessionCookie('',request,true)});
   if(!cfg.configured)throw new ApiError('Il collegamento server a REBITES deve essere configurato.',503);
   if(action!=='accounts')throw new ApiError('Operazione non disponibile.',404);
   const email=typeof body.email==='string'?body.email.trim().toLowerCase():'',name=typeof body.name==='string'?body.name.trim():'';
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>150||name.length<1||name.length>200||!/^[a-f0-9-]{36}$/i.test(body.clientId??''))throw new ApiError('Controlla nome ed email del cliente.');
   if(body.confirm!==true)throw new ApiError('Conferma i dati del cliente prima di creare l’account.');
   const api=client(cfg),existing=await findUser(api,email,body.clientId);
   if(existing){
    if(existing.app_metadata?.reflaxel_client_id!==body.clientId)throw new ApiError('Esiste già un account con questa email. Nessuna credenziale è stata modificata.',409);
    return response({account:safeUser(existing),created:false,loginUrl:'https://bites.reflaxel.com'});
   }
   const password=randomBytes(24).toString('base64url')+'!aA9';
   const {data,error}=await api.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:name},app_metadata:{reflaxel_client_id:body.clientId,managed_by:'reflaxel-studio'}});
   if(error||!data?.user){const duplicate=['email_exists','user_already_exists'].includes(error?.code)||error?.status===409;throw new ApiError(duplicate?'Esiste già un account con questa email. Controlla prima di riprovare.':'Creazione non riuscita. Riprova per verificare lo stato dell’account.',duplicate?409:502);}
   return response({account:safeUser(data.user),created:true,initialPassword:password,loginUrl:'https://bites.reflaxel.com'},201);
  }catch(error){return response({error:error instanceof ApiError?error.message:'Collegamento non disponibile. Riprova.'},error instanceof ApiError?error.status:503);}
 };
}

export function rebitesManagementPlugin(environment){
 return{name:'reflaxel-rebites-management',apply:'serve',configureServer(server){
  const localHosts=()=>{const address=server.httpServer?.address();const port=address&&typeof address==='object'?address.port:server.config.server.port;return ['127.0.0.1:'+port,'localhost:'+port];};
  const handle=createRebitesManagementHandler({environment:()=>{
   const env=environment();
   return {...env,REFLAXEL_MANAGEMENT_ORIGINS:[env.REFLAXEL_MANAGEMENT_ORIGINS,...localHosts().map(host=>'http://'+host)].filter(Boolean).join(',')};
  }});
  server.middlewares.use(async(req,res,next)=>{
   if(!req.url?.startsWith('/api/management/rebites/'))return next();
   try{
    const host=req.headers.host;if(!localHosts().includes(host)){res.writeHead(403);res.end();return;}
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>12000){res.writeHead(413);res.end();return;}chunks.push(chunk);}
    const request=new Request('http://'+host+req.url,{method:req.method,headers:req.headers,...(req.method!=='GET'&&req.method!=='HEAD'?{body:Buffer.concat(chunks)}:{})});
    const result=await handle(request);res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));
   }catch{res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({error:'Collegamento non disponibile. Riprova.'}));}
  });
 }};
}
