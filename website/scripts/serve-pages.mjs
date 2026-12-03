import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export function createPagesServer(directory,basePath){
 const root=path.resolve(directory),base=basePath.replace(/\/$/,'');
 return http.createServer((req,res)=>{
  let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400).end();return;}
  if(pathname===base){res.writeHead(301,{location:base+'/'}).end();return;}
  let file=pathname.startsWith(base+'/')?path.resolve(root,'.'+pathname.slice(base.length)):'';
  if((file!==root&&!file.startsWith(root+path.sep))||file.includes('\0')){res.writeHead(404).end('Not found');return;}
  try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');}catch{}
  let status=200;if(!fs.existsSync(file)||!fs.statSync(file).isFile()){status=404;file=path.join(root,'404.html');}
  const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.xml':'application/xml','.svg':'image/svg+xml'}[path.extname(file)]||'text/plain; charset=utf-8';
  res.writeHead(status,{'Content-Type':type});fs.createReadStream(file).pipe(res);
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const root=path.resolve(import.meta.dirname,'..'),config=JSON.parse(fs.readFileSync(path.join(root,'static-site/publication.json'),'utf8'));const server=createPagesServer(path.join(root,'out'),config.basePath);server.listen(Number(process.env.PORT||3042),'127.0.0.1',()=>console.log('Static preview: http://127.0.0.1:'+server.address().port+config.basePath+'/'));}
