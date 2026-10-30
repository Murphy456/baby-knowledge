export async function api(resource:string){const r=await fetch('/api/cms?resource='+resource);const d:any=await r.json();if(!r.ok)throw Error(d.error||'读取失败');return d;}
export async function change(input:Record<string,unknown>){const r=await fetch('/api/cms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const d:any=await r.json();if(!r.ok)throw Error(d.error||'保存失败');return d;}
export function displayDate(value:string){return value?new Date(value).toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'}):'—';}
export function today(){return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Shanghai'});}
