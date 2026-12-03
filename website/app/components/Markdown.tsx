import {useSite} from '../../lib/site-context';
import {Fragment} from 'react';
import {safeHref} from '../../lib/policy';
import type {Source} from '../../lib/types';
export function headings(body:string){return body.split('\n').filter(l=>/^##\s/.test(l)).map((l,i)=>({id:'section-'+i,title:l.replace(/^##\s+/, '')}));}
export default function Markdown({body,path='',paths={},sources=[],preview=false}:{body:string;path?:string;paths?:Record<string,string>;sources?:Source[];preview?:boolean}){
const {href:publicHref}=useSite();
function inline(text:string){const parts=text.split(/(\[[^\]]+\]\([^)]+\)|\*\*.+?\*\*|\[[a-z][a-z0-9-]+\])/g);return parts.map((part,i)=>{
const link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);if(link){const safe=safeHref(link[2],path,paths,preview),href=safe?publicHref(safe):null;return href?<a key={i} href={href} target={/^https?:/.test(href)?'_blank':undefined} rel="noreferrer">{link[1]}</a>:<span key={i}>{link[1]}</span>;}
if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>;
const id=part.match(/^\[([a-z][a-z0-9-]+)\]$/)?.[1],source=id&&sources.find(s=>s.id===id);if(source)return <a className="citation" key={i} href={safeHref(source.url)||'#'} target="_blank" rel="noreferrer" title={source.title}>{source.publisher}</a>;
return <Fragment key={i}>{part}</Fragment>;});}
const lines=body.split('\n'),blocks:React.ReactNode[]=[];let section=0;
for(let i=0;i<lines.length;i++){const line=lines[i].trim();if(!line)continue;
if(/^#\s/.test(line))continue;
if(/^##\s/.test(line)){blocks.push(<h2 key={i} id={'section-'+section++}>{inline(line.replace(/^##\s+/,''))}</h2>);continue;}
if(/^###\s/.test(line)){blocks.push(<h3 key={i}>{inline(line.replace(/^###\s+/,''))}</h3>);continue;}
if(/^[-*]\s/.test(line)||/^\d+\.\s/.test(line)){const ordered=/^\d+\./.test(line),items=[];let j=i;while(j<lines.length&&(ordered?/^\d+\.\s/:/^[-*]\s/).test(lines[j].trim())){items.push(<li key={j}>{inline(lines[j].trim().replace(/^(\d+\.|[-*])\s+/,''))}</li>);j++;}blocks.push(ordered?<ol key={i}>{items}</ol>:<ul key={i}>{items}</ul>);i=j-1;continue;}
if(line.includes('|')&&i+1<lines.length&&/^[|:\s-]+$/.test(lines[i+1])&&lines[i+1].includes('-')){const cells=(s:string)=>s.replace(/^\||\|$/g,'').split('|').map(c=>c.trim());const header=cells(line),rows=[];let j=i+2;while(j<lines.length&&lines[j].includes('|')){rows.push(cells(lines[j]));j++;}blocks.push(<div className="table-scroll" key={i}><table><thead><tr>{header.map((c,k)=><th key={k}>{inline(c)}</th>)}</tr></thead><tbody>{rows.map((row,k)=><tr key={k}>{row.map((c,n)=><td key={n}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);i=j-1;continue;}
if(/^---+$/.test(line)){blocks.push(<hr key={i}/>);continue;}
const paragraph=[line];while(i+1<lines.length&&lines[i+1].trim()&&!/^(#{1,3}\s|[-*]\s|\d+\.\s)/.test(lines[i+1].trim()))paragraph.push(lines[++i].trim());blocks.push(<p key={i}>{inline(paragraph.join(' '))}</p>);}
return <div className="markdown">{blocks}</div>;
}
