export const topics=[
{id:'feeding',title:'喂养与营养',en:'FEEDING & NUTRITION',icon:'◒',color:'sage',desc:'从第一口奶，到第一口辅食',tags:['feeding','breastfeeding','formula','nutrition','solids','allergens','milk-storage','hygiene','breastmilk','storage','choking']},
{id:'sleep',title:'睡眠与安抚',en:'SLEEP & SOOTHING',icon:'☾',color:'lavender',desc:'读懂夜醒，也接住小情绪',tags:['sleep','soothing','crying','emotion','separation']},
{id:'development',title:'生长与发育',en:'GROWTH & DEVELOPMENT',icon:'✳',color:'butter',desc:'看见每一点独特的成长',tags:['development','growth','milestones','preterm','hearing','vision','play','screening']},
{id:'safety',title:'健康与安全',en:'HEALTH & SAFETY',icon:'♡',color:'peach',desc:'把日常照护做得更安心',tags:['health','safety','newborn','jaundice','vaccines','checkups','china','skin','eczema','diaper','teething','oral-health','illness','diarrhoea','hydration','vomiting','stool','constipation','reflux','respiratory','cough','rsv','symptoms','home','travel']},
{id:'parenting',title:'父母与家庭',en:'PARENTS & FAMILY',icon:'⌂',color:'blue',desc:'照顾宝宝，也照顾好自己',tags:['parenting','postpartum','family','recovery','caregiving','mental-health']}];
const monthly={id:'monthly',title:'月龄指南',en:'MONTH BY MONTH',icon:'✳',color:'sage',tags:['monthly-guide']};
const general={id:'general',title:'养育知识',en:'PARENTING NOTES',icon:'✳',color:'sage',tags:[]};
export function topicFor(tags:string[]){if(tags.includes('monthly-guide'))return monthly;if(tags.some(t=>['jaundice','respiratory','rsv','symptoms','eczema','diaper','oral-health','home','travel','checkups','vaccines','china'].includes(t)))return topics[3];return topics.find(t=>tags.some(tag=>t.tags.includes(tag)))||general;}
export function ageLabel(age:number[]){return age[0]===0&&age[1]>=13?'0–12 个月':age[1]===age[0]+1?(age[0]===0?'新生儿':age[0]+' 个月'):age[0]+'–'+(age[1]-1)+' 个月';}
export function shortText(body:string){const paragraph=body.split(/\n\s*\n/).map(p=>p.trim()).find(p=>p&&!/^(#|[-*]\s|\d+\.\s|\||>)/.test(p))||'';return paragraph.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/\[[a-z][a-z0-9-]+\]/g,'').replace(/\*\*/g,'').replace(/\n/g,' ').slice(0,110);}
export const statusLabel=(a:{archived?:boolean;publish:boolean;review_status:string})=>a.archived?'已归档':a.publish?'已发布':a.review_status==='in_review'?'待审核':a.review_status==='reviewed'?'已审校':'待专业审校';
