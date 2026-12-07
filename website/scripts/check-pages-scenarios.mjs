// Exercise review findings against real exports; final production build runs afterwards.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {selectPublicCatalog} from '../lib/static-publication.ts';
import {prepareCatalogForStaticBuild,computeContentSha256,shanghaiDate} from './review-integrity.mjs';
const root=path.resolve(import.meta.dirname,'..');
const source=JSON.parse(fs.readFileSync(path.resolve(root,process.env.PAGES_CATALOG_PATH||'data/catalog.json'),'utf8'));
const settings=JSON.parse(fs.readFileSync(path.join(root,'static-site/publication.json'),'utf8'));
const current=selectPublicCatalog(prepareCatalogForStaticBuild(source),settings.collectionIds);
const first=current.articles.find(a=>a.id==='feeding')??current.articles[0];
const scenarios=[{name:'empty',catalog:{...source,articles:[]}}];
if(first){
 scenarios.push({name:'archived',catalog:{...source,articles:source.articles.map(a=>a.id===first.id?{...a,archived:true}:a)}});
 const collectionArticle=current.articles.find(a=>settings.collectionIds.includes(a.id));
 if(collectionArticle){
  const reviewed={...collectionArticle,body_markdown:collectionArticle.body_markdown.replace(/尚未经(?:临床)?专业(?:人员)?审校/g,'已完成专业审校（仅测试样例）'),review_status:'reviewed',publish:false,reviewer:'TEST FIXTURE ONLY',reviewer_qualification:'Synthetic record, not real clinical approval',review_scope:'full_article',reviewed_at:shanghaiDate()};
  reviewed.reviewed_content_sha256=computeContentSha256(reviewed,source.sources);
  scenarios.push({name:'reviewed-collection',catalog:{...source,articles:source.articles.map(a=>a.id===reviewed.id?reviewed:a)}});
 }
 const target=current.articles.find(a=>a.help_heading);
 if(target){
  const additions=['a','source_a'].map(id=>({...source.sources[0],id,publisher:'TEST CITATION '+id,title:'TEST SOURCE '+id}));
  scenarios.push({name:'reader-parser',catalog:{...source,sources:[...source.sources,...additions],articles:source.articles.map(a=>a.id===target.id?{...a,body_markdown:'##　特殊空格背景\n\n测试引用 [a] [source_a]\n\n'+a.body_markdown,source_ids:[...a.source_ids,'a','source_a']}:a)}});
 }
}
const scratch=path.join(root,'.sites-runtime/pages-scenarios');fs.mkdirSync(scratch,{recursive:true});
for(const scenario of scenarios){
 const file=path.join(scratch,scenario.name+'.json');fs.writeFileSync(file,JSON.stringify(scenario.catalog));
 const env={...process.env,PAGES_CATALOG_PATH:file};
 for(const args of [['--experimental-strip-types','scripts/build-pages.mjs'],['--test','tests/pages-artifact.test.mjs']]){
  const result=spawnSync(process.execPath,args,{cwd:root,env,stdio:'inherit',timeout:120000});
  if(result.error||result.status!==0)throw Error('Static export regression failed: '+scenario.name);
 }
 console.log('PASS static release scenario: '+scenario.name);
}
