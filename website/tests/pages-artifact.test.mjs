import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createPagesServer} from '../scripts/serve-pages.mjs';
import {selectPublicCatalog} from '../lib/static-publication.ts';
const output=path.resolve('out'),base='/baby-knowledge';
function expectedCatalog(){const settings=JSON.parse(fs.readFileSync('static-site/publication.json','utf8'));const input=JSON.parse(fs.readFileSync(process.env.PAGES_CATALOG_PATH||'data/catalog.json','utf8'));return selectPublicCatalog(input,settings.collectionIds);}
test('Pages output contains real readable article HTML with honest review status',()=>{
 const home=fs.readFileSync(path.join(output,'index.html'),'utf8');
 assert.ok(home.includes('养育知间'));assert.ok(home.includes('待专业审校'));assert.ok(home.includes('/baby-knowledge/assets/'));
 const settings=JSON.parse(fs.readFileSync('static-site/publication.json','utf8'));
 const input=JSON.parse(fs.readFileSync(process.env.PAGES_CATALOG_PATH||'data/catalog.json','utf8'));
 const expected=selectPublicCatalog(input,settings.collectionIds);
 for(const article of expected.articles){const {id}=article,html=fs.readFileSync(path.join(output,'read',id,'index.html'),'utf8');const reviewed=article.review_status==='reviewed';assert.equal(html.includes('待专业审校的资料整理'),!reviewed,id);assert.ok(html.includes('class="markdown"'),id);assert.equal(html.includes('已完成专业审校'),reviewed,id);assert.ok(html.includes('在 GitHub 编辑本页'),id);}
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
