export function siteHref(href:string,basePath:string){
 const base=basePath.replace(/\/$/,'');
 if(!base||!href.startsWith('/')||href.startsWith('//')||href===base||href.startsWith(base+'/'))return href;
 return base+href;
}
export type SiteRoute={kind:'home'}|{kind:'article';id:string}|{kind:'not-found'};
export function routeForPath(pathname:string,basePath:string):SiteRoute{
 pathname=pathname.replace(/\/index\.html$/,'/');
 const base=basePath.replace(/\/$/,'');
 if(pathname===base||pathname===base+'/')return {kind:'home'};
 if(!pathname.startsWith(base+'/'))return {kind:'not-found'};
 const match=pathname.slice(base.length).match(/^\/read\/([-a-z0-9_]+)\/?$/i);
 return match?{kind:'article',id:match[1]}:{kind:'not-found'};
}
