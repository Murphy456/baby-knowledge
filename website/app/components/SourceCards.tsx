import type {Source} from '../../lib/types';
import {safeHref} from '../../lib/policy';
import {isCalendarDate} from '../../lib/review-policy';
const statusLabels:Record<string,string>={read:'已阅读全文（来源登记）',search_excerpt:'仅搜索摘要',blocked:'访问受阻',unread:'尚未读取',editor_entered:'人工登记，未核实'};
const regions:Record<string,string>={US:'美国',GB:'英国',CN:'中国大陆'};
function DateValue({value}:{value?:string|null}){
 return isCalendarDate(value)?<time dateTime={value}>{value}</time>:<>未记录</>;
}
export default function SourceCards({sources,sourceIds}:{sources:Source[];sourceIds:string[]}){
 const selected=sourceIds.map(id=>sources.find(source=>source.id===id)).filter((source):source is Source=>!!source);
 if(!selected.length)return null;
 return <section className="source-cards" aria-label="本篇引用来源">
  <h3>引用来源与核验记录</h3>
  <p className="source-explanation">读取状态说明资料取得情况，不代表本篇已完成临床审校。请同时留意来源地区和文章适用条件。</p>
  <ul>{selected.map(source=><li className="source-card" data-source-id={source.id} key={source.id}>
   <div className="source-card-heading"><span>{source.publisher}</span><span>{regions[source.region||'']||source.region||'地区未记录'}</span></div>
   <h4>{source.title}</h4>
   <p className="source-status">{statusLabels[source.retrieval_status||'']||'读取状态未记录'}{source.original_retrieval_status&&source.original_retrieval_status!==source.retrieval_status&&<small>首次登记：{statusLabels[source.original_retrieval_status]||source.original_retrieval_status}</small>}</p>
   <dl><div><dt>首次查阅</dt><dd><DateValue value={source.accessed}/></dd></div><div><dt>最近核验</dt><dd><DateValue value={source.verified_at}/></dd></div><div><dt>原文更新</dt><dd><DateValue value={source.source_updated}/></dd></div></dl>
   {safeHref(source.url)&&<a href={safeHref(source.url)!} target="_blank" rel="noreferrer">阅读全文 ↗</a>}
  </li>)}</ul>
 </section>;
}
