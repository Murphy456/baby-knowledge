import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createPagesServer} from '../scripts/serve-pages.mjs';
import {selectPublicCatalog} from '../lib/static-publication.ts';
import {prepareCatalogForStaticBuild} from '../scripts/review-integrity.mjs';
const output=path.resolve('out'),base='/baby-knowledge';
function expectedCatalog(){const settings=JSON.parse(fs.readFileSync('static-site/publication.json','utf8'));const input=JSON.parse(fs.readFileSync(process.env.PAGES_CATALOG_PATH||'data/catalog.json','utf8'));return selectPublicCatalog(prepareCatalogForStaticBuild(input),settings.collectionIds);}
test('Pages output contains real readable article HTML with honest review status',()=>{
 const home=fs.readFileSync(path.join(output,'index.html'),'utf8');
 assert.ok(home.includes('养育知间'));assert.ok(home.includes('待专业审校'));assert.ok(home.includes('/baby-knowledge/assets/'));
 const settings=JSON.parse(fs.readFileSync('static-site/publication.json','utf8'));
 const input=JSON.parse(fs.readFileSync(process.env.PAGES_CATALOG_PATH||'data/catalog.json','utf8'));
 const expected=selectPublicCatalog(prepareCatalogForStaticBuild(input),settings.collectionIds);
 for(const article of expected.articles){const {id}=article,html=fs.readFileSync(path.join(output,'read',id,'index.html'),'utf8');const reviewed=article.review_status==='reviewed';assert.equal(html.includes('待专业审校的资料整理'),!reviewed,id);assert.ok(html.includes('class="markdown"'),id);assert.equal(html.includes('已完成专业审校'),reviewed,id);assert.ok(html.includes('在 GitHub 编辑本页'),id);if(reviewed)assert.doesNotMatch(html,/尚未经(?:临床)?专业(?:人员)?审校/,id);}
 assert.deepEqual((fs.existsSync(path.join(output,'read'))?fs.readdirSync(path.join(output,'read')):[]).sort(),expected.articles.map(a=>a.id).sort());
 for(const name of ['admin','account','api','catalog.json','server.js'])assert.ok(!fs.existsSync(path.join(output,name)),name);
 assert.ok(fs.existsSync(path.join(output,'.nojekyll')));assert.ok(fs.existsSync(path.join(output,'404.html')));
});
test('ordinary static hosting serves homepage, direct article requests and missing-page status',async()=>{
 const server=createPagesServer(output,base);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 try{
  assert.equal((await fetch(origin+base+'/')).status,200);
  const first=expectedCatalog().articles[0];if(first){const article=await fetch(origin+base+'/read/'+first.id+'/');assert.equal(article.status,200);assert.ok((await article.text()).includes('class="markdown"'));}
  assert.equal((await fetch(origin+base+'/read/no-such-article/')).status,404);
  assert.equal((await fetch(origin+base+'/admin/')).status,404);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('all output internal document, asset and anchor links resolve within the project',()=>{
 function files(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(path.join(dir,f.name)):[path.join(dir,f.name)]);}
 for(const file of files(output).filter(p=>p.endsWith('.html'))){const html=fs.readFileSync(file,'utf8');for(const [,href]of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  if(!href.startsWith('/')||href.startsWith('//'))continue;
  assert.ok(href.startsWith(base+'/'),file+': '+href);
  const url=new URL(href,'https://example.test'),relative=decodeURIComponent(url.pathname.slice(base.length));
  let target=path.join(output,relative);if(!path.extname(target))target=path.join(target,'index.html');
  assert.ok(fs.existsSync(target),file+': missing '+href);
  if(url.hash&&target.endsWith('.html')){const body=fs.readFileSync(target,'utf8'),id=decodeURIComponent(url.hash.slice(1));assert.ok(body.includes('id="'+id+'"'),file+': missing anchor '+href);}
 }}
});

test('stylesheets do not block rendering on external stylesheet imports',()=>{
 for(const name of fs.readdirSync(path.join(output,'assets')).filter(name=>name.endsWith('.css'))){
  assert.doesNotMatch(fs.readFileSync(path.join(output,'assets',name),'utf8'),/@import\s*(?:url\(\s*)?["']?(?:https?:)?\/\//i,name);
 }
});

test('article sources show provenance cards without duplicate bibliography or private logs',()=>{
 const expected=expectedCatalog();
 for(const article of expected.articles){
  const html=fs.readFileSync(path.join(output,'read',article.id,'index.html'),'utf8');
  const cards=[...html.matchAll(/<li[^>]*data-source-id="([^"]+)"[^>]*>[\s\S]*?<\/li>/g)];
  assert.deepEqual(cards.map(m=>m[1]),article.source_ids,article.id);
  for(const card of cards){
   const source=expected.sources.find(s=>s.id===card[1]);
   assert.ok(card[0].includes('首次查阅'),source.id);
   assert.ok(card[0].includes('最近核验'),source.id);
   assert.ok(card[0].includes('原文更新'),source.id);
   if(source.verified_at)assert.ok(card[0].includes(source.verified_at),source.id);
   if(source.original_retrieval_status==='search_excerpt')assert.ok(card[0].includes('仅搜索摘要'),source.id);
   assert.ok(card[0].includes('阅读全文'),source.id);
  }
  assert.ok(!html.includes('AI evidence review (not clinical approval)'),article.id);
 }
});

test('mobile navigation and help shortcuts resolve to actual unique headings',()=>{
 for(const article of expectedCatalog().articles){
  const html=fs.readFileSync(path.join(output,'read',article.id,'index.html'),'utf8');
  assert.match(html,/<details class="mobile-toc">/,article.id);
  if(article.help_heading){
   const target=html.match(/class="help-shortcut" href="#([^"]+)"/)?.[1];
   assert.ok(target,article.id);
   assert.equal([...html.matchAll(new RegExp('id="'+target+'"','g'))].length,1,article.id);
   const heading=html.match(new RegExp('<h2[^>]*id="'+target+'"[^>]*>([\\s\\S]*?)<\/h2>'))?.[1].replace(/<[^>]+>/g,'');
   assert.equal(heading,article.help_heading,article.id+': actual help target text');
  }else assert.ok(!html.includes('class="help-shortcut"'),article.id);
  for(const [,hash]of html.matchAll(/href="#([^"]+)"/g))assert.ok(html.includes('id="'+decodeURIComponent(hash)+'"'),article.id+': '+hash);
 }
});

test('core related links and month neighbors follow the actual reading task',()=>{
 const expected=expectedCatalog(),ids=new Set(expected.articles.map(a=>a.id));
 for(const [id,links]of [['month-6',['feeding','solids-allergens','choking-prevention']],['sleep',['crying-soothing','separation-and-care-transitions','reflux-and-vomiting']]]){
  if(!ids.has(id)||!links.every(link=>ids.has(link)))continue;
  const html=fs.readFileSync(path.join(output,'read',id,'index.html'),'utf8');
  const related=html.match(/<section class="related">[\s\S]*?<\/section>/)?.[0]||'';
  const articleLinks=[...related.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1],'https://example.test').pathname.split('/').filter(Boolean).at(-1));
  assert.deepEqual(articleLinks,links,id);
  if(id==='month-6'&&ids.has('month-5')&&ids.has('month-7')){
   const neighbors=html.match(/<nav class="month-navigation"[\s\S]*?<\/nav>/)?.[0]||'';
   assert.ok(neighbors.includes('/read/month-5/'));assert.ok(neighbors.includes('/read/month-7/'));
  }
 }
});

test('permitted short and underscore source IDs render as actual citation links',()=>{for(const article of expectedCatalog().articles){if(!article.body_markdown.includes('[source_a]'))continue;const html=fs.readFileSync(path.join(output,'read',article.id,'index.html'),'utf8');assert.ok(!html.includes('[source_a]'));assert.match(html,/<a class="citation"[^>]*>TEST CITATION source_a<\/a>/);assert.match(html,/<a class="citation"[^>]*>TEST CITATION a<\/a>/);}});
