import {databaseLocation} from './database-location';
import {openDatabase} from './database';
import {AuthStore} from './auth';
import {sessionToken,createAuthHandler} from './http';
import {CmsRepository} from '../lib/repository';
import type {CmsContext} from '../lib/runtime-contract';
import catalog from '../data/catalog.json';

type Runtime={db:ReturnType<typeof openDatabase>['db'];auth:AuthStore};
function publicOrigin(request:Request){
 const configured=process.env.APP_ORIGIN||(process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:'');
 if(!configured&&process.env.NODE_ENV==='production')throw Error('APP_ORIGIN is required.');
 if(!configured)return new URL(request.url).origin;
 const url=new URL(configured||request.url);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Invalid APP_ORIGIN.');
 if(process.env.NODE_ENV==='production'&&url.protocol!=='https:'&&!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('HTTPS APP_ORIGIN is required.');
 return url.origin;
}
const holder=globalThis as typeof globalThis & {__babyKnowledgeRuntime?:Runtime};
function runtime():Runtime{
 if(holder.__babyKnowledgeRuntime)return holder.__babyKnowledgeRuntime;
 const {db,sql}=openDatabase(databaseLocation(process.env));
 return holder.__babyKnowledgeRuntime={db,auth:new AuthStore(sql,{ownerEmail:process.env.OWNER_EMAIL||'',setupSecret:process.env.SETUP_TOKEN||''})};
}
export async function getCmsContext(request:Request):Promise<CmsContext>{
 const {db,auth}=runtime();
 return {db,user:auth.identity(sessionToken(request)),ownerEmail:process.env.OWNER_EMAIL||'',origin:publicOrigin(request),auth:{mode:'password',loginUrl:'/account',loginLabel:'登录内容工作台 ↗',logoutUrl:'/account?logout=1'},invite:(actor,email)=>'/account#invite='+auth.invite(actor,email)};
}
export async function handleAuth(request:Request){
 try{const {db,auth}=runtime();return await createAuthHandler({auth,repo:new CmsRepository(db),catalog,secure:process.env.NODE_ENV==='production',origin:publicOrigin(request),clientKey:process.env.RAILWAY_PROJECT_ID?(r=>r.headers.get('x-real-ip')||'railway-unknown'):undefined})(request);}
 catch{return Response.json({error:'后台尚未连接持久数据库，请联系站点管理员。'},{status:503,headers:{'Cache-Control':'no-store'}});}
}
