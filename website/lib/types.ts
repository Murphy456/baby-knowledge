export type Role = 'admin'|'editor';
export interface Identity { userId:string; email:string; displayName:string }
export interface Member { id:string; user_id:string|null; email:string; name:string; role:Role; active:number }
export interface Actor extends Identity { role:Role; memberId:string }
export interface Source { id:string; title:string; url:string; publisher:string; accessed:string|null; region?:string; retrieval_status?:string }
export interface Article { id:string; title:string; summary:string; body_markdown:string; age_months:number[]; tags:string[]; source_ids:string[]; publish:boolean; review_status:string; archived:boolean; version:number; updated:string; path?:string; reviewer?:string; reviewed_at?:string }
export class CmsError extends Error { status:number; constructor(status:number,message:string){super(message);this.status=status;} }
