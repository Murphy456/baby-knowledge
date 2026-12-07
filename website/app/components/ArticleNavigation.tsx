import type {ArticleHeading} from '../../lib/article-headings';
export default function ArticleNavigation({headings}:{headings:ArticleHeading[]}){
 if(!headings.length)return null;
 const links=headings.map(heading=><a href={'#'+heading.id} key={heading.id}>{heading.title}</a>);
 return <><details className="mobile-toc"><summary>本篇目录</summary><nav aria-label="本篇目录（手机）">{links}</nav></details>
  <aside className="reader-toc"><span>本篇目录</span><nav aria-label="本篇目录（桌面）">{links}</nav><a className="back-link" href="#top">回到顶部 ↑</a></aside></>;
}
