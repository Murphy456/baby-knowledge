export async function handleAuth(_request:Request){return Response.json({error:'请使用站点的 ChatGPT 登录。'},{status:404,headers:{'Cache-Control':'no-store'}});}
