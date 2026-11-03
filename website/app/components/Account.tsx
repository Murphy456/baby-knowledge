'use client';
import {useEffect,useState} from 'react';
import {Brand} from './Brand';

export default function Account(){
 const [mode,setMode]=useState('login'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[secret,setSecret]=useState(''),[token,setToken]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let alive=true;async function boot(){try{
  const fragment=new URLSearchParams(window.location.hash.slice(1));
  const invite=fragment.get('invite'),setup=fragment.get('setup');
  if(invite||setup)window.history.replaceState(null,'',window.location.pathname);
  if(invite){setToken(invite);setMode('accept');}if(setup){setSecret(setup);setMode('setup');}
  if(new URLSearchParams(window.location.search).has('logout')){await submit({action:'logout'});window.location.replace('/account');return;}
  const response=await fetch('/api/auth'),data:any=await response.json();
  if(!response.ok)throw Error(data.error||'暂时无法连接工作台。');
  if(!data.initialized&&!invite)setMode('setup');
 }catch(e){if(alive)setError((e as Error).message);}finally{if(alive)setLoading(false);}}
 boot();return()=>{alive=false;};},[]);
 async function submit(input:Record<string,unknown>){const response=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});const data:any=await response.json();if(!response.ok)throw Error(data.error||'操作失败。');}
 async function save(e:React.FormEvent){e.preventDefault();setError('');if(mode!=='login'&&password!==confirmation){setError('两次输入的密码不一致。');return;}setBusy(true);try{await submit({action:mode,email,password,secret,token});window.location.replace('/admin');}catch(e){setError((e as Error).message);setBusy(false);}}
 return <main className="setup-page"><Brand/><div className="setup-card account-card"><span className="section-kicker">CONTENT WORKSPACE</span><h1>{mode==='setup'?'开始这一份陪伴。':mode==='accept'?'一起，把知识整理好。':'欢迎回到养育知间。'}</h1><p>{mode==='setup'?'设置首位管理员账号，导入待审校的知识资料。':mode==='accept'?'为受邀账号设置密码。邀请仅可使用一次，有效期为 48 小时。':'使用管理员为你开通的账号登录。'}</p>{error&&<div className="alert error" role="alert">{error}</div>}{loading?<p>正在连接工作台…</p>:<form onSubmit={save}><fieldset className="form-lock" disabled={busy}>
 {mode!=='accept'&&<label className="field">邮箱<input autoComplete="username" type="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></label>}
 {mode==='setup'&&!secret&&<p className="muted">请使用部署时提供的初始化链接，或填写初始化凭证。</p>}
 {mode==='setup'&&<label className="field">初始化凭证<input type="password" required autoComplete="off" value={secret} onChange={e=>setSecret(e.target.value)}/></label>}
 <label className="field">{mode==='login'?'密码':'设置密码'}<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={mode==='login'?1:12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 {mode!=='login'&&<><small className="muted">使用 12–128 个字符，建议选择较长且独立的密码。</small><label className="field">再次输入密码<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmation} onChange={e=>setConfirmation(e.target.value)}/></label></>}
 <button className="button dark full" disabled={busy}>{busy?'正在处理…':mode==='setup'?'创建管理员并导入资料':mode==='accept'?'设置密码并进入后台':'登录工作台 ↗'}</button>
 </fieldset></form>}{mode==='login'?<p className="muted account-help">忘记密码时，请联系管理员重新生成邀请链接。</p>:<p className="account-help"><a className="text-link" href="/account">已有账号，前往登录 ↗</a></p>}<a className="back-link" href="/">← 返回网站</a></div></main>;
}
