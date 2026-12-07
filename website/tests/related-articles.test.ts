import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {Article} from '../lib/types.ts';
import {getRelatedArticles,getAdjacentMonthlyGuides} from '../lib/related-articles.ts';
const make=(id:string,tags:string[],age_months:number[]=[0,13]):Article=>({id,tags,age_months,title:id,summary:id,body_markdown:id,source_ids:['s1'],publish:false,review_status:'needs_clinical_review',archived:false,version:1,updated:'2026-12-07'});
test('curated order filters self, duplicates, unavailable and archived items while retaining public collection drafts',()=>{
 const current=make('current',['sleep','safety']);
 current.related_ids=['missing','a','a','current','archived'];
 const a=make('a',['sleep']),b=make('b',['crying']),unrelated=make('formula',['formula','safety']),archived={...make('archived',['sleep']),archived:true};
 const input=[current,unrelated,b,a,archived],before=[...input];
 assert.deepEqual(getRelatedArticles(current,input).map(a=>a.id),['a','b']);
 assert.deepEqual(input,before);
 assert.deepEqual(getRelatedArticles(current,[...input].reverse()).map(a=>a.id),['a','b']);
 assert.deepEqual(getRelatedArticles(current,input,0),[]);
});
test('generic safety or monthly tags alone do not create unrelated recommendations',()=>{
 const current=make('sleep',['sleep','safety']);
 assert.deepEqual(getRelatedArticles(current,[current,make('formula',['formula','safety']),make('month-0',['monthly-guide'],[0,1])]),[]);
});
const catalog=JSON.parse(fs.readFileSync(new URL('../../data/catalog.json',import.meta.url),'utf8')).articles as Article[];
test('real month 6 and sleep core recommendations match the editorial task, independent of catalog order',()=>{
 for(const [id,expected]of [['month-6',['feeding','solids-allergens','choking-prevention']],['sleep',['crying-soothing','separation-and-care-transitions','reflux-and-vomiting']]] as const){
  const current=catalog.find(a=>a.id===id)!;
  assert.deepEqual(getRelatedArticles(current,catalog).map(a=>a.id),expected);
  assert.deepEqual(getRelatedArticles(current,[...catalog].reverse()).map(a=>a.id),expected);
 }
});
test('monthly neighbors are literal adjacent months and never skip a missing month',()=>{
 const current=catalog.find(a=>a.id==='month-6')!;
 const adjacent=getAdjacentMonthlyGuides(current,catalog);
 assert.equal(adjacent.previous?.id,'month-5');assert.equal(adjacent.next?.id,'month-7');
 assert.equal(getAdjacentMonthlyGuides(catalog.find(a=>a.id==='month-0')!,catalog).previous,undefined);
 assert.equal(getAdjacentMonthlyGuides(catalog.find(a=>a.id==='month-12')!,catalog).next,undefined);
 assert.equal(getAdjacentMonthlyGuides(current,catalog.filter(a=>a.id!=='month-5')).previous,undefined);
 assert.deepEqual(getAdjacentMonthlyGuides(catalog.find(a=>a.id==='sleep')!,catalog),{});
});
