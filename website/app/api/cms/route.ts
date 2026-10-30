import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {CmsRepository} from '../../../lib/repository';
import {CmsError} from '../../../lib/types';
import catalog from '../../../data/catalog.json';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function repo(){if(!env.DB)throw new CmsError(503,'数据库尚未连接。');return new CmsRepository(env.DB);}
function failure(e:unknown){if(e instanceof CmsError)return json({error:e.message},e.status);console.error('CMS operation failed',e);return json({error:'操作暂时失败，请稍后重试。'},500);}
export async function GET(request:Request){try{
const r=repo(),url=new URL(request.url),resource=url.searchParams.get('resource')||'public',user=await getChatGPTUser();
const actor=await r.memberFor(user);
if(resource==='session')return json({user,actor,initialized:await r.initialized(),setupAllowed:!!user&&user.email.toLowerCase()===ownerEmail(request).toLowerCase()});
if(resource==='public'){const articles=await r.articles(true);const ids=new Set(articles.flatMap(a=>a.source_ids));return json({articles,collectionCount:await r.collectionCount(),sources:(await r.sources()).filter(s=>ids.has(s.id))});}
if(!actor)throw new CmsError(user?403:401,'请使用获授权的成员账号登录。');
if(resource==='articles')return json({articles:await r.articles(),collectionCount:await r.collectionCount(),sources:await r.sources(),actor});
if(resource==='sources')return json({sources:await r.sources()});
if(resource==='members')return json({members:await r.members(actor)});
if(resource==='history')return json({history:await r.history(url.searchParams.get('id')||'')});
if(resource==='backup'){if(actor.role!=='admin')throw new CmsError(403,'仅管理员可导出备份。');return json({schema_version:1,exported_at:new Date().toISOString(),articles:await r.articles(),sources:await r.sources()});}
throw new CmsError(400,'未知资源。');
}catch(e){return failure(e);}}
function ownerEmail(request:Request){const configured=(env as unknown as Record<string,string>).OWNER_EMAIL;if(configured)return configured;
const host=new URL(request.url).hostname;return process.env.NODE_ENV==='development'&&['localhost','127.0.0.1','[::1]'].includes(host)?'seedy@sites.test':'';}
export async function POST(request:Request){try{
if(request.headers.get('origin')!==new URL(request.url).origin)throw new CmsError(403,'请从本站页面提交操作。');
const body=await request.text();if(body.length>200000)throw new CmsError(413,'提交内容过大。');
let input:any;try{input=JSON.parse(body);}catch{throw new CmsError(400,'无效的提交内容。');}
if(!input||typeof input!=='object'||Array.isArray(input))throw new CmsError(400,'无效的提交内容。');
const r=repo(),user=await getChatGPTUser();if(!user)throw new CmsError(401,'请先登录。');
if(input.action==='initialize'){const actor=await r.initialize(user,ownerEmail(request));await r.seed(actor,catalog);return json({ok:true,actor});}
const actor=await r.memberFor(user);if(!actor)throw new CmsError(403,'该账号没有后台权限。');
if(input.action==='seed')return json(await r.seed(actor,catalog));
if(input.action==='invite'){await r.invite(actor,input);return json({ok:true});}
if(input.action==='toggleMember'){await r.toggleMember(actor,input);return json({ok:true});}
if(input.action==='source')return json({source:await r.saveSource(actor,input)});
return json({article:await r.mutate(actor,input.action,input)});
}catch(e){return failure(e);}}
