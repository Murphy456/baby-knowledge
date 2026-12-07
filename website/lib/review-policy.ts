import type {Article} from './types';
export function reviewDate(now=Date.now()):string{return new Date(now+8*60*60*1000).toISOString().slice(0,10);}
export function isCalendarDate(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number(value.slice(0,4))<1)return false;
 const date=new Date(value+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
}
export function hasClinicalReview(article:Partial<Article>,todayIso=reviewDate()):boolean{
 const text=(value:unknown)=>typeof value==='string'&&!!value.trim();
 return article.review_status==='reviewed'&&text(article.reviewer)&&text(article.reviewer_qualification)
  &&article.review_scope==='full_article'&&isCalendarDate(article.reviewed_at)&&article.reviewed_at<=todayIso
  &&! /尚未经(?:临床)?专业(?:人员)?审校/.test(article.body_markdown||'')
  &&typeof article.content_sha256==='string'&&/^[0-9a-f]{64}$/.test(article.content_sha256)
  &&article.content_sha256===article.reviewed_content_sha256;
}
// Only a collection recomputed and validated during the static build supplies trusted proof.
export function hasTrustedClinicalReview(article:Partial<Article>,verifiedCollection:boolean):boolean{
 return verifiedCollection&&hasClinicalReview(article);
}
