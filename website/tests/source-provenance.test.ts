import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {CmsRepository} from '../lib/repository.ts';
test('source edits preserve original unread status and provenance',async t=>{
const sql=new DatabaseSync(':memory:');for(const name of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())sql.exec(fs.readFileSync(path.join('drizzle',name),'utf8'));t.after(()=>sql.close());
const db:any={prepare(query:string){let args:any[]=[];const s:any={bind(...v:any[]){args=v;return s},async first(){return sql.prepare(query).get(...args)||null},async all(){return {results:sql.prepare(query).all(...args)}},async run(){return {meta:{changes:Number(sql.prepare(query).run(...args).changes)}}}};return s},async batch(statements:any[]){sql.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());sql.exec('COMMIT');return out}catch(e){sql.exec('ROLLBACK');throw e}}};
const r=new CmsRepository(db),u={userId:'owner',email:'owner@example.test',displayName:'Owner'},a=await r.initialize(u,u.email);
const source={id:'unread',title:'尚未读取',url:'https://example.test/unread',publisher:'Test',accessed:null,retrieval_status:'blocked',reason:'source unavailable',used_as_evidence:false};
await r.seed(a,{articles:[],sources:[source]});await r.saveSource(a,{...source,title:'更新登记名称'});
const saved:any=(await r.sources())[0];assert.equal(saved.retrieval_status,'blocked');assert.equal(saved.reason,'source unavailable');assert.equal(saved.used_as_evidence,false);assert.equal(saved.accessed,null);
});
