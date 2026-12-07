import {useSite} from '../../lib/site-context';
import {parseMarkdownHeading} from '../../lib/article-headings';
import {bibliographySource} from '../../lib/source-policy';
import {Fragment} from 'react';
import {safeHref} from '../../lib/policy';
import type {Source} from '../../lib/types';
export {getArticleHeadings as headings} from '../../lib/article-headings';
export default function Markdown({body,path='',paths={},sources=[],preview=false,sourcePresentation='inline'}:{body:string;path?:string;paths?:Record<string,string>;sources?:Source[];preview?:boolean;sourcePresentation?:'inline'|'cards'}){
 const {href:publicHref}=useSite();
 function inline(text:string){
  return text.split(/(\[[^\]]+\]\([^)]+\)|\*\*.+?\*\*|\[[a-z][a-z0-9_-]*\])/g).map((part,i)=>{
   const link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
   if(link){const safe=safeHref(link[2],path,paths,preview),href=safe?publicHref(safe):null;return href?<a key={i} href={href} target={/^https?:/.test(href)?'_blank':undefined} rel="noreferrer">{link[1]}</a>:<span key={i}>{link[1]}</span>;}
   if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>;
   const id=part.match(/^\[([a-z][a-z0-9_-]*)\]$/)?.[1],source=id&&sources.find(s=>s.id===id);
   if(source)return <a className="citation" key={i} href={safeHref(source.url)||'#'} target="_blank" rel="noreferrer" title={source.title}>{source.publisher}</a>;
   return <Fragment key={i}>{part}</Fragment>;
  });
 }
 function isRegisteredBibliography(text:string){
  const reference=bibliographySource(text);
  return !!reference&&sources.some(source=>source.id===reference.id&&source.url===reference.url);
 }
 const lines=body.replace(/\r\n?/g,'\n').split('\n'),blocks:React.ReactNode[]=[];
 let section=0,sourceSection=false;
 for(let i=0;i<lines.length;i++){
  const line=lines[i].trim();if(!line)continue;
  const heading=parseMarkdownHeading(lines[i]);
  if(heading?.level===1)continue;
  if(heading?.level===2){
   sourceSection=heading.title==='来源与适用边界';
   blocks.push(<h2 key={i} id={'section-'+section++}>{inline(heading.title)}</h2>);continue;
  }
  if(heading?.level===3){blocks.push(<h3 key={i}>{inline(heading.title)}</h3>);continue;}
  if(/^[-*]\s/.test(line)||/^\d+\.\s/.test(line)){
   const ordered=/^\d+\./.test(line),items=[];let j=i;
   while(j<lines.length&&(ordered?/^\d+\.\s/:/^[-*]\s/).test(lines[j].trim())){
    const text=lines[j].trim().replace(/^(\d+\.|[-*])\s+/,'');
    if(!(sourcePresentation==='cards'&&sourceSection&&isRegisteredBibliography(text)))items.push(<li key={j}>{inline(text)}</li>);
    j++;
   }
   if(items.length)blocks.push(ordered?<ol key={i}>{items}</ol>:<ul key={i}>{items}</ul>);
   i=j-1;continue;
  }
  if(line.includes('|')&&i+1<lines.length&&/^[|:\s-]+$/.test(lines[i+1])&&lines[i+1].includes('-')){
   const cells=(s:string)=>s.replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
   const header=cells(line),rows=[];let j=i+2;
   while(j<lines.length&&lines[j].includes('|')){rows.push(cells(lines[j]));j++;}
   blocks.push(<div className="table-scroll" key={i}><table><thead><tr>{header.map((c,k)=><th key={k}>{inline(c)}</th>)}</tr></thead><tbody>{rows.map((row,k)=><tr key={k}>{row.map((c,n)=><td key={n}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);
   i=j-1;continue;
  }
  if(/^---+$/.test(line)){blocks.push(<hr key={i}/>);continue;}
  const paragraph=[line];
  while(i+1<lines.length&&lines[i+1].trim()&&!parseMarkdownHeading(lines[i+1])&&!/^([-*]\s|\d+\.\s)/.test(lines[i+1].trim()))paragraph.push(lines[++i].trim());
  blocks.push(<p key={i}>{inline(paragraph.join(' '))}</p>);
 }
 return <div className="markdown">{blocks}</div>;
}
