import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:{default:'养育知间 · 让成长有据可循',template:'%s · 养育知间'},description:'面向 0–12 个月家庭的中文养育知识库。按月龄与专题阅读，保留来源，专业审校后发布。'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body id="top">{children}</body></html>;}
