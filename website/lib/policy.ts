import {CmsError} from './types.ts';
import type {Article} from './types.ts';
export function isVisible(a:Pick<Article,'publish'|'review_status'|'archived'>){return a.publish===true&&a.review_status==='reviewed'&&!a.archived;}
export function filterArticles<T extends {title:string;body_markdown:string;summary?:string;age_months:number[];tags:string[]}>(articles:T[],f:{q?:string;month?:number|null;tag?:string}){
const q=(f.q||'').trim().toLocaleLowerCase();
return articles.filter(a=>(!q||(a.title+' '+(a.summary||'')+' '+a.body_markdown).toLocaleLowerCase().includes(q))&&(f.month==null||(a.age_months[0]<=f.month&&f.month<a.age_months[1]))&&(!f.tag||a.tags.includes(f.tag)));
}
export function authorize(role:unknown,action:string){
if(role==='admin')return;
if(role==='editor'&&['save','submit','read'].includes(action))return;
throw new CmsError(403,'你没有执行此操作的权限。');
}
export function editArticle<T extends Record<string,any>>(article:T,input:Record<string,any>):T{
const next={...article};for(const key of ['title','summary','body_markdown','age_months','tags','source_ids'])if(key in input)(next as any)[key]=input[key];
return {...next,publish:false,review_status:'needs_clinical_review',reviewer:'',reviewed_at:'',reviewer_qualification:'',review_scope:'',reviewed_content_sha256:'',content_sha256:''};
}
export function validateArticle(a:any,sources:string[]){
if(typeof a.title!=='string'||!a.title.trim()||a.title.length>120)throw new CmsError(400,'请填写 1–120 字的标题。');
if(typeof a.body_markdown!=='string'||!a.body_markdown.trim()||a.body_markdown.length>100000)throw new CmsError(400,'请填写正文，长度不超过十万字。');
if(typeof a.summary!=='string'||a.summary.length>300)throw new CmsError(400,'摘要不超过 300 字。');
if(!Array.isArray(a.age_months)||a.age_months.length!==2||!a.age_months.every(Number.isInteger)||a.age_months[0]<0||a.age_months[1]>13||a.age_months[0]>=a.age_months[1])throw new CmsError(400,'月龄区间应在 0–13 之间，结束值大于开始值。');
if(!Array.isArray(a.tags)||!a.tags.length||a.tags.length>10||a.tags.some((t:any)=>typeof t!=='string'||!t.trim()||t.length>60))throw new CmsError(400,'请至少选择一个主题。');
if(!Array.isArray(a.source_ids)||!a.source_ids.length||a.source_ids.some((id:any)=>!sources.includes(id)))throw new CmsError(400,'请选择有效的资料来源。');
return a;
}
export function safeHref(href:string,path='',paths:Record<string,string>={},preview=false):string|null{
const internal=(target:string)=>{if(!preview)return target;const url=new URL(target,'https://reader.local');url.searchParams.set('preview','1');return url.pathname+url.search+url.hash;};
const value=href.trim();if(value.startsWith('#'))return value;
if(/^https?:\/\//i.test(value)){try{const u=new URL(value);return u.username||u.password?null:u.href;}catch{return null;}}
if(value.startsWith('//')||/^[a-z][a-z0-9+.-]*:/i.test(value))return null;
if(value.startsWith('/read/'))return internal(value);
const [relative,hash]=value.split('#');const pieces=path.split('/');pieces.pop();
for(const part of relative.split('/')){if(part==='..')pieces.pop();else if(part&&part!=='.')pieces.push(part);}
const id=paths[pieces.join('/')];return id?internal('/read/'+encodeURIComponent(id)+(hash?'#'+encodeURIComponent(hash):'')):null;
}
