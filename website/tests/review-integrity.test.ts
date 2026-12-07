import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {computeContentSha256,prepareCatalogForStaticBuild} from '../scripts/review-integrity.mjs';

const fixture=JSON.parse(fs.readFileSync(new URL('../../tests/fixtures/review-fingerprints.json',import.meta.url),'utf8'));
test('Node and Python share a fixed Unicode fingerprint, including source conditions',()=>{
 assert.equal(computeContentSha256(fixture.article,fixture.sources),fixture.expected_sha256);
 const normalized={...fixture.article,tags:['safety','sleep'],body_markdown:'  中文正文\r\n第二行\n'};
 assert.equal(computeContentSha256(normalized,fixture.sources),fixture.expected_sha256);
 for(const patch of [{evidence_version:2},{region:'GB'},{url:'https://example.org/changed'}]){
  assert.notEqual(computeContentSha256(fixture.article,[{...fixture.sources[0],...patch}]),fixture.expected_sha256);
 }
});
test('static build recomputes supplied hashes and rejects stale or future approvals',()=>{
 const a={...fixture.article,review_status:'reviewed',reviewer:'Test reviewer',reviewer_qualification:'Fixture only',review_scope:'full_article',reviewed_at:'2026-12-07',reviewed_content_sha256:fixture.expected_sha256,content_sha256:'0'.repeat(64)};
 const input={articles:[a],sources:fixture.sources};
 const prepared=prepareCatalogForStaticBuild(input,'2026-12-07');
 assert.equal(prepared.articles[0].content_sha256,fixture.expected_sha256);
 assert.equal(a.content_sha256,'0'.repeat(64));
 for(const patch of [{body_markdown:'changed'},{reviewed_at:'2026-12-08'},{reviewer:''},{review_scope:'ai_review'}]){
  assert.throws(()=>prepareCatalogForStaticBuild({...input,articles:[{...a,...patch}]},'2026-12-07'));
 }
 const changedSources=[{...fixture.sources[0],evidence_version:2}];
 assert.throws(()=>prepareCatalogForStaticBuild({...input,sources:changedSources},'2026-12-07'));
});

test('Unicode edge characters and codepoint sorting use the shared fingerprint protocol',()=>{for(const v of fixture.variants)assert.equal(computeContentSha256({...fixture.article,...v.patch},fixture.sources),v.expected_sha256,v.name);});
test('reviewed bodies cannot still claim they are awaiting professional review',()=>{const a={...fixture.article,body_markdown:'本文尚未经专业审校。',review_status:'reviewed',reviewer:'Test',reviewer_qualification:'Fixture only',review_scope:'full_article',reviewed_at:'2026-12-07'};a.reviewed_content_sha256=computeContentSha256(a,fixture.sources);assert.throws(()=>prepareCatalogForStaticBuild({articles:[a],sources:fixture.sources},'2026-12-07'),/review|审校/i);});
test('invalid source provenance is rejected before exporting',()=>{for(const patch of [{retrieval_status:'blocked '},{retrieval_status:'read',original_retrieval_status:'search_excerpt'}])assert.throws(()=>prepareCatalogForStaticBuild({articles:[fixture.article],sources:[{...fixture.sources[0],...patch}]},'2026-12-07'));});
