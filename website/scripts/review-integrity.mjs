// Build-time only; browser components must use lib/review-policy.ts.
import {createHash} from 'node:crypto';
import {hasClinicalReview,reviewDate} from '../lib/review-policy.ts';
import {validateSourceProvenance,citedSourceIds,bibliographySource} from '../lib/source-policy.ts';
export const shanghaiDate=reviewDate;
function codepointOrder(a,b){const x=Array.from(a, c=>c.codePointAt(0)),y=Array.from(b,c=>c.codePointAt(0));for(let i=0;i<Math.min(x.length,y.length);i++){if(x[i]!==y[i])return x[i]-y[i];}return x.length-y.length;}
export function computeContentSha256(article,sources){
 const byId=new Map(sources.map(source=>[source.id,source]));
 const ids=[...article.source_ids].sort(codepointOrder);
 const versions=ids.map(id=>{
  const source=byId.get(id);
  if(!source)throw Error('Unknown source: '+id);
  const version=source.evidence_version===undefined?1:source.evidence_version;
  if(!Number.isInteger(version)||version<1)throw Error('Invalid evidence_version: '+id);
  return {evidence_version:version,id,region:source.region||'',url:source.url};
 });
 const payload={age_months:article.age_months,body_markdown:article.body_markdown.replace(/\r\n?/g,'\n').replace(/^[\u0009-\u000d\u0020]+|[\u0009-\u000d\u0020]+$/g,''),
  help_heading:article.help_heading||'',related_ids:article.related_ids||[],source_ids:ids,source_versions:versions,
  summary:article.summary??'',tags:[...article.tags].sort(codepointOrder),title:article.title};
 return createHash('sha256').update(JSON.stringify(payload),'utf8').digest('hex');
}
export function prepareCatalogForStaticBuild(input,todayIso=shanghaiDate()){
 if(new Set(input.sources.map(s=>s.id)).size!==input.sources.length)throw Error('Duplicate sources');
 for(const source of input.sources)validateSourceProvenance(source,todayIso);
 const sources=new Map(input.sources.map(source=>[source.id,source]));
 return {...input,articles:input.articles.map(article=>{
  for(const id of citedSourceIds(article.body_markdown))if(!article.source_ids.includes(id)||!sources.has(id))throw Error('Unregistered citation: '+id);
  for(const line of article.body_markdown.split('\n')){const reference=bibliographySource(line.trim().replace(/^[-*]\s+/,''));if(reference&&(!article.source_ids.includes(reference.id)||sources.get(reference.id)?.url!==reference.url))throw Error('Bibliography differs from registry: '+reference.id);}
  const next={...article,content_sha256:computeContentSha256(article,input.sources)};
  if(next.review_status==='reviewed'&&(!hasClinicalReview(next,todayIso)))
   throw Error('Incomplete, future or stale clinical review: '+next.id);
  if(next.publish&&next.review_status!=='reviewed')throw Error('Unreviewed publication: '+next.id);
  return next;
 })};
}
