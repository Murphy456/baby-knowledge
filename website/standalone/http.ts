import {CmsError} from '../lib/types.ts';
import type {Source} from '../lib/types.ts';
import type {CmsRepository} from '../lib/repository.ts';
import type {AuthStore} from './auth.ts';

const respond=(body:unknown,status=200,headers:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export function sessionToken(request:Request){return request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith('bk_session='))?.slice(11);}
async function readInput(request:Request){
 if(Number(request.headers.get('content-length'))>8192)throw new CmsError(413,'提交内容过大。');
 const reader=request.body?.getReader();if(!reader)throw new CmsError(400,'缺少提交内容。');
 const chunks:Uint8Array[]=[];let bytes=0;
 try{while(true){const chunk=await reader.read();if(chunk.done)break;bytes+=chunk.value.byteLength;if(bytes>8192){await reader.cancel();throw new CmsError(413,'提交内容过大。');}chunks.push(chunk.value);}}finally{reader.releaseLock();}
 const all=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){all.set(chunk,offset);offset+=chunk.length;}
 try{const input=JSON.parse(new TextDecoder().decode(all));if(!input||typeof input!=='object'||Array.isArray(input))throw Error();return input;}catch{throw new CmsError(400,'无效的提交内容。');}
}
export function createAuthHandler(options:{auth:AuthStore;repo:CmsRepository;catalog:{articles:any[];sources:Source[]};secure:boolean;origin?:string;clientKey?:(r:Request)=>string}){
 const {auth,repo,catalog,secure}=options;
 return async function handle(request:Request){try{
  if(request.method==='GET')return respond({initialized:await repo.initialized()});
  if(request.method!=='POST')return respond({error:'请使用 POST 提交。'},405,{'Allow':'GET, POST'});
  if(request.headers.get('origin')!==(options.origin||new URL(request.url).origin))throw new CmsError(403,'请从本站页面提交操作。');
  const input=await readInput(request);
  const cookie=(value:string,maxAge:number)=>`bk_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure?'; Secure':''}`;
  if(input.action==='logout'){auth.logout(sessionToken(request));return respond({ok:true},200,{'Set-Cookie':cookie('',0)});}
  auth.limitClient(options.clientKey?.(request)||'shared');
  let session;
  if(input.action==='setup'){
   session=await auth.setup(input.secret,input.email,input.password);
   const actor=await repo.memberFor(session.user);if(!actor)throw new CmsError(403,'管理员创建失败。');
   await repo.seed(actor,catalog);
  }else if(input.action==='login')session=await auth.login(input.email,input.password);
  else if(input.action==='accept')session=await auth.accept(input.token,input.password);
  else throw new CmsError(400,'无效操作。');
  return respond({ok:true},200,{'Set-Cookie':cookie(session.token,7*24*60*60)});
 }catch(e){return e instanceof CmsError?respond({error:e.message},e.status):respond({error:'操作暂时失败，请稍后重试。'},500);}};
}
