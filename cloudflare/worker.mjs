const ORIGIN='https://appassets.androidplatform.net';
const BASE='https://lazastore.asiacell.bond';
const encode=s=>new TextEncoder().encode(s);
const cors={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,Prefer,x-upsert','Access-Control-Max-Age':'86400','X-Content-Type-Options':'nosniff'};
const json=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}});
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
async function digest(s){return hex(await crypto.subtle.digest('SHA-256',encode(s)))}
async function equal(a,b){const x=await digest(a),y=await digest(b);let d=0;for(let i=0;i<x.length;i++)d|=x.charCodeAt(i)^y.charCodeAt(i);return d===0}
async function sign(env,s){const k=await crypto.subtle.importKey('raw',encode(env.ADMIN_PASSWORD),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',k,encode(s)))}
const ready=env=>typeof env.ADMIN_PASSWORD==='string'&&env.ADMIN_PASSWORD.length>=24&&typeof env.ADMIN_EMAIL==='string'&&env.ADMIN_EMAIL.includes('@');
async function authorized(req,env){
 if(!ready(env))return false;
 const t=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
 if(/^s1\.[a-f0-9]{64}$/.test(t)){
  const key=await sign(env,'session:'+env.ADMIN_EMAIL.trim().toLowerCase()+':'+t);
  return !!await env.DB.prepare('SELECT token_hash FROM admin_sessions WHERE token_hash=?').bind(key).first();
 }
 const [expiry,nonce,mac,...extra]=t.split('.');
 if(extra.length||!/^\d{10}$/.test(expiry||'')||! /^[a-f0-9]{32}$/.test(nonce||'')||! /^[a-f0-9]{64}$/.test(mac||'')||Number(expiry)<=Date.now()/1000)return false;
 return equal(mac,await sign(env,expiry+'.'+nonce));
}
const image=v=>typeof v==='string'&&(/^[a-zA-Z0-9_-]{1,80}$/.test(v)||v.startsWith(BASE+'/images/')&&/^[a-f0-9]{32}\.jpg$/.test(v.slice((BASE+'/images/').length)));
const str=(s,n)=>typeof s==='string'&&s.length<=n;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
function valid(c){
 if(!c||!Array.isArray(c.products)||c.products.length>5000||!Array.isArray(c.countries)||c.countries.length<1||c.countries.length>50||!c.countries.every(s=>str(s,80)&&s.trim())||!Array.isArray(c.stories)||c.stories.length>12||!c.stories.every(image)||!str(c.phone,15)||c.phone&&!/^\d{7,15}$/.test(c.phone))return false;
 const codes=new Set();
 for(const p of c.products){if(p===null)continue;if(!p||!str(p.name,200)||!p.name.trim()||!integer(p.price)||!integer(p.code)||codes.has(p.code)||!integer(p.country)||p.country>=c.countries.length||!str(p.tag,100)||!str(p.description,3000)||!integer(p.order)||typeof p.visible!=='boolean'||typeof p.featured!=='boolean'||!Array.isArray(p.images)||!p.images.length||p.images.length>12||!p.images.every(image))return false;codes.add(p.code)}
 return true
}
async function bytes(req,max){
 const length=Number(req.headers.get('Content-Length')||0);if(length>max)throw new Error('size');
 if(!req.body)return new Uint8Array();
 const reader=req.body.getReader(),chunks=[];let n=0;
 while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max){await reader.cancel();throw new Error('size')}chunks.push(value)}
 const out=new Uint8Array(n);let i=0;for(const c of chunks){out.set(c,i);i+=c.length}return out
}
async function body(req,max){return JSON.parse(new TextDecoder().decode(await bytes(req,max)))}
async function catalog(env,admin=false){
 const row=await env.DB.prepare('SELECT data,revision FROM catalog WHERE id=1').first();
 if(!row)return json({error:'uninitialized'},503);
 const data=JSON.parse(row.data);
 if(!admin)data.products=data.products.map(p=>p&&p.visible?p:null);
 return json([{data,revision:row.revision}]);
}
export default {async fetch(req,env,ctx){
 try{
 const u=new URL(req.url),p=u.pathname,m=req.method;
 if(req.headers.get('Origin')&&req.headers.get('Origin')!==ORIGIN)return json({error:'origin'},403);
 if(m==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(p==='/health'&&m==='GET')return json({ok:!!env.DB&&!!env.IMAGES,adminConfigured:ready(env)});
 if(p==='/catalog'&&m==='GET')return await catalog(env);
 if(p.startsWith('/images/')&&m==='GET'){
  const key=p.slice(8);if(!/^[a-f0-9]{32}\.jpg$/.test(key))return json({error:'not found'},404);
  const cacheKey=new Request(BASE+p),cache=caches.default,hit=await cache.match(cacheKey);
  if(hit)return hit;
  const obj=await env.IMAGES.get(key);if(!obj)return json({error:'not found'},404);
  const res=new Response(obj.body,{headers:{...cors,'Content-Type':'image/jpeg','Cache-Control':'public, max-age=31536000, immutable','ETag':obj.httpEtag}});
  ctx.waitUntil(cache.put(cacheKey,res.clone()));return res;
 }
 if(p==='/admin/login'&&m==='POST'){
  if(!ready(env))return json({error:'admin not configured'},503);
  const bucket=Math.floor(Date.now()/900000);
  const count=await env.DB.prepare('INSERT INTO login_limits(bucket,attempts) VALUES(?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<20 RETURNING attempts').bind(bucket).first();
  if(!count)return json({error:'try later'},429);
  ctx.waitUntil(env.DB.prepare('DELETE FROM login_limits WHERE bucket<?').bind(bucket-2).run());
  const b=await body(req,4096);
  if(typeof b.email!=='string'||typeof b.password!=='string'||!await equal(b.email.trim().toLowerCase(),env.ADMIN_EMAIL.trim().toLowerCase())||!await equal(b.password,env.ADMIN_PASSWORD))return json({error:'invalid credentials'},401);
  const exp=Math.floor(Date.now()/1000)+3600,nonce=hex(crypto.getRandomValues(new Uint8Array(16))),s=exp+'.'+nonce;
  if(b.persistent===true){
   const session='s1.'+hex(crypto.getRandomValues(new Uint8Array(32)));
   const key=await sign(env,'session:'+env.ADMIN_EMAIL.trim().toLowerCase()+':'+session);
   await env.DB.prepare('INSERT INTO admin_sessions(token_hash,created_at) VALUES(?,?)').bind(key,Math.floor(Date.now()/1000)).run();
   return json({access_token:session});
  }
  return json({access_token:s+'.'+await sign(env,s)});
 }
 if(!p.startsWith('/admin/'))return json({error:'not found'},404);
 if(!await authorized(req,env))return json({error:'unauthorized'},401);
 if(p==='/admin/logout'&&m==='POST'){
  const t=(req.headers.get('Authorization')||'').replace(/^Bearer /,'');
  if(/^s1\.[a-f0-9]{64}$/.test(t))await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(await sign(env,'session:'+env.ADMIN_EMAIL.trim().toLowerCase()+':'+t)).run();
  return json({ok:true});
 }
 if(p==='/admin/catalog'&&m==='GET')return await catalog(env,true);
 if(p==='/admin/catalog'&&m==='PATCH'){
  const b=await body(req,2*1024*1024);
  if(!integer(b.revision)||b.revision<1||!valid(b.data))return json({error:'invalid catalog'},400);
  const r=await env.DB.prepare('UPDATE catalog SET data=?,revision=? WHERE id=1 AND revision=?').bind(JSON.stringify(b.data),b.revision,b.revision-1).run();
  if(!r.meta.changes)return json({error:'conflict'},409);
  return json([{data:b.data,revision:b.revision}]);
 }
 if(p.startsWith('/admin/images/')&&m==='POST'){
  const key=p.slice(14);if(!/^[a-f0-9]{32}\.jpg$/.test(key)||req.headers.get('Content-Type')!=='image/jpeg')return json({error:'invalid image'},400);
  const b=await bytes(req,5*1024*1024);
  if(b.length<4||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return json({error:'invalid jpeg'},400);
  if(await env.IMAGES.head(key))return json({error:'exists'},409);
  await env.IMAGES.put(key,b,{httpMetadata:{contentType:'image/jpeg',cacheControl:'public, max-age=31536000, immutable'}});
  return json({ok:true},201);
 }
 return json({error:'not found'},404);
 }catch(e){console.error('Lazastore request failure',e instanceof Error?e.name:'UnknownError');return json({error:e?.message==='size'?'request too large':'request failed'},e?.message==='size'?413:500)}
}};
