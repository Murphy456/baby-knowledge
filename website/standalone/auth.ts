import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';
import {CmsError} from '../lib/types.ts';
import type {Actor,Identity} from '../lib/types.ts';

const day=24*60*60*1000,windowMs=15*60*1000;
const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
const token=()=>randomBytes(32).toString('hex');
const emailOf=(value:string)=>String(value).trim().toLowerCase();
function validPassword(password:string){if(typeof password!=='string'||password.length<12||password.length>128)throw new CmsError(400,'密码请使用 12–128 个字符。');}
function derive(password:string,salt:string){return new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:32768,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));}
async function hashPassword(password:string){validPassword(password);const salt=randomBytes(16).toString('hex');return `scrypt$${salt}$${(await derive(password,salt)).toString('hex')}`;}
async function matches(password:string,encoded:string){const [,salt,key]=encoded.split('$');const actual=await derive(password,salt);return timingSafeEqual(actual,Buffer.from(key,'hex'));}
const dummy=`scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;
export interface AuthOptions {ownerEmail:string;setupSecret:string;now?:()=>number}

export class AuthStore{
 sql:DatabaseSync;options:AuthOptions;now:()=>number;
 constructor(sql:DatabaseSync,options:AuthOptions){this.sql=sql;this.options=options;this.now=options.now||Date.now;}
 private atomic<T>(fn:()=>T):T{this.sql.exec('BEGIN IMMEDIATE');try{const result=fn();this.sql.exec('COMMIT');return result;}catch(e){this.sql.exec('ROLLBACK');throw e;}}
 private attempt(key:string,limit=10){
  const time=this.now(),hashed=digest(key);
  this.sql.prepare('DELETE FROM auth_attempts WHERE started<=?').run(time-windowMs);
  const result=this.sql.prepare(`INSERT INTO auth_attempts(key,count,started) VALUES(?,1,?)
   ON CONFLICT(key) DO UPDATE SET count=CASE WHEN started<=? THEN 1 ELSE count+1 END, started=CASE WHEN started<=? THEN excluded.started ELSE started END
   RETURNING count`).get(hashed,time,time-windowMs,time-windowMs);
  if(Number(result?.count)>limit)throw new CmsError(429,'尝试次数较多，请在 15 分钟后重试。');
 }
 limitClient(client:string){this.attempt('client:'+client.slice(0,128),60);}
 private session(user:Identity){
  const raw=token(),time=this.now();
  this.sql.prepare('DELETE FROM auth_sessions WHERE expires<=?').run(time);
  this.sql.prepare('DELETE FROM auth_invites WHERE expires<=?').run(time);
  this.sql.prepare('DELETE FROM auth_attempts WHERE started<=?').run(time-windowMs);
  this.sql.prepare('INSERT INTO auth_sessions VALUES(?,?,?)').run(digest(raw),user.userId,time+7*day);
  return {token:raw,user};
 }
 async setup(secret:string,email:string,password:string){
  this.attempt('setup');const expected=this.options.setupSecret;
  if(!expected||expected.length<32||!this.options.ownerEmail)throw new CmsError(503,'请先配置站点所有者和初始化凭证。');
  email=emailOf(email);
  if(!timingSafeEqual(Buffer.from(digest(String(secret))),Buffer.from(digest(expected)))||email!==emailOf(this.options.ownerEmail))throw new CmsError(403,'初始化凭证或所有者邮箱不正确。');
  const passwordHash=await hashPassword(password),user:Identity={userId:randomUUID(),email,displayName:email};
  this.atomic(()=>{
   if(this.sql.prepare("SELECT value FROM settings WHERE key='owner'").get())throw new CmsError(409,'后台已经初始化，请直接登录。');
   this.sql.prepare('INSERT INTO auth_users VALUES(?,?,?)').run(user.userId,email,passwordHash);
   this.sql.prepare("INSERT INTO settings VALUES('owner',?)").run(user.userId);
   this.sql.prepare("INSERT INTO members(id,user_id,email,name,role,active) VALUES(?,?,?,?,'admin',1)").run(randomUUID(),user.userId,email,email);
  });
  return this.session(user);
 }
 async login(email:string,password:string){
  email=emailOf(email);this.attempt('login:'+email);
  if(typeof password!=='string'||password.length>128)throw new CmsError(401,'邮箱或密码不正确。');
  const row=this.sql.prepare(`SELECT u.*,m.name FROM auth_users u JOIN members m ON m.user_id=u.id AND m.email=u.email WHERE u.email=? AND m.active=1`).get(email);
  const correct=await matches(password,String(row?.password_hash||dummy));
  if(!row||!correct)throw new CmsError(401,'邮箱或密码不正确。');
  return this.atomic(()=>{
   const current=this.sql.prepare(`SELECT u.id,u.email,m.name FROM auth_users u JOIN members m ON m.user_id=u.id AND m.email=u.email WHERE u.id=? AND u.password_hash=? AND m.active=1`).get(row.id,row.password_hash);
   if(!current)throw new CmsError(401,'邮箱或密码不正确。');
   this.sql.prepare('DELETE FROM auth_attempts WHERE key=?').run(digest('login:'+email));
   return this.session({userId:String(current.id),email:String(current.email),displayName:String(current.name)});
  });
 }
 identity(raw:string|undefined):Identity|null{
  if(!raw||!/^[a-f0-9]{64}$/.test(raw))return null;
  const row=this.sql.prepare(`SELECT u.id,u.email,m.name FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id JOIN members m ON m.user_id=u.id AND m.email=u.email WHERE s.token_hash=? AND s.expires>? AND m.active=1`).get(digest(raw),this.now());
  return row?{userId:String(row.id),email:String(row.email),displayName:String(row.name)}:null;
 }
 logout(raw:string|undefined){if(raw)this.sql.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(digest(raw));}
 invite(actor:Actor,email:string){
  email=emailOf(email);const raw=token();
  this.atomic(()=>{
   if(!this.sql.prepare("SELECT 1 FROM members WHERE id=? AND user_id=? AND active=1 AND role='admin'").get(actor.memberId,actor.userId))throw new CmsError(403,'需要有效的管理员权限。');
   if(!this.sql.prepare('SELECT 1 FROM members WHERE email=? AND active=1').get(email))throw new CmsError(400,'请先添加并启用该成员。');
   this.sql.prepare('INSERT INTO auth_invites VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET token_hash=excluded.token_hash,expires=excluded.expires').run(digest(raw),email,this.now()+2*day);
  });
  return raw;
 }
 async accept(raw:string,password:string){
  if(typeof raw!=='string'||!/^[a-f0-9]{64}$/.test(raw))throw new CmsError(400,'邀请链接无效或已过期。');
  if(!this.sql.prepare('SELECT 1 FROM auth_invites WHERE token_hash=? AND expires>?').get(digest(raw),this.now()))throw new CmsError(400,'邀请链接无效或已过期。');
  const passwordHash=await hashPassword(password);
  const user=this.atomic(()=>{
   const row=this.sql.prepare(`SELECT m.* FROM auth_invites i JOIN members m ON m.email=i.email WHERE i.token_hash=? AND i.expires>? AND m.active=1`).get(digest(raw),this.now());
   if(!row)throw new CmsError(400,'邀请链接无效或已过期。');
   const existing=this.sql.prepare('SELECT id FROM auth_users WHERE email=?').get(row.email);
   const id=existing?String(existing.id):randomUUID();
   if(row.user_id&&row.user_id!==id)throw new CmsError(409,'成员账号已变化，请重新生成邀请。');
   this.sql.prepare('INSERT INTO auth_users VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash').run(id,row.email,passwordHash);
   this.sql.prepare('UPDATE members SET user_id=? WHERE id=?').run(id,row.id);
   this.sql.prepare('DELETE FROM auth_sessions WHERE user_id=?').run(id);
   this.sql.prepare('DELETE FROM auth_invites WHERE email=?').run(row.email);
   return {userId:id,email:String(row.email),displayName:String(row.name)};
  });
  return this.session(user);
 }
}
