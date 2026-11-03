import {CmsRepository} from './repository.ts';
import {CmsError} from './types.ts';
import type {CmsContext} from './runtime-contract.ts';
import type {Source} from './types.ts';
export function createCmsHandlers(getCmsContext:(request:Request)=>Promise<CmsContext>,catalog:{articles:any[];sources:Source[]}){
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function failure(e:unknown){if(e instanceof CmsError)return json({error:e.message},e.status);console.error('CMS operation failed',e);return json({error:'操作暂时失败，请稍后重试。'},500);}
async function GET(request:Request){try{
const context=await getCmsContext(request),r=new CmsRepository(context.db),url=new URL(request.url),resource=url.searchParams.get('resource')||'public',user=context.user;
const actor=await r.memberFor(user);
if(resource==='session')return json({user,actor,auth:context.auth,initialized:await r.initialized(),setupAllowed:!!user&&user.email.toLowerCase()===context.ownerEmail.toLowerCase()});
if(resource==='public'){const articles=await r.articles(true);const ids=new Set(articles.flatMap(a=>a.source_ids));return json({articles,collectionCount:await r.collectionCount(),sources:(await r.sources()).filter(s=>ids.has(s.id))});}
if(!actor)throw new CmsError(user?403:401,'请使用获授权的成员账号登录。');
if(resource==='articles')return json({articles:await r.articles(),collectionCount:await r.collectionCount(),sources:await r.sources(),actor});
if(resource==='sources')return json({sources:await r.sources()});
if(resource==='members')return json({members:await r.members(actor)});
if(resource==='history')return json({history:await r.history(url.searchParams.get('id')||'')});
if(resource==='backup'){if(actor.role!=='admin')throw new CmsError(403,'仅管理员可导出备份。');return json({schema_version:1,exported_at:new Date().toISOString(),articles:await r.articles(),sources:await r.sources()});}
throw new CmsError(400,'未知资源。');
}catch(e){return failure(e);}}
async function POST(request:Request){try{
const initialContext=await getCmsContext(request);
if(request.headers.get('origin')!==initialContext.origin)throw new CmsError(403,'请从本站页面提交操作。');
const body=await request.text();if(body.length>200000)throw new CmsError(413,'提交内容过大。');
let input:any;try{input=JSON.parse(body);}catch{throw new CmsError(400,'无效的提交内容。');}
if(!input||typeof input!=='object'||Array.isArray(input))throw new CmsError(400,'无效的提交内容。');
const context=await getCmsContext(request),r=new CmsRepository(context.db),user=context.user;if(!user)throw new CmsError(401,'请先登录。');
if(input.action==='initialize'){const actor=await r.initialize(user,context.ownerEmail);await r.seed(actor,catalog);return json({ok:true,actor});}
const actor=await r.memberFor(user);if(!actor)throw new CmsError(403,'该账号没有后台权限。');
if(input.action==='seed')return json(await r.seed(actor,catalog));
if(input.action==='invite'){await r.invite(actor,input);return json({ok:true,inviteUrl:context.invite?.(actor,input.email)});}
if(input.action==='inviteLink'){if(!context.invite)throw new CmsError(400,'请使用本站登录方式。');return json({ok:true,inviteUrl:context.invite(actor,String(input.email||''))});}
if(input.action==='toggleMember'){await r.toggleMember(actor,input);return json({ok:true});}
if(input.action==='source')return json({source:await r.saveSource(actor,input)});
return json({article:await r.mutate(actor,input.action,input)});
}catch(e){return failure(e);}}

return {GET,POST};
}
