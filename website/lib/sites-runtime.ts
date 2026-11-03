import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../app/chatgpt-auth';
import {CmsError} from './types';
import type {CmsContext} from './runtime-contract';
export async function getCmsContext(request:Request):Promise<CmsContext>{
 if(!env.DB)throw new CmsError(503,'数据库尚未连接。');
 const host=new URL(request.url).hostname;
 const ownerEmail=(env as unknown as Record<string,string>).OWNER_EMAIL||(process.env.NODE_ENV==='development'&&['localhost','127.0.0.1','[::1]'].includes(host)?'seedy@sites.test':'');
 return {db:env.DB,user:await getChatGPTUser(),ownerEmail,origin:new URL(request.url).origin,auth:{mode:'sites',loginUrl:'/signin-with-chatgpt?return_to=%2Fadmin',loginLabel:'使用 ChatGPT 登录 ↗',logoutUrl:'/signout-with-chatgpt?return_to=%2Fadmin'}};
}
