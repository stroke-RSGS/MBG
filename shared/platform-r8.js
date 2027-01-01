/* Optional online backend and offline-compatible player profile / XP. */
(function(){
'use strict';
const A=['🛰️','🌾','🏍️','🤖','🍲','🌴','🚀','🚌'],sessionKey='mbg_r8_online_user';
const getLocal=()=>{try{return JSON.parse(localStorage.getItem(sessionKey)||'null')}catch(e){return null}};
const setLocal=v=>{try{if(v)localStorage.setItem(sessionKey,JSON.stringify(v));else localStorage.removeItem(sessionKey)}catch(e){}};
const season=()=>new Date().toISOString().slice(0,7);
function get(){const s=MBG.getState(),r=s.r8||{};r.name=typeof r.name==='string'?r.name.slice(0,24):'Pemain MBG';r.avatar=A.includes(r.avatar)?r.avatar:A[0];r.region=['ID','OTHER'].includes(r.region)?r.region:'';r.xp=Number.isFinite(r.xp)?Math.max(0,r.xp):0;if(!r.pass||r.pass.id!==season())r.pass={id:season(),xp:0,claimed:[]};r.pass.claimed=Array.isArray(r.pass.claimed)?r.pass.claimed:[];s.r8=r;return [s,r]}
function edit(fn){const [s,r]=get();const result=fn(r,s);MBG.saveState(s);return result}
const tiers=[{xp:50,reward:100},{xp:150,reward:200},{xp:300,reward:300},{xp:500,reward:500},{xp:800,reward:800},{xp:1200,reward:1200}];
const P={get:()=>get()[1],avatars:A,tiers,level:()=>1+Math.floor(get()[1].xp/100),xp:n=>{if(!Number.isFinite(n)||n<=0)return;edit(r=>{r.xp+=Math.min(n,100);r.pass.xp+=Math.min(n,100)})},profile:(name,avatar,region)=>edit(r=>{if(typeof name==='string'&&name.trim().length>=2)r.name=name.trim().slice(0,24);if(A.includes(avatar))r.avatar=avatar;if(['','ID','OTHER'].includes(region))r.region=region}),claim:i=>edit((r,s)=>{const t=tiers[i];if(!t||r.pass.claimed.includes(i)||r.pass.xp<t.xp)return 0;r.pass.claimed.push(i);s.coins+=t.reward;s.totalEarned+=t.reward;return t.reward})};
MBG.Platform=P;
const oldTrack=MBG.R4.track;MBG.R4.track=(id,n=1)=>{oldTrack(id,n);if(MBG.R4.tasks.some(t=>t[0]===id))P.xp(n*8)};
const record=MBG.recordPlay;MBG.recordPlay=id=>{const n=record(id);if(n===1)P.xp(15);return n};
const root=location.pathname.includes('/games/')?'../':'./';
async function api(p,method='GET',body,extra={}){
 if(location.protocol==='file:')throw new Error('Mode file: server online tidak tersedia');
 const opts={method,credentials:'same-origin',cache:'no-store',headers:{...extra},signal:AbortSignal.timeout?AbortSignal.timeout(8000):undefined};
 if(method!=='GET'){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body||{});}
 let resp;try{resp=await fetch(new URL(root+'api/'+p,location.href),opts)}catch(e){throw Error('Server offline atau tidak dapat dijangkau')}
 let data;try{data=await resp.json()}catch(e){throw Error('Server belum aktif. Gunakan paket Node.js untuk online.')}
 if(!resp.ok){if(resp.status===401)setLocal(null);throw Error(data.error||'Permintaan gagal')}
 return data;
}
const Online={api,token:()=>!!getLocal(),user:getLocal,health:async()=>{try{return await api('health')}catch(e){return null}},
 auth:async(type,username,password)=>{const d=await api(type,'POST',{username,password});setLocal(d.user);P.profile(d.user.name,d.user.avatar,d.user.region);return d.user},
 me:async()=>{const d=await api('me');setLocal(d.user);return d},
 logout:async()=>{try{await api('logout','POST',{})}finally{setLocal(null)}},
 profile:async(name,avatar,region)=>{const d=await api('profile','POST',{name,avatar,region});setLocal(d.user);P.profile(d.user.name,d.user.avatar,d.user.region);return d.user},
 upload:async()=>{const info=await api('me');return api('cloud','POST',{state:MBG.getState(),expected:info.cloudDate})},
 download:async()=>{const d=await api('cloud');if(!d.cloud)return false;const s=d.cloud.state;if(!s||typeof s!=='object'||!Number.isFinite(s.coins)||!s.scores||typeof s.scores!=='object')throw Error('Save cloud tidak valid');MBG.saveState(s);return true},
 createRoom:()=>api('rooms','POST',{}),joinRoom:code=>api('rooms/'+encodeURIComponent(code.toUpperCase())+'/join','POST',{}),
 setScoreShare:val=>{try{localStorage.setItem('mbg_r8_score_share',val?'1':'0')}catch(e){}},
 scoreShare:()=>{try{return localStorage.getItem('mbg_r8_score_share')==='1'}catch(e){return false}}
};
MBG.Online=Online;
const pending=new Map();const submit=MBG.submitScore;MBG.submitScore=(id,score)=>{const r=submit(id,score);if(r.isNew&&id!=='mecha-arena'&&Online.token()&&Online.scoreShare())pending.set(id,Math.max(pending.get(id)||0,r.best));return r};
let flushing=false;async function flush(){if(flushing||!Online.token()||!Online.scoreShare())return;flushing=true;for(const [id,n] of pending){try{await api('score','POST',{game:id,score:n});if(pending.get(id)===n)pending.delete(id)}catch(e){break}}flushing=false}
setInterval(flush,2200);
addEventListener('pagehide',()=>{if(!Online.token()||!Online.scoreShare())return;for(const [id,n] of pending)fetch(new URL(root+'api/score',location.href),{method:'POST',credentials:'same-origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({game:id,score:n})}).catch(()=>{})});
Online.publish=async()=>{if(!Online.scoreShare())throw Error('Aktifkan pilihan publikasi skor');for(const [id,n] of Object.entries(MBG.getState().scores||{})){if(id==='mecha-arena'||!MBG.R4.games[id]||!Number.isSafeInteger(n)||n<0)continue;await api('score','POST',{game:id,score:n})}};
})();
