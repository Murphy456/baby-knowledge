import test from 'node:test';
import assert from 'node:assert/strict';
import {isVisible,filterArticles,authorize,editArticle,validateArticle,safeHref} from '../lib/policy.ts';
const base = {id:'six', title:'六个月喂养', summary:'', body_markdown:'奶与辅食', age_months:[6,7], tags:['feeding'], source_ids:['cdc'], publish:false, review_status:'needs_clinical_review', archived:false, version:1};
test('unreviewed or archived articles never become public',()=>{
 assert.equal(isVisible({...base,publish:true}),false);
 assert.equal(isVisible({...base,publish:true,review_status:'reviewed',archived:true}),false);
 assert.equal(isVisible({...base,publish:true,review_status:'reviewed'}),true);
});
test('monthly filtering uses a half-open age interval and combines search and topic',()=>{
 const a=filterArticles([base,{...base,id:'early',age_months:[0,6]},{...base,id:'sleep',tags:['sleep']}],{month:6,q:'辅食',tag:'feeding'});
 assert.deepEqual(a.map((x:any)=>x.id),['six']);
 assert.deepEqual(filterArticles([base],{q:'不存在'}),[]);
});
test('editors cannot publish or manage members; unknown roles fail closed',()=>{
 assert.throws(()=>authorize('editor','publish'));
 assert.throws(()=>authorize('editor','member'));
 assert.throws(()=>authorize(null,'save'));
 assert.doesNotThrow(()=>authorize('editor','save'));
 assert.doesNotThrow(()=>authorize('admin','publish'));
});
test('content edits invalidate previous clinical approval and publication',()=>{
 const a=editArticle({...base,publish:true,review_status:'reviewed',reviewer:'医生',reviewed_at:'2026-10-29'},{...base,title:'新标题',publish:true,review_status:'reviewed'});
 assert.equal(a.title,'新标题'); assert.equal(a.publish,false); assert.equal(a.review_status,'needs_clinical_review'); assert.equal(a.reviewer,'');
});
test('validation rejects empty titles, wrong intervals and unknown sources',()=>{
 assert.throws(()=>validateArticle({...base,title:''},['cdc']));
 assert.throws(()=>validateArticle({...base,age_months:[6,6]},['cdc']));
 assert.throws(()=>validateArticle({...base,source_ids:['unknown']},['cdc']));
 assert.doesNotThrow(()=>validateArticle(base,['cdc']));
});
test('reader links reject active URLs and resolve repository-relative articles',()=>{
 assert.equal(safeHref('javascript:alert(1)'),null);
 assert.equal(safeHref('//evil.test'),null);
 assert.equal(safeHref('https://www.cdc.gov/'), 'https://www.cdc.gov/');
 assert.equal(safeHref('feeding.md','content/first-year/topics/sleep.md',{'content/first-year/topics/feeding.md':'feeding'}),'/read/feeding');
});

test('editing clears every approval proof before a legacy admin can republish',()=>{const edited=editArticle({...base,reviewer_qualification:'Fixture',review_scope:'full_article',reviewed_content_sha256:'a'.repeat(64),content_sha256:'a'.repeat(64)},{title:'Edited'});for(const k of ['reviewer_qualification','review_scope','reviewed_content_sha256','content_sha256'])assert.ok(!(edited as Record<string,unknown>)[k],k);});
