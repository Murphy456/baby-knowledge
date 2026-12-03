import Library from '../app/components/Library';
import Reader from '../app/components/Reader';
import {Header,Footer} from '../app/components/Brand';
import {SiteContext} from '../lib/site-context';
import type {SiteRoute} from '../lib/site-links';
import catalog from '@pages-catalog';
import config from './publication.json';
export default function App({route}:{route:SiteRoute}){
 const exists=route.kind==='article'&&catalog.articles.some(a=>a.id===route.id);
 return <SiteContext.Provider value={{basePath:config.basePath,collection:catalog}}>{route.kind==='home'?<Library/>:exists&&route.kind==='article'?<Reader id={route.id}/>:<><Header/><main className="container reader"><div className="empty-state"><h1>没有找到这篇资料</h1><p>链接可能已更新，或文章尚未公开。</p><a className="button dark" href={config.basePath+'/'}>返回知识百科</a></div></main><Footer/></>}</SiteContext.Provider>;
}
