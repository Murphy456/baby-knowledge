import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase} from '../standalone/database.ts';
import {AuthStore} from '../standalone/auth.ts';
import {CmsRepository} from '../lib/repository.ts';
import {createCmsHandlers} from '../lib/cms-http.ts';

const secret='test-only-race-setup-secret-at-least-32-characters';
const password='Test owner password 123!';
function fixture(t:any){const {sql,db}=openDatabase(':memory:');t.after(()=>sql.close());const auth=new AuthStore(sql,{ownerEmail:'owner@example.test',setupSecret:secret});const repo=new CmsRepository(db);return {sql,db,auth,repo};}

test('a password change during password verification cannot mint a session for the old password',async t=>{
 const {sql,auth,repo}=fixture(t),owner=await auth.setup(secret,'owner@example.test',password),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'other@example.test',role:'editor'});
 await auth.accept(auth.invite(actor,'other@example.test'),'New independent password 456!');
 const pending=auth.login('owner@example.test',password);
 sql.prepare("UPDATE auth_users SET password_hash=(SELECT password_hash FROM auth_users WHERE email='other@example.test') WHERE email='owner@example.test'").run();
 sql.prepare('DELETE FROM auth_sessions WHERE user_id=?').run(owner.user.userId);
 await assert.rejects(()=>pending,{status:401});
 assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM auth_sessions WHERE user_id=?').get(owner.user.userId)?.n,0);
});

test('suspending a member during password verification prevents a new login session',async t=>{
 const {sql,auth}=fixture(t);await auth.setup(secret,'owner@example.test',password);
 const pending=auth.login('owner@example.test',password);sql.prepare('UPDATE members SET active=0').run();
 await assert.rejects(()=>pending,{status:401});
});

for(const revoke of ['logout','password reset'])test(`a slow CMS submission cannot write after ${revoke}`,async t=>{
 const {auth,db,repo}=fixture(t),owner=await auth.setup(secret,'owner@example.test',password),actor=(await repo.memberFor(owner.user))!;
 let bodyController:ReadableStreamDefaultController<Uint8Array>;
 let captured!:()=>void;const capturedPromise=new Promise<void>(resolve=>{captured=resolve;});
 const context=async()=>{const user=auth.identity(owner.token);captured();return {db,user,ownerEmail:'owner@example.test',origin:'https://example.test',auth:{mode:'password' as const,loginUrl:'/account',loginLabel:'Login',logoutUrl:'/account?logout=1'}};};
 const handler=createCmsHandlers(context,{articles:[],sources:[]});
 const body=new ReadableStream<Uint8Array>({start(controller){bodyController=controller;}});
 const request=new Request('https://example.test/api/cms',{method:'POST',headers:{origin:'https://example.test','Content-Type':'application/json'},body,duplex:'half'} as RequestInit);
 const pending=handler.POST(request);await capturedPromise;
 if(revoke==='logout')auth.logout(owner.token);else await auth.accept(auth.invite(actor,owner.user.email),'Replacement owner password 456!');
 bodyController!.enqueue(new TextEncoder().encode(JSON.stringify({action:'source',id:'must-not-save',title:'Revoked write',publisher:'Test',url:'https://example.test/source',accessed:'2026-10-25'})));bodyController!.close();
 assert.equal((await pending).status,401);
 assert.equal((await repo.sources()).length,0);
});
