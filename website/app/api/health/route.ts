import {getCmsContext} from '@cms-runtime';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const context=await getCmsContext(request);await context.db.prepare('SELECT 1 AS healthy').first();return Response.json({ok:true},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({ok:false},{status:503,headers:{'Cache-Control':'no-store'}});}}
