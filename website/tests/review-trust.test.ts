import test from 'node:test';
import assert from 'node:assert/strict';
import {hasTrustedClinicalReview} from '../lib/review-policy.ts';
test('legacy API hashes never establish a completed clinical review',()=>{const a={review_status:'reviewed',reviewer:'Fixture',reviewer_qualification:'Fixture only',review_scope:'full_article',reviewed_at:'2026-12-07',content_sha256:'a'.repeat(64),reviewed_content_sha256:'a'.repeat(64)};assert.equal(hasTrustedClinicalReview(a,false),false);assert.equal(hasTrustedClinicalReview(a,true),true);});
