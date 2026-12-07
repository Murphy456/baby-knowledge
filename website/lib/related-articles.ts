import type {Article} from './types.ts';
import {topicFor} from './topics.ts';
const broadTags=new Set(['safety','health','monthly-guide']);
const isMonthly=(article:Article)=>article.tags.includes('monthly-guide')&&article.age_months[1]===article.age_months[0]+1;
const concreteTags=(article:Article)=>article.tags.filter(tag=>!broadTags.has(tag));
const primaryTopic=(article:Article)=>topicFor(concreteTags(article)).id;
export function getRelatedArticles(current:Article,publicArticles:Article[],limit=3):Article[]{
 const count=Number.isFinite(limit)?Math.max(0,Math.min(3,Math.trunc(limit))):3;
 if(!count)return [];
 const visible=publicArticles.filter(article=>!article.archived&&article.id!==current.id);
 const byId=new Map(visible.map(article=>[article.id,article]));
 const chosen:Article[]=[],seen=new Set<string>();
 const add=(article:Article|undefined)=>{
  if(article&&!seen.has(article.id)&&chosen.length<count){chosen.push(article);seen.add(article.id);}
 };
 for(const id of current.related_ids??[])add(byId.get(id));
 const tags=new Set(concreteTags(current)),topic=primaryTopic(current);
 const score=(article:Article)=>{
  const sameTopic=topic!=='general'&&primaryTopic(article)===topic?1:0;
  const shared=concreteTags(article).filter(tag=>tags.has(tag)).length;
  const overlap=article.age_months[0]<current.age_months[1]&&current.age_months[0]<article.age_months[1]?1:0;
  return [sameTopic,shared,overlap];
 };
 const candidates=visible.filter(article=>!seen.has(article.id)&&!isMonthly(article)&&(score(article)[0]>0||score(article)[1]>0));
 candidates.sort((a,b)=>{
  const sa=score(a),sb=score(b);
  return sb[0]-sa[0]||sb[1]-sa[1]||sb[2]-sa[2]||(a.id<b.id?-1:a.id>b.id?1:0);
 });
 for(const article of candidates)add(article);
 return chosen;
}
export function getAdjacentMonthlyGuides(current:Article,publicArticles:Article[]):{previous?:Article;next?:Article}{
 if(!isMonthly(current))return {};
 const month=current.age_months[0];
 const find=(value:number)=>publicArticles.find(article=>!article.archived&&isMonthly(article)&&article.age_months[0]===value);
 return {previous:find(month-1),next:find(month+1)};
}
