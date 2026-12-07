import {isCalendarDate,reviewDate} from './review-policy.ts';
import type {Source} from './types.ts';
const statuses=new Set(['read','search_excerpt','blocked','unread','editor_entered']);
export const sourceIdentifier=/^[a-z][a-z0-9_-]*$/;
export function citedSourceIds(body:string):string[]{
 return [...body.matchAll(/\[([a-z][a-z0-9_-]*)\](?!\()/g)].map(match=>match[1]);
}
export function bibliographySource(text:string):{id:string;url:string}|undefined{
 const match=text.match(/^\[[^\]]+\]\((https?:\/\/[^)]+)\)\s*（([a-z][a-z0-9_-]*)；/);
 return match?{id:match[2],url:match[1]}:undefined;
}
export function validateSourceProvenance(source:Source,todayIso=reviewDate()):void{
 if(!sourceIdentifier.test(source.id)||typeof source.retrieval_status!=='string'||!statuses.has(source.retrieval_status))throw Error('Invalid source state: '+source.id);
 if(source.original_retrieval_status!==undefined&&!statuses.has(source.original_retrieval_status))throw Error('Invalid source history: '+source.id);
 for(const field of ['accessed','verified_at','source_updated'] as const){
  const value=source[field];if(value!=null&&(!isCalendarDate(value)||value>todayIso))throw Error('Invalid source date: '+source.id);
 }
 if(source.verified_at&&(source.verification_method!=='full_text'||source.retrieval_status!=='read'))throw Error('Invalid full-text verification: '+source.id);
 if(source.original_retrieval_status==='search_excerpt'&&source.retrieval_status==='read'&&!source.verified_at)throw Error('Missing excerpt-upgrade verification: '+source.id);
}
