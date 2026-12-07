import {isVisible,validateArticle,safeHref} from './policy.ts';
import type {Article,Source} from './types.ts';
import {validateSourceProvenance} from './source-policy.ts';
import {hasClinicalReview} from './review-policy.ts';
export {hasClinicalReview} from './review-policy.ts';
export interface PublicCatalog {articles:Article[];sources:Source[];collectionCount:number}
export function selectPublicCatalog(input:{articles:any[];sources:any[]},collectionIds:string[]):PublicCatalog{
 const ids=new Set<string>(),sourceIds=new Set<string>();
 for(const source of input.sources){
  validateSourceProvenance(source);
  if(sourceIds.has(source.id))throw Error('Duplicate source: '+source.id);
  sourceIds.add(source.id);
 }
 const allowed=new Set(collectionIds),articles:Article[]=[];
 for(const a of input.articles){
  if(typeof a.id!=='string'||!/^[-a-z0-9_]+$/i.test(a.id)||ids.has(a.id))throw Error('Invalid or duplicate article ID: '+a.id);
  ids.add(a.id);
  if(a.archived||(!isVisible(a)&&!allowed.has(a.id)))continue;
  if(a.publish&&a.review_status!=='reviewed')throw Error('Unreviewed publication: '+a.id);
  if(a.review_status==='reviewed'&&!hasClinicalReview(a))throw Error('Incomplete or stale clinical review: '+a.id);
  validateArticle({...a,summary:a.summary??''},[...sourceIds]);
  for(const id of a.source_ids){
   const source=input.sources.find(source=>source.id===id);
   if(source.retrieval_status==='blocked'||!safeHref(source.url)||!/^https?:\/\//i.test(source.url))throw Error('Invalid public evidence: '+id);
  }
  if(a.related_ids!==undefined&&(!Array.isArray(a.related_ids)||a.related_ids.some((id:unknown)=>typeof id!=='string')))throw Error('Invalid related IDs: '+a.id);
  articles.push({
   id:a.id,title:a.title,summary:a.summary??'',body_markdown:a.body_markdown,age_months:a.age_months,tags:a.tags,
   source_ids:a.source_ids,publish:a.publish===true,review_status:a.review_status,archived:false,version:a.version??1,updated:a.updated,
   path:typeof a.path==='string'?a.path.replaceAll('\\','/'):undefined,reviewer:a.reviewer,
   reviewer_qualification:a.reviewer_qualification,reviewed_at:a.reviewed_at,review_scope:a.review_scope,
   reviewed_content_sha256:a.reviewed_content_sha256,content_sha256:a.content_sha256,related_ids:a.related_ids,help_heading:a.help_heading,
  });
 }
 const used=new Set(articles.flatMap(article=>article.source_ids));
 const sources:Source[]=input.sources.filter(source=>used.has(source.id)).map(source=>({
  id:source.id,title:source.title,url:source.url,publisher:source.publisher,accessed:source.accessed??null,region:source.region,
  retrieval_status:source.retrieval_status,original_retrieval_status:source.original_retrieval_status,verified_at:source.verified_at,
  verification_method:source.verification_method,source_updated:source.source_updated,evidence_version:source.evidence_version,
 }));
 const publicIds=new Set(articles.map(article=>article.id));
 return {articles:articles.map(article=>({...article,related_ids:article.related_ids?.filter(id=>publicIds.has(id)&&id!==article.id)})),sources,collectionCount:articles.length};
}
