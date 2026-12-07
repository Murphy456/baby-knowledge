export interface ArticleHeading {id:string;title:string}
const trimHeading=(line:string)=>line.replace(/^[ \t\u3000]+|[ \t\u3000]+$/g,'');
export function parseMarkdownHeading(line:string):{level:number;title:string}|undefined{
 const match=trimHeading(line).match(/^(#{1,3})[ \t\u3000]+(.+)$/);
 return match?{level:match[1].length,title:trimHeading(match[2])}:undefined;
}
export function getArticleHeadings(body:string):ArticleHeading[]{
 return body.replace(/\r\n?/g,'\n').split('\n').map(parseMarkdownHeading).filter(heading=>heading?.level===2).map((heading,index)=>({id:'section-'+index,title:heading!.title}));
}
export function getHelpTarget(body:string,helpHeading?:string):ArticleHeading|undefined{
 if(!helpHeading)return undefined;
 const matches=getArticleHeadings(body).filter(heading=>heading.title===helpHeading);
 return matches.length===1?matches[0]:undefined;
}
