import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase} from '../standalone/database.ts';
import {AuthStore} from '../standalone/auth.ts';
import {CmsRepository} from '../lib/repository.ts';
import {createAuthHandler} from '../standalone/http.ts';

const secret='test-http-setup-secret-with-at-least-32-characters';
const password='Private password for the owner 123!';
function setup(t:any){const {sql,db}=openDatabase(':memory:');t.after(()=>sql.close());const auth=new AuthStore(sql,{ownerEmail:'owner@example.test',setupSecret:secret});const repo=new CmsRepository(db);return {auth,repo,handler:createAuthHandler({auth,repo,catalog:{articles:[],sources:[]},secure:true})};}
function request(body:unknown,origin='https://example.test'){return new Request('https://example.test/api/auth',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)});}

test('account endpoint rejects cross-origin writes, invalid JSON, large bodies, and unknown actions',async t=>{
 const {handler}=setup(t);
 assert.equal((await handler(request({action:'login'},'https://evil.test'))).status,403);
 assert.equal((await handler(request('{invalid'))).status,400);
 assert.equal((await handler(request('x'.repeat(9000)))).status,413);
 assert.equal((await handler(request({action:'register'}))).status,400);
});

test('setup sets a secure HttpOnly cookie without returning the raw session in JSON',async t=>{
 const {handler,auth}=setup(t);
 const before=await handler(new Request('https://example.test/api/auth')),initial:any=await before.json();assert.equal(initial.initialized,false);
 const result=await handler(request({action:'setup',secret,email:'owner@example.test',password}));
 assert.equal(result.status,200);
 const cookie=result.headers.get('set-cookie')!;assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=Strict/);
 const token=cookie.match(/bk_session=([a-f0-9]{64})/)![1];assert.equal(auth.identity(token)?.email,'owner@example.test');
 assert.deepEqual(await result.json(),{ok:true});assert.equal(result.headers.get('cache-control'),'no-store');
});

test('login issues a session and logout revokes it using a same-origin POST',async t=>{
 const {handler,auth}=setup(t);await auth.setup(secret,'owner@example.test',password);
 const response=await handler(request({action:'login',email:'owner@example.test',password}));assert.equal(response.status,200);
 const token=response.headers.get('set-cookie')!.match(/bk_session=([a-f0-9]{64})/)![1];
 const logout=request({action:'logout'});logout.headers.set('cookie','bk_session='+token);
 assert.equal((await handler(logout)).status,200);assert.equal(auth.identity(token),null);
});

test('invitation redemption works over HTTP and cannot be replayed',async t=>{
 const {handler,auth,repo}=setup(t);const owner=await auth.setup(secret,'owner@example.test',password),actor=(await repo.memberFor(owner.user))!;
 await repo.invite(actor,{email:'editor@example.test',role:'editor'});const token=auth.invite(actor,'editor@example.test');
 const input={action:'accept',token,password};assert.equal((await handler(request(input))).status,200);
 assert.equal((await handler(request(input))).status,400);
});

test('a configured public origin works behind a proxy while foreign origins remain blocked',async t=>{
 const {auth,repo}=setup(t);await auth.setup(secret,'owner@example.test',password);
 const handler=createAuthHandler({auth,repo,catalog:{articles:[],sources:[]},secure:true,origin:'https://public.example.test'});
 const proxied=(origin:string)=>new Request('http://internal:3000/api/auth',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({action:'login',email:'owner@example.test',password})});
 assert.equal((await handler(proxied('https://public.example.test'))).status,200);
 assert.equal((await handler(proxied('https://foreign.example.test'))).status,403);
});

test('a throttled client can still revoke its session by logging out',async t=>{
 const {handler,auth}=setup(t),owner=await auth.setup(secret,'owner@example.test',password);
 for(let i=0;i<60;i++)auth.limitClient('shared');
 const logout=request({action:'logout'});logout.headers.set('cookie','bk_session='+owner.token);
 assert.equal((await handler(logout)).status,200);
 assert.equal(auth.identity(owner.token),null);
});
