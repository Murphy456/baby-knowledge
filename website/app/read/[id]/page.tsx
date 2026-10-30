import Reader from '../../components/Reader';
export default async function ArticlePage({params}:{params:Promise<{id:string}>}){const {id}=await params;return <Reader id={id}/>;}
