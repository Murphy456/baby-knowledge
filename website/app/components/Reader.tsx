'use client';
import {useEffect,useState} from 'react';
import {hasTrustedClinicalReview} from '../../lib/review-policy';
import {useSite} from '../../lib/site-context';
import {getArticleHeadings,getHelpTarget} from '../../lib/article-headings';
import {getRelatedArticles,getAdjacentMonthlyGuides} from '../../lib/related-articles';
import {ageLabel,topicFor} from '../../lib/topics';
import type {Article,Source} from '../../lib/types';
import {Header,Footer} from './Brand';
import Markdown from './Markdown';
import SourceCards from './SourceCards';
import ArticleNavigation from './ArticleNavigation';

export default function Reader({id}:{id:string}){
 const {collection,href}=useSite();
 const [article,setArticle]=useState<Article|null>(collection?.articles.find(a=>a.id===id)??null);
 const [all,setAll]=useState<Article[]>(collection?.articles??[]);
 const [sources,setSources]=useState<Source[]>(collection?.sources??[]);
 const [error,setError]=useState(''),[loading,setLoading]=useState(!collection),[preview,setPreview]=useState(false);
 useEffect(()=>{
  if(collection)return;
  const internal=new URLSearchParams(window.location.search).get('preview')==='1';
  setPreview(internal);
  fetch('/api/cms?resource='+(internal?'articles':'public')).then(async response=>{
   const data:any=await response.json();
   if(!response.ok)throw Error(data.error);
   const found=data.articles.find((a:Article)=>a.id===id&&!a.archived);
   if(!found)throw Error('文章尚未发布或已归档。');
   setArticle(found);setAll(data.articles);setSources(data.sources);
  }).catch(error=>setError(error.message)).finally(()=>setLoading(false));
 },[id,collection]);
 const reviewed=!!article&&hasTrustedClinicalReview(article,!!collection);
 const paths=Object.fromEntries(all.filter(a=>a.path).map(a=>[a.path!,a.id]));
 const headings=article?getArticleHeadings(article.body_markdown):[];
 const help=article?getHelpTarget(article.body_markdown,article.help_heading):undefined;
 const related=article?getRelatedArticles(article,all):[];
 const adjacent=article?getAdjacentMonthlyGuides(article,all):{};
 return <>
  <Header preview={preview}/>
  {preview&&<div className="preview-banner">◉ 内部审校预览 · 本文尚未经专业审校，请勿作为诊疗依据</div>}
  <main className="reader container">
   <a className="back-link" href={href(preview?'/?preview=1#library':'/#library')}>← 返回知识百科</a>
   {loading?<div className="empty-state">正在打开文章…</div>:error?<div className="empty-state"><h1>这篇知识还没有准备好</h1><p>{error}</p><a className="button dark" href={href('/')}>返回首页</a></div>:article&&<>
    {collection&&!reviewed&&<div className="collection-notice"><strong>待专业审校的资料整理</strong><span>本文尚未经专业审校。请结合原始来源核实，不能作为个体诊疗或用药依据。</span></div>}
    <header className="article-heading">
     <div className="section-kicker">{topicFor(article.tags).title} / {ageLabel(article.age_months)}</div>
     <h1>{article.title}</h1><p>{article.summary}</p>
     <div className="reading-meta"><span>更新于 {article.updated.slice(0,10)}</span><span>{article.source_ids.length} 条引用来源</span><span>{reviewed?'已完成专业审校':'待专业审校'}</span></div>
     {reviewed&&<small>审校：{article.reviewer}（{article.reviewer_qualification}） · {article.reviewed_at}</small>}
     {collection&&article.path&&<a className="text-link edit-page" href={'https://github.com/Murphy456/baby-knowledge/edit/main/'+article.path.split('/').map(encodeURIComponent).join('/')}>在 GitHub 编辑本页</a>}
     {help&&<a className="help-shortcut" href={'#'+help.id}>何时求助 ↓</a>}
    </header>
    <div className="reader-layout">
     <ArticleNavigation headings={headings}/>
     <article>
      <Markdown preview={preview} body={article.body_markdown} path={article.path} paths={paths} sources={sources} sourcePresentation={collection?'cards':'inline'}/>
      {collection&&<SourceCards sources={sources} sourceIds={article.source_ids}/>}
      <div className="reading-boundary">本页用于知识学习与照护沟通，不能代替个体医疗评估。宝宝有异常表现时，请联系专业医护人员。</div>
      {(adjacent.previous||adjacent.next)&&<nav className="month-navigation" aria-label="相邻月龄指南"><div>{adjacent.previous&&<a href={href('/read/'+adjacent.previous.id+'/'+(preview?'?preview=1':''))}>← {adjacent.previous.title}</a>}</div><div>{adjacent.next&&<a href={href('/read/'+adjacent.next.id+'/'+(preview?'?preview=1':''))}>{adjacent.next.title} →</a>}</div></nav>}
      {!!related.length&&<section className="related"><h2>{article.tags.includes('monthly-guide')?'本月核心专题':'继续了解'}</h2>{related.map(a=><a href={href('/read/'+a.id+'/'+(preview?'?preview=1':''))} key={a.id}>{a.title}<span>↗</span></a>)}</section>}
     </article>
    </div>
   </>}
  </main><Footer preview={preview}/>
 </>;
}
