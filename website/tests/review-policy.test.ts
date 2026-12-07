import test from 'node:test';
import assert from 'node:assert/strict';
import {hasClinicalReview} from '../lib/review-policy.ts';
const approved={review_status:'reviewed',reviewer:'Test reviewer',reviewer_qualification:'Fixture only',review_scope:'full_article',reviewed_at:'2026-12-07',content_sha256:'a'.repeat(64),reviewed_content_sha256:'a'.repeat(64)};
test('clinical completion requires a full valid record, independently of publication',()=>{
 assert.equal(hasClinicalReview({...approved,publish:false}),true);
 assert.equal(hasClinicalReview({review_status:'reviewed'}),false);
 assert.equal(hasClinicalReview({...approved,review_status:'needs_clinical_review'}),false);
 for(const field of ['reviewer','reviewer_qualification','reviewed_at','review_scope','reviewed_content_sha256','content_sha256']){
  assert.equal(hasClinicalReview({...approved,[field]:''}),false,field);
 }
 for(const patch of [{review_scope:'ai_review'},{reviewed_at:'0000-01-01'},{reviewed_at:'2026-02-30'},{reviewed_at:'2026-2-03'},{content_sha256:'b'.repeat(64)}]){
  assert.equal(hasClinicalReview({...approved,...patch}),false);
 }
});

test('a future date never represents a completed professional review',()=>{assert.equal(hasClinicalReview({...approved,reviewed_at:'9999-01-01'}),false);});
