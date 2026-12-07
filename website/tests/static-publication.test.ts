import test from 'node:test';
import assert from 'node:assert/strict';
import {selectPublicCatalog,hasClinicalReview} from '../lib/static-publication.ts';
const source={id:'s1',title:'Source',url:'https://example.org/reference',publisher:'Publisher',accessed:null,retrieval_status:'read',private_note:'PRIVATE-SOURCE'};
const approval={reviewer:'TEST FIXTURE',reviewer_qualification:'Synthetic record only',review_scope:'full_article',reviewed_at:'2026-12-07',content_sha256:'a'.repeat(64),reviewed_content_sha256:'a'.repeat(64)};
const article={id:'approved',title:'知识',summary:'',age_months:[0,13],tags:['sleep'],source_ids:['s1'],body_markdown:'正文',updated:'2026-12-03',publish:false,review_status:'needs_clinical_review',path:'content/approved.md',private_note:'PRIVATE-ARTICLE'};
test('only explicitly released collection drafts and published reviewed articles are public',()=>{
 const input={articles:[article,{...article,id:'future',body_markdown:'SECRET-FUTURE'},{...article,id:'archived',archived:true,body_markdown:'SECRET-ARCHIVED'},{...article,...approval,id:'reviewed',publish:true,review_status:'reviewed'}],sources:[source,{...source,id:'unused',title:'UNRELATED-SECRET'}]};
 const result=selectPublicCatalog(input,['approved','archived']);
 assert.deepEqual(result.articles.map(a=>a.id),['approved','reviewed']);
 assert.equal(result.articles[0].publish,false);assert.equal(result.articles[0].review_status,'needs_clinical_review');
 for(const secret of ['SECRET-FUTURE','SECRET-ARCHIVED','UNRELATED-SECRET','PRIVATE-ARTICLE','PRIVATE-SOURCE'])assert.ok(!JSON.stringify(result).includes(secret));
 assert.deepEqual(result.sources.map(s=>s.id),['s1']);assert.equal(result.collectionCount,2);
});
test('public catalog rejects duplicate or unsafe IDs, malformed ages and blocked evidence',()=>{
 for(const bad of [{...article,id:'../escape'},{...article,age_months:[13,0]},{...article,source_ids:['missing']}])assert.throws(()=>selectPublicCatalog({articles:[bad],sources:[source]},[bad.id]));
 assert.throws(()=>selectPublicCatalog({articles:[article,article],sources:[source]},['approved']));
 assert.throws(()=>selectPublicCatalog({articles:[article],sources:[{...source,retrieval_status:'blocked'}]},['approved']));
});
test('unreviewed publish=true never acquires a completed review claim',()=>{
 assert.throws(()=>selectPublicCatalog({articles:[{...article,publish:true}],sources:[source]},['approved']));
});

test('Windows source paths resolve to portable GitHub and Markdown paths',()=>{const a={...article,path:'content\\first-year\\approved.md'};assert.equal(selectPublicCatalog({articles:[a],sources:[source]},['approved']).articles[0].path,'content/first-year/approved.md');});
test('clinical review status remains independent of collection publication',()=>{const reviewed={...article,...approval,publish:false,review_status:'reviewed'};assert.equal(hasClinicalReview(reviewed),true);assert.equal(hasClinicalReview(article),false);});

test('public source dates and historical retrieval status survive projection while review logs remain private',()=>{
 const verified={...source,original_retrieval_status:'search_excerpt',verified_at:'2026-12-07',verification_method:'full_text',source_updated:'2026-03-11',evidence_version:2,checked_by:'PRIVATE-REVIEW-LOG'};
 const result=selectPublicCatalog({articles:[{...article,related_ids:['approved','future']},{...article,id:'future',title:'PRIVATE-FUTURE-TITLE'}],sources:[verified]},['approved']);
 assert.equal(result.sources[0].original_retrieval_status,'search_excerpt');
 assert.equal(result.sources[0].verified_at,'2026-12-07');
 assert.equal(result.sources[0].source_updated,'2026-03-11');
 assert.equal(result.sources[0].evidence_version,2);
 assert.deepEqual(result.articles[0].related_ids,[]);
 assert.ok(!JSON.stringify(result).includes('PRIVATE-REVIEW-LOG'));
 assert.ok(!JSON.stringify(result).includes('PRIVATE-FUTURE-TITLE'));
});
