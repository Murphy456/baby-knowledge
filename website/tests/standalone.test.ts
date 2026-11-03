import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openDatabase} from '../standalone/database.ts';
import {AuthStore} from '../standalone/auth.ts';
import {CmsRepository} from '../lib/repository.ts';

const secret='test-only-setup-secret-with-256-bit-equivalent-length';
const password='A private password 123!';
function setup(t:any){
 const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'baby-cms-')),'cms.sqlite');
 const opened=openDatabase(file);let time=Date.now();
 const auth=new AuthStore(opened.sql,{ownerEmail:'owner@example.test',setupSecret:secret,now:()=>time});
 t.after(()=>{opened.sql.close();fs.rmSync(path.dirname(file),{recursive:true,force:true});});
 return {...opened,auth,file,advance:(ms:number)=>{time+=ms;}};
}

test('Node database persists CMS content and rolls back a failed atomic batch',async t=>{
 const {db,file}=setup(t);
 await assert.rejects(()=>db.batch([db.prepare("INSERT INTO settings VALUES('test','a')"),db.prepare("INSERT INTO settings VALUES('test','b')")]));
 assert.equal(await db.prepare("SELECT value FROM settings WHERE key='test'").first(),null);
 await db.prepare("INSERT INTO settings VALUES('persisted','yes')").run();
 const reopened=openDatabase(file);try{assert.equal((await reopened.db.prepare("SELECT value FROM settings WHERE key='persisted'").first())?.value,'yes');}finally{reopened.sql.close();}
});

test('owner setup requires the secret and configured email, and can happen only once',async t=>{
 const {auth,sql}=setup(t);
 await assert.rejects(()=>auth.setup('wrong','owner@example.test',password),{status:403});
 await assert.rejects(()=>auth.setup(secret,'other@example.test',password),{status:403});
 const session=await auth.setup(secret,' OWNER@example.test ',password);
 assert.equal(auth.identity(session.token)?.email,'owner@example.test');
 await assert.rejects(()=>auth.setup(secret,'owner@example.test',password),{status:409});
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM members').get()?.n,1);
});

test('concurrent setup does not create a second administrator',async t=>{
 const {auth,sql}=setup(t);
 const results=await Promise.allSettled([auth.setup(secret,'owner@example.test',password),auth.setup(secret,'owner@example.test',password)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM members').get()?.n,1);
});

test('passwords and session tokens are hashed; bad credentials reveal no account existence',async t=>{
 const {auth,sql}=setup(t);
 await assert.rejects(()=>auth.setup(secret,'owner@example.test','short'),{status:400});
 const created=await auth.setup(secret,'owner@example.test',password);
 const stored=sql.prepare('SELECT password_hash FROM auth_users').get();
 assert.notEqual(stored?.password_hash,password);
 assert.equal(sql.prepare('SELECT token_hash FROM auth_sessions WHERE token_hash=?').get(created.token),undefined);
 let message='';for(const email of ['owner@example.test','missing@example.test']){
  try{await auth.login(email,'incorrect password');assert.fail('must reject');}catch(e:any){assert.equal(e.status,401);if(message)assert.equal(e.message,message);message=e.message;}
 }
 const login=await auth.login('OWNER@example.test',password);
 assert.equal(auth.identity(login.token)?.userId,created.user.userId);
 auth.logout(login.token);assert.equal(auth.identity(login.token),null);
});

test('sessions expire and inactive members immediately lose access',async t=>{
 const {auth,sql,advance}=setup(t),session=await auth.setup(secret,'owner@example.test',password);
 sql.prepare('UPDATE members SET active=0').run();assert.equal(auth.identity(session.token),null);
 sql.prepare('UPDATE members SET active=1').run();assert.equal(auth.identity(session.token),null);
 const renewed=await auth.login('owner@example.test',password);assert.ok(auth.identity(renewed.token));
 advance(8*24*60*60*1000);assert.equal(auth.identity(renewed.token),null);
});

test('invitation requires active admin, is one use, and password reset revokes old sessions',async t=>{
 const {auth,db,sql}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db);
 const actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',name:'Editor',role:'editor'});
 const token=auth.invite(actor,'editor@example.test');
 const editor=await auth.accept(token,password);
 assert.equal((await repo.memberFor(editor.user))?.role,'editor');
 await assert.rejects(()=>auth.accept(token,password),{status:400});
 const reset=auth.invite(actor,'editor@example.test');await auth.accept(reset,password+'new');
 assert.equal(auth.identity(editor.token),null);
 sql.prepare('UPDATE members SET active=0 WHERE user_id=?').run(actor.userId);
 assert.throws(()=>auth.invite(actor,'editor@example.test'),{status:403});
});

test('expired, replaced, or disabled-member invitations cannot be redeemed',async t=>{
 const {auth,db,sql,advance}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',name:'Editor',role:'editor'});
 const old=auth.invite(actor,'editor@example.test'),current=auth.invite(actor,'editor@example.test');
 await assert.rejects(()=>auth.accept(old,password),{status:400});
 advance(3*24*60*60*1000);await assert.rejects(()=>auth.accept(current,password),{status:400});
 const fresh=auth.invite(actor,'editor@example.test');sql.prepare("UPDATE members SET active=0 WHERE email='editor@example.test'").run();
 await assert.rejects(()=>auth.accept(fresh,password),{status:400});
});

test('concurrent redemption cannot reuse one invitation',async t=>{
 const {auth,db}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',role:'editor'});
 const token=auth.invite(actor,'editor@example.test');
 const results=await Promise.allSettled([auth.accept(token,password),auth.accept(token,password)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
});

test('login throttling survives reconnect and expires after the cooldown',async t=>{
 const {auth,file,advance}=setup(t);await auth.setup(secret,'owner@example.test',password);
 for(let i=0;i<10;i++)await assert.rejects(()=>auth.login('owner@example.test','incorrect password'),{status:401});
 const second=openDatabase(file);try{
  const persisted=new AuthStore(second.sql,{ownerEmail:'owner@example.test',setupSecret:secret});
  await assert.rejects(()=>persisted.login('owner@example.test',password),{status:429});
 }finally{second.sql.close();}
 advance(16*60*1000);assert.ok((await auth.login('owner@example.test',password)).token);
});

test('member suspension revokes sessions and pending invitations even after restoring access',async t=>{
 const {auth,db}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',role:'editor'});
 const editor=await auth.accept(auth.invite(actor,'editor@example.test'),password),member=(await repo.memberFor(editor.user))!;
 const pending=auth.invite(actor,'editor@example.test');
 await repo.toggleMember(actor,{id:member.memberId,active:false});
 await repo.toggleMember(actor,{id:member.memberId,active:true});
 assert.equal(auth.identity(editor.token),null);
 await assert.rejects(()=>auth.accept(pending,password),{status:400});
 assert.ok((await auth.login('editor@example.test',password)).token);
});

test('suspension commits session and invitation revocation without a later application call',async t=>{
 const {auth,db}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',role:'editor'});
 const editor=await auth.accept(auth.invite(actor,'editor@example.test'),password),member=(await repo.memberFor(editor.user))!;
 const pending=auth.invite(actor,'editor@example.test');
 await repo.toggleMember(actor,{id:member.memberId,active:false});
 // A restart here must not leave cleanup work pending in the web request.
 await repo.toggleMember(actor,{id:member.memberId,active:true});
 assert.equal(auth.identity(editor.token),null);
 await assert.rejects(()=>auth.accept(pending,password),{status:400});
});

test('a revocation failure rolls back the member state change',async t=>{
 const {auth,db,sql}=setup(t),owner=await auth.setup(secret,'owner@example.test',password),repo=new CmsRepository(db),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',role:'editor'});
 const editor=await auth.accept(auth.invite(actor,'editor@example.test'),password),member=(await repo.memberFor(editor.user))!;
 sql.exec("CREATE TRIGGER test_revocation_failure BEFORE DELETE ON auth_sessions BEGIN SELECT RAISE(ABORT,'simulated storage failure'); END;");
 await assert.rejects(()=>repo.toggleMember(actor,{id:member.memberId,active:false}));
 assert.equal(sql.prepare('SELECT active FROM members WHERE id=?').get(member.memberId)?.active,1);
 assert.ok(auth.identity(editor.token));
});
