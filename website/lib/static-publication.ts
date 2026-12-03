import {isVisible,validateArticle,safeHref} from './policy.ts';
import type {Article,Source} from './types.ts';
export function hasClinicalReview(article:Pick<Article,'review_status'>){return article.review_status==='reviewed';}
export interface PublicCatalog {articles:Article[];sources:Source[];collectionCount:number}
export function selectPublicCatalog(input:{articles:any[];sources:any[]},collectionIds:string[]):PublicCatalog{
 const ids=new Set<string>(),sourceIds=new Set<string>();
 for(const s of input.sources){if(sourceIds.has(s.id))throw Error('Duplicate source: '+s.id);sourceIds.add(s.id);}
 const allowed=new Set(collectionIds),articles:Article[]=[];
 for(const a of input.articles){
  if(typeof a.id!=='string'||!/^[-a-z0-9_]+$/i.test(a.id)||ids.has(a.id))throw Error('Invalid or duplicate article ID: '+a.id);
  ids.add(a.id);
  if(a.archived||(!isVisible(a)&&!allowed.has(a.id)))continue;
  if(a.publish&&a.review_status!=='reviewed')throw Error('Unreviewed publication: '+a.id);
  validateArticle({...a,summary:a.summary??''},[...sourceIds]);
  for(const id of a.source_ids){const s=input.sources.find(s=>s.id===id);if(s.retrieval_status==='blocked'||!safeHref(s.url)||!/^https?:\/\//i.test(s.url))throw Error('Invalid public evidence: '+id);}
  articles.push({id:a.id,title:a.title,summary:a.summary??'',body_markdown:a.body_markdown,age_months:a.age_months,tags:a.tags,source_ids:a.source_ids,publish:a.publish===true,review_status:a.review_status,archived:false,version:a.version??1,updated:a.updated,path:typeof a.path==='string'?a.path.replaceAll('\\','/'):undefined,reviewer:a.reviewer,reviewed_at:a.reviewed_at});
 }
 const used=new Set(articles.flatMap(a=>a.source_ids));
 const sources:Source[]=input.sources.filter(s=>used.has(s.id)).map(s=>({id:s.id,title:s.title,url:s.url,publisher:s.publisher,accessed:s.accessed??null,region:s.region,retrieval_status:s.retrieval_status}));
 return {articles,sources,collectionCount:articles.length};
}
