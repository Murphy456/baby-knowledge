import {CmsError} from './types.ts';
import type {Actor,Article,Identity,Member,Source} from './types.ts';
import {authorize,editArticle,isVisible,validateArticle} from './policy.ts';
export interface Statement {bind(...v:any[]):Statement; first<T=any>():Promise<T|null>; all<T=any>():Promise<{results:T[]}>; run():Promise<any>}
export interface Database {prepare(sql:string):Statement;batch(statements:Statement[]):Promise<any[]>}
const now=()=>new Date().toISOString();
function parseArticle(row:any):Article{return {...JSON.parse(row.data),version:row.version,archived:!!row.archived};}
export class CmsRepository{
db:Database;constructor(db:Database){this.db=db;}
async collectionCount(){const row=await this.db.prepare('SELECT COUNT(*) AS n FROM articles WHERE archived=0').first<{n:number}>();return Number(row?.n||0);}
async initialized(){return !!await this.db.prepare("SELECT value FROM settings WHERE key='owner'").first();}
async memberFor(user:Identity|null):Promise<Actor|null>{
if(!user)return null;
let member=await this.db.prepare('SELECT * FROM members WHERE user_id=? AND active=1').bind(user.userId).first<Member>();
if(!member){const invited=await this.db.prepare('SELECT * FROM members WHERE email=? AND active=1 AND user_id IS NULL').bind(user.email.toLowerCase()).first<Member>();
if(invited){await this.db.prepare('UPDATE members SET user_id=? WHERE id=? AND user_id IS NULL AND active=1').bind(user.userId,invited.id).run();member=await this.db.prepare('SELECT * FROM members WHERE user_id=? AND active=1').bind(user.userId).first<Member>();}}
return member?{...user,role:member.role,memberId:member.id}:null;
}
async initialize(user:Identity,allowedEmail:string){
if(!allowedEmail||user.email.toLowerCase()!==allowedEmail.toLowerCase())throw new CmsError(403,'仅站点所有者可以初始化后台。');
await this.db.batch([this.db.prepare("INSERT OR IGNORE INTO settings(key,value) VALUES('owner',?)").bind(user.userId),
this.db.prepare("INSERT OR IGNORE INTO members(id,user_id,email,name,role,active) SELECT ?,?,?,?,'admin',1 WHERE EXISTS(SELECT 1 FROM settings WHERE key='owner' AND value=?)").bind(crypto.randomUUID(),user.userId,user.email.toLowerCase(),user.displayName,user.userId)]);
const actor=await this.memberFor(user);if(!actor)throw new CmsError(403,'后台已经初始化。');return actor;
}
async articles(publicOnly=false){const rows=await this.db.prepare(publicOnly?"SELECT * FROM articles WHERE published=1 AND review_status='reviewed' AND archived=0 ORDER BY id":"SELECT * FROM articles ORDER BY id").all();return rows.results.map(parseArticle).filter(a=>!publicOnly||isVisible(a));}
async sources(){return (await this.db.prepare('SELECT data FROM sources ORDER BY id').all<{data:string}>()).results.map(r=>JSON.parse(r.data) as Source);}
async article(id:string){const row=await this.db.prepare('SELECT * FROM articles WHERE id=?').bind(id).first();return row?parseArticle(row):null;}
async seed(actor:Actor,catalog:{articles:any[];sources:Source[]}){
authorize(actor.role,'seed');const statements:Statement[]=[];
for(const source of catalog.sources)statements.push(this.db.prepare('INSERT OR IGNORE INTO sources(id,data) VALUES(?,?)').bind(source.id,JSON.stringify(source)));
for(const original of catalog.articles){const {search_text,...rest}=original;const a:Article={...rest,summary:original.summary||'',archived:false,version:1,publish:original.publish===true&&original.review_status==='reviewed'};
statements.push(this.db.prepare('INSERT OR IGNORE INTO articles(id,data,version,published,review_status,archived,last_mutation) VALUES(?,?,1,?,?,0,?)').bind(a.id,JSON.stringify(a),+a.publish,a.review_status,crypto.randomUUID()));}
for(let i=0;i<statements.length;i+=40)await this.db.batch(statements.slice(i,i+40));
return {articles:(await this.articles()).length,sources:(await this.sources()).length};
}
async mutate(actor:Actor,action:string,input:any){
authorize(actor.role,action);if(!['save','submit','publish','unpublish','archive','restore'].includes(action))throw new CmsError(400,'无效操作。');
const id=typeof input.id==='string'?input.id:crypto.randomUUID();if(!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(id))throw new CmsError(400,'文章标识格式不正确。');const old=await this.article(id);
if(action!=='save'&&!old)throw new CmsError(404,'文章不存在。');
if(old&&(!Number.isInteger(input.version)||old.version!==input.version))throw new CmsError(409,'文章已被其他成员修改。请重新打开文章，核对修改后再保存。');
if(old?.archived&&!['restore','archive'].includes(action))throw new CmsError(400,'请先恢复已归档文章。');
let next:Article=old||{id,title:'',summary:'',body_markdown:'',age_months:[0,13],tags:[],source_ids:[],publish:false,review_status:'needs_clinical_review',archived:false,version:0,updated:now()};
if(action==='save'){next=editArticle(next,input);validateArticle(next,(await this.sources()).filter(s=>s.retrieval_status!=='blocked').map(s=>s.id));}
if(action==='submit'){validateArticle(next,(await this.sources()).filter(s=>s.retrieval_status!=='blocked').map(s=>s.id));next={...next,review_status:'in_review',publish:false,reviewer:'',reviewed_at:''};}
if(action==='publish'){
const day=input.reviewed_at;const validDay=typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day+'T00:00:00Z'))&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day&&day<=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai'}).format(new Date());
if(next.archived)throw new CmsError(400,'归档文章不能发布。');validateArticle(next,(await this.sources()).filter(s=>s.retrieval_status!=='blocked').map(s=>s.id));
if(typeof input.reviewer!=='string'||!input.reviewer.trim()||input.reviewer.length>100||!validDay)throw new CmsError(400,'发布前请填写专业审校者和有效审校日期。');
next={...next,publish:true,review_status:'reviewed',reviewer:input.reviewer.trim(),reviewed_at:input.reviewed_at};}
if(action==='unpublish')next={...next,publish:false};
if(action==='archive')next={...next,archived:true,publish:false};
if(action==='restore')next={...next,archived:false,publish:false};
next={...next,version:(old?.version||0)+1,updated:now()};
const mutation=crypto.randomUUID(),data=JSON.stringify(next);
const change=old?this.db.prepare('UPDATE articles SET data=?,version=?,published=?,review_status=?,archived=?,last_mutation=? WHERE id=? AND version=?').bind(data,next.version,+next.publish,next.review_status,+next.archived,mutation,id,old.version):
this.db.prepare('INSERT OR IGNORE INTO articles(id,data,version,published,review_status,archived,last_mutation) VALUES(?,?,?,?,?,?,?)').bind(id,data,next.version,+next.publish,next.review_status,+next.archived,mutation);
const result=await this.db.batch([change,this.db.prepare('INSERT INTO revisions(id,article_id,version,snapshot,actor,action,created_at) SELECT ?,id,version,data,?,?,? FROM articles WHERE id=? AND last_mutation=?').bind(crypto.randomUUID(),actor.displayName||actor.email,action,now(),id,mutation)]);
if(!result[0]?.meta?.changes)throw new CmsError(409,'保存冲突，请重新打开文章。');return next;
}
async history(id:string){return (await this.db.prepare('SELECT version,snapshot,actor,action,created_at FROM revisions WHERE article_id=? ORDER BY version DESC LIMIT 100').bind(id).all()).results.map((r:any)=>({...r,snapshot:JSON.parse(r.snapshot)}));}
async members(actor:Actor){authorize(actor.role,'member');return (await this.db.prepare('SELECT * FROM members ORDER BY role,email').all<Member>()).results;}
async invite(actor:Actor,input:any){authorize(actor.role,'member');
const email=String(input.email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!['admin','editor'].includes(input.role))throw new CmsError(400,'请输入有效邮箱和角色。');
if(await this.db.prepare('SELECT id FROM members WHERE email=?').bind(email).first())throw new CmsError(409,'该成员已在列表中，可在列表中恢复权限。');
await this.db.prepare('INSERT INTO members(id,user_id,email,name,role,active) VALUES(?,NULL,?,?,?,1)').bind(crypto.randomUUID(),email,String(input.name||email).slice(0,100),input.role).run();
}
async toggleMember(actor:Actor,input:any){authorize(actor.role,'member');if(input.id===actor.memberId)throw new CmsError(400,'不能停用自己的管理员权限。');if(typeof input.active!=='boolean')throw new CmsError(400,'无效成员状态。');const result=await this.db.prepare("UPDATE members AS target SET active=? WHERE target.id=? AND EXISTS(SELECT 1 FROM members AS acting WHERE acting.id=? AND acting.user_id=? AND acting.active=1 AND acting.role='admin') AND (?=1 OR target.role<>'admin' OR EXISTS(SELECT 1 FROM members AS other WHERE other.id<>target.id AND other.active=1 AND other.role='admin'))").bind(+input.active,input.id,actor.memberId,actor.userId,+input.active).run();if(!result?.meta?.changes)throw new CmsError(409,'成员权限已变化，或此操作会移除最后一位管理员，请刷新后重试。');}
async saveSource(actor:Actor,input:any){authorize(actor.role,'source');const existing=input.id?await this.db.prepare('SELECT data FROM sources WHERE id=?').bind(String(input.id)).first<{data:string}>():null;const previous=existing?JSON.parse(existing.data):{};const source:Source={...previous,id:String(input.id||'source-'+crypto.randomUUID()),title:String(input.title||'').trim(),publisher:String(input.publisher||'').trim(),url:String(input.url||''),accessed:input.accessed===null||input.accessed===''?null:typeof input.accessed==='string'?input.accessed:(previous.accessed??null),region:String(input.region||''),retrieval_status:previous.retrieval_status==='blocked'?'blocked':previous.url===String(input.url||'')?(previous.retrieval_status||'editor_entered'):'editor_entered'};
let valid=false;try{const u=new URL(source.url);valid=u.protocol==='https:'&&!u.username&&!u.password;}catch{}
if(!/^[a-zA-Z0-9-]{1,100}$/.test(source.id)||!source.title||source.title.length>300||!source.publisher||source.publisher.length>100||!valid||source.url.length>2000)throw new CmsError(400,'请填写有效来源名称、机构与 HTTPS 链接。');
const result=await this.db.prepare("INSERT INTO sources(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data WHERE NOT EXISTS (SELECT 1 FROM articles,json_each(articles.data,'$.source_ids') AS ref WHERE articles.published=1 AND articles.review_status='reviewed' AND articles.archived=0 AND ref.value=?)").bind(source.id,JSON.stringify(source),source.id).run();if(!result?.meta?.changes)throw new CmsError(409,'此来源被已发布文章引用，请先下架相关文章，再修改来源并重新审校。');return source;
}
}