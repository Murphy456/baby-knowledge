// Disposable local accounts only. This script never targets a remote service.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {once} from 'node:events';

const root=process.cwd(),out=path.resolve('.next-node/standalone');
for(const [source,target] of [['public','public'],['.next-node/static','.next-node/static'],['drizzle','drizzle']])fs.cpSync(source,path.join(out,target),{recursive:true});
const temporary=fs.mkdtempSync(path.join(os.tmpdir(),'baby-server-'));
const probe=net.createServer();await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve));const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
const origin=`http://127.0.0.1:${port}`,password='Only a disposable smoke password 123!',setupSecret='smoke-only-initialization-fixture-not-a-live-secret';
const env={...process.env,NODE_ENV:'production',HOSTNAME:'127.0.0.1',PORT:String(port),APP_ORIGIN:origin,DATABASE_PATH:path.join(temporary,'cms.sqlite'),OWNER_EMAIL:'owner@example.test',SETUP_TOKEN:setupSecret};
delete env.RAILWAY_PROJECT_ID;delete env.RAILWAY_VOLUME_MOUNT_PATH;
let server,log='';
async function stop(){if(server&&server.exitCode===null){const exited=once(server,'exit');server.kill();await exited;}}
async function start(){server=spawn(process.execPath,['server.js'],{cwd:out,env,stdio:['ignore','pipe','pipe']});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-3000);});for(let i=0;i<100;i++){try{const r=await fetch(origin+'/api/health');if(r.ok)return;}catch{}if(server.exitCode!==null)throw Error('Server exited before ready');await new Promise(resolve=>setTimeout(resolve,150));}throw Error('Server health timeout');}
async function get(resource,cookie='',extra={}){const r=await fetch(origin+'/api/cms?resource='+resource,{headers:{...(cookie?{cookie}:{}),...extra}});return {status:r.status,data:await r.json()};}
async function post(route,input,cookie=''){const r=await fetch(origin+route,{method:'POST',headers:{origin,'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(input)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
try{
 await start();
 assert.equal((await get('session','',{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'owner@example.test'})).data.user,null);
 const setup=await post('/api/auth',{action:'setup',secret:setupSecret,email:'owner@example.test',password});assert.equal(setup.status,200);
 const owner=setup.cookie;
 const articles=await get('articles',owner);assert.equal(articles.status,200);assert.equal(articles.data.articles.length,JSON.parse(fs.readFileSync('data/catalog.json','utf8')).articles.length);
 assert.equal((await get('public')).data.articles.length,0);
 const invite=await post('/api/cms',{action:'invite',email:'editor@example.test',role:'editor',name:'Editor'},owner);assert.equal(invite.status,200);
 const token=new URLSearchParams(invite.data.inviteUrl.split('#')[1]).get('invite');
 const accepted=await post('/api/auth',{action:'accept',token,password});assert.equal(accepted.status,200);
 const editor=accepted.cookie,editorSession=(await get('session',editor)).data;assert.equal(editorSession.actor.role,'editor');
 assert.equal((await post('/api/cms',{action:'publish',id:articles.data.articles[0].id,version:1},editor)).status,403);
 assert.equal((await post('/api/cms',{action:'toggleMember',id:editorSession.actor.memberId,active:false},owner)).status,200);
 assert.equal((await get('articles',editor)).status,401);
 assert.equal((await post('/api/cms',{action:'toggleMember',id:editorSession.actor.memberId,active:true},owner)).status,200);
 assert.equal((await get('session',editor)).data.user,null);
 const wrongOrigin=await fetch(origin+'/api/auth',{method:'POST',headers:{origin:'https://elsewhere.test','Content-Type':'application/json'},body:JSON.stringify({action:'logout'})});assert.equal(wrongOrigin.status,403);
 await stop();await start();
 assert.equal((await get('session',owner)).data.actor.role,'admin');
 assert.equal((await get('articles',owner)).data.articles.length,articles.data.articles.length);
 assert.equal((await post('/api/auth',{action:'logout'},owner)).status,200);assert.equal((await get('session',owner)).data.user,null);
 console.log('PASS: production health, header isolation, setup/import, invitations, editor restrictions, member revocation, CSRF, and persistence after restart.');
}catch(e){console.error(log);throw e;}finally{await stop();fs.rmSync(temporary,{recursive:true,force:true});}
