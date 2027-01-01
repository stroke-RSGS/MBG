/* Original MBG expansion games. 3D geometry only, no dependency on PBR. */
(function(){
'use strict';
const id=MBG.R4.game(), $=id=>document.getElementById(id), clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
if(!MBGFX.checkThree())return;
const renderer=MBGFX.createRenderer();if(!renderer)return;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(47,innerWidth/innerHeight,.1,160);
const group=new THREE.Group();scene.add(group);let running=false,elapsed=0,uiTimer=0,game=null;
const low=MBG.R4.profile()==='low'||MBG.R4.profile()==='safe';
const input={up:false,down:false,left:false,right:false,fire:false};const keyMap={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'fire'};
function clear(){for(const k in input)input[k]=false}
addEventListener('keydown',e=>{if(keyMap[e.code]&&running&&!MBG.R4.paused){e.preventDefault();input[keyMap[e.code]]=true}});
addEventListener('keyup',e=>{if(keyMap[e.code])input[keyMap[e.code]]=false});addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
for(const b of document.querySelectorAll('[data-dir],#exp-fire')){const k=b.dataset.dir||'fire';b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input[k]=true});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>input[k]=false)}
// Offline procedural surface detail. No lights, PBR, or downloaded textures.
const mat=(c,more={})=>new MBGFX.CompatMaterial({color:c,...more});
const tex=MBGFX.textures, geomCache=new Map(), materialCache=new Map(), surfaceCache=new Map();
function cached(k,f){if(!geomCache.has(k))geomCache.set(k,f());return geomCache.get(k)}
function material(c){if(!materialCache.has(c))materialCache.set(c,mat(c));return materialCache.get(c)}
function surf(name,make){if(!surfaceCache.has(name)){const t=make();surfaceCache.set(name,mat(0xffffff,{map:t.map||t}))};return surfaceCache.get(name)}
function mesh(g,m,x=0,y=0,z=0,parent=group){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
function box(w,h,d,c,x,y,z,parent=group){return mesh(cached('b'+[w,h,d],()=>new THREE.BoxGeometry(w,h,d)),typeof c==='number'?material(c):c,x,y,z,parent)}
function round(w,h,d,r,c,x,y,z,parent=group){return mesh(cached('r'+[w,h,d,r],()=>MBGFX.geo.roundedBox(w,h,d,r,1)),typeof c==='number'?material(c):c,x,y,z,parent)}
function cyl(r1,r2,h,c,x,y,z,parent=group,n=12){return mesh(cached('c'+[r1,r2,h,n],()=>new THREE.CylinderGeometry(r1,r2,h,n)),typeof c==='number'?material(c):c,x,y,z,parent)}
function sphere(r,c,x,y,z,parent=group,n=12){return mesh(cached('s'+[r,n],()=>new THREE.SphereGeometry(r,n,8)),typeof c==='number'?material(c):c,x,y,z,parent)}
const shadowMat=new THREE.MeshBasicMaterial({map:tex.blobShadow(),transparent:true,depthWrite:false,opacity:.75});
function shadow(x,z,s,parent=group,sy=s,y=.025){const o=mesh(cached('plane',()=>new THREE.PlaneGeometry(1,1)),shadowMat,x,y,z,parent);o.rotation.x=-Math.PI/2;o.scale.set(s*2,sy*2,1);return o}
function paint(m,c){if(m.baseColor){m.baseColor.setHex(c).convertSRGBToLinear();m._lastLevel=-1}else m.color.setHex(c)}
function surfaceTexture(type){
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');let n=23119;
 const rand=()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
 const base={sand:'#d9c18f',soil:'#a17a51',water:'#399fb2',solar:'#263d69',glass:'#5c8298',leaf:'#b2c398'}[type];ctx.fillStyle=base;ctx.fillRect(0,0,256,256);
 if(type==='glass'){const g=ctx.createLinearGradient(0,0,256,256);g.addColorStop(0,'#b6d5e1');g.addColorStop(.4,'#466b81');g.addColorStop(.48,'#8ab2c9');g.addColorStop(.5,'#456579');g.addColorStop(1,'#263f52');ctx.fillStyle=g;ctx.fillRect(0,0,256,256)}
 else if(type==='water'){for(let i=0;i<280;i++){const x=rand()*256,y=rand()*256;ctx.strokeStyle=rand()<.5?'#d5f4ed44':'#146d8e44';ctx.lineWidth=.7+rand()*1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+9,y-5,x+18,y+5,x+30+rand()*13,y);ctx.stroke()}}
 else if(type==='leaf'){for(let i=0;i<3000;i++){ctx.fillStyle=['#496a343c','#e2e7a866','#76924755','#2c523044'][Math.floor(rand()*4)];ctx.beginPath();ctx.ellipse(rand()*256,rand()*256,1+rand()*4,1+rand()*2,rand()*6.28,0,6.28);ctx.fill()}}else if(type==='solar'){for(let x=0;x<256;x+=32)for(let y=0;y<256;y+=32){ctx.fillStyle='#'+['244974','31517f','304470','305380'][Math.floor(rand()*4)];ctx.fillRect(x+1,y+1,30,30);ctx.fillStyle='#94b8dc66';ctx.fillRect(x+15,y,1,32)}ctx.strokeStyle='#c1d0d9';ctx.lineWidth=5;ctx.strokeRect(2,2,252,252)}
 else{for(let i=0;i<12000;i++){ctx.fillStyle=rand()<.5?'#573d2533':'#f8e4ba44';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2)}if(type==='soil'){for(let i=0;i<4;i++){let y=i*64+9;const g=ctx.createLinearGradient(0,y,0,y+34);g.addColorStop(0,'#513e2eaa');g.addColorStop(.5,'#6e503288');g.addColorStop(1,'#dcbc8b55');ctx.fillStyle=g;ctx.fillRect(0,y,256,34)}}}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=2;return t
}
function ground(color,size=75,kind='grass'){let m=surf(kind+'ground'+size,()=>{if(kind==='water'){const t=surfaceTexture('water');t.repeat.set(10,10);return t}if(kind==='concrete')return tex.concrete('#44515a',false,12,12);return tex.grass('#72914f',size/3,size/3)});const o=box(size,.4,size,m,0,-.22,0);return o}
let dome;function sky(top=0x68bceb,horizon=0xd2e9d3){scene.background=new THREE.Color(top);scene.fog=new THREE.FogExp2(horizon,.009);if(!low)dome=MBGFX.createSkyDome(scene,{radius:115,top:0x397eae,mid:top,horizon,ground:0x71816c,sunDir:new THREE.Vector3(-.45,.55,-.6),cloudiness:.3})}
function tree(x,z,parent=group){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);shadow(.2,.25,1.2,g);const bark=surf('bark',()=>tex.wood('#80634a','#594637',1,2));cyl(.09,.18,1.85,bark,0,.92,0,g,8);const h=1.63;for(const [dx,dy,dz,r,col] of [[0,.48,0,.77,0x55804a],[-.48,.05,.08,.62,0x638f4a],[.45,.15,-.13,.71,0x70934b],[.1,.27,.44,.65,0x4b7945]]){const leafMat=surf('foliage'+col,()=>surfaceTexture('leaf'));paint(leafMat,col);const leaf=mesh(cached('leaf'+r,()=>{const geo=new THREE.IcosahedronGeometry(r,low?0:1);const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const v=1+.115*Math.sin(x*13+y*19+z*17)+.055*Math.cos(x*27-y*23);pos.setXYZ(i,x*v,y*v,z*v)}geo.computeVertexNormals();return geo}),leafMat,dx,h+dy,dz,g);leaf.scale.set(1,.88,1)}return g}
function house(x,z,c=0xf7e3c0,parent=group){const g=new THREE.Group();g.position.set(x,0,z);parent.add(g);shadow(.15,.15,2,g,1.9);const trim=0xe1d7bd;
box(2.85,.17,2.75,0x928f81,0,.085,0,g);box(2.75,1.82,2.6,c,0,.99,0,g);
const roof=surf('roof',()=>tex.roofTiles('#a3563e',2,2));
for(const side of [-1,1]){const r=box(1.80,.13,3.03,roof,side*.76,2.09,0,g);r.rotation.z=-side*.46;box(.09,.12,3.08,0x77665b,side*1.54,1.77,0,g)}
const att=cyl(0,1.86,.73,c,0,2.08,0,g,4);att.rotation.y=Math.PI/4;box(.67,1.25,.1,0x6c4d38,0,.76,1.34,g);box(.10,1.35,.16,trim,-.37,.8,1.35,g);box(.10,1.35,.16,trim,.37,.8,1.35,g);box(.83,.10,.16,trim,0,1.45,1.35,g);sphere(.035,0xc9b77c,.23,.79,1.41,g,6);const glass=surf('glass',()=>surfaceTexture('glass'));
for(const px of [-.91,.91]){box(.64,.69,.09,trim,px,1.2,1.33,g);box(.51,.56,.1,glass,px,1.2,1.38,g);box(.035,.56,.11,trim,px,1.2,1.45,g);box(.55,.038,.11,trim,px,1.2,1.45,g);box(.7,.08,.16,trim,px,.88,1.4,g)}
for(const side of [-1,1]){box(.08,.66,.74,trim,side*1.39,1.2,-.48,g);box(.09,.52,.6,glass,side*1.43,1.2,-.48,g)}
box(1.1,.12,.48,0xafa18f,0,.08,1.52,g);return g}
function sign(text,x,y,z,parent=group,color='#173d57'){const cv=document.createElement('canvas');cv.width=256;cv.height=64;const ct=cv.getContext('2d');ct.fillStyle=color;ct.fillRect(0,0,256,64);ct.fillStyle='#fff';ct.font='bold 24px system-ui';ct.textAlign='center';ct.textBaseline='middle';ct.fillText(text,128,32,245);const tex=new THREE.CanvasTexture(cv);tex.minFilter=THREE.LinearFilter;const o=mesh(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}),x,y,z,parent);return o}
function mark(x,z,c=0x82f9c6,parent=group){const g=new THREE.Group();g.position.set(x,.05,z);parent.add(g);const r=mesh(new THREE.TorusGeometry(1.4,.09,8,40),new THREE.MeshBasicMaterial({color:c}),0,.05,0,g);r.rotation.x=-Math.PI/2;const p=mesh(new THREE.ConeGeometry(.32,.6,8),new THREE.MeshBasicMaterial({color:c}),0,2.6,0,g);p.rotation.z=Math.PI;return g}
function vehicle(bus=false){
 const g=new THREE.Group();group.add(g);const body=mat(bus?0x397fa1:0xd9a746),glass=surf('glass',()=>surfaceTexture('glass')),rims=[],wheels=[],steer=[];
 const len=bus?5.05:4.35,w=bus?1.9:1.75,front=-len/2,back=len/2;
 box(w*.88,.24,len*.94,0x30353a,0,.48,0,g);round(w,.99,len,.11,body,0,1.0,0,g);
 if(bus){round(w,1.05,len,.12,0xe7e8df,0,1.82,0,g);box(w*.85,.81,.045,glass,0,1.83,front-.035,g);box(.045,.84,.055,0xd0d4d1,0,1.83,front-.068,g);
 for(const side of [-1,1]){for(let i=0;i<6;i++){box(.055,.68,.65,glass,side*(w/2+.035),1.8,front+.65+i*.75,g);box(.066,.05,.68,0xc9d3d5,side*(w/2+.042),1.4,front+.65+i*.75,g)}
 box(.07,.08,len*.95,0xf6e3aa,side*w/2,1.26,0,g);box(.06,1.42,.07,0x54616b,side*w/2,1.16,front+1.15,g)}
 box(1.44,.55,.055,glass,0,1.84,back+.035,g);round(1.32,.16,1.5,.07,0xb8c0be,0,2.42,.25,g);
 for(let i=0;i<4;i++)box(.98,.025,.06,0x768891,0,2.52,-.2+i*.23,g);
 const badge=sign('NUSANTARA',0,2.28,front-.055,g,'#263a4e');badge.rotation.y=Math.PI;badge.scale.set(.42,.35,1)
 }else{
 round(w,1.0,1.5,.10,body,0,1.76,front+.78,g);box(w*.85,.67,.06,glass,0,1.91,front-.028,g);for(const side of [-1,1]){box(.05,.6,.8,glass,side*(w/2+.035),1.92,front+.72,g);box(.07,.09,.32,0x49535a,side*(w/2+.04),1.36,front+.99,g)}
 const cargo=surf('cargo',()=>tex.corrugated('#d9ddd6','#8e8f86',2,1));round(w+.03,1.65,2.65,.08,cargo,0,1.63,.82,g);box(w*.94,1.49,.09,0xc2c8c4,0,1.63,back+.03,g);box(.035,1.45,.1,0x6c7475,0,1.63,back+.09,g);
 for(const side of [-1,1]){const badge=sign('LOGISTIK NUSANTARA',side*(w/2+.06),1.85,.65,g,'#406878');badge.rotation.y=side*Math.PI/2;badge.scale.set(.65,.8,1)}
 }
 for(const side of [-1,1]){box(.31,.11,.07,0xc0c8c9,side*.65,1.03,front-.08,g);box(.31,.16,.08,0xffead0,side*.65,.86,front-.08,g);box(.21,.20,.07,0xd1392c,side*.7,.9,back+.08,g);box(.18,.07,.08,0xffc34d,side*.7,1.05,back+.08,g);box(.22,.18,.23,0x38434a,side*(w/2+.22),1.97,front+.35,g);box(.3,.05,.07,0x626d72,side*(w/2+.12),1.89,front+.35,g)}
 box(w+.03,.2,.14,0x666d70,0,.60,front-.10,g);box(w+.03,.18,.13,0x494e51,0,.61,back+.10,g);box(.8,.23,.06,0x36434a,0,.99,front-.075,g);for(let i=0;i<4;i++)box(.74,.026,.07,0xadb2b0,0,.92+i*.045,front-.115,g);
 box(.44,.16,.06,0x25343c,0,.8,back+.1,g);box(.32,.027,.07,0xe4e3dc,0,.82,back+.14,g);
 for(const side of [-1,1])for(const z of [front+.89,back-.92]){const pivot=new THREE.Group();pivot.position.set(side*.85,.42,z);g.add(pivot);const wheel=MBGFX.geo.createWheel(.42,.28,0xb7c5c8);pivot.add(wheel);wheels.push(wheel);rims.push(wheel.children[1].material);if(z<0)steer.push(pivot);box(.30,.12,.82,0x30363b,side*.88,.84,z,g)}
 g.userData.wheels=wheels;g.userData.steer=steer;MBG.Garage.apply(g,body,rims);shadow(0,0,1.4,g,len*.7,.095);return g
}
function human(x,z,col,parent=group){const g=MBGFX.geo.createHuman({shirt:col,pants:0x34404a,skin:0xd2a17d,hairColor:0x2d2824});parent.add(g);g.position.set(x,0,z);return g}

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function stats(list){$('exp-stats').innerHTML=list.map(([k,v])=>'<div class="hud-chip"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('')}
function goal(a,b=''){$('exp-goal').innerHTML=esc(a)+(b?'<small>'+esc(b)+'</small>':'')}
let statusUntil=0;function status(s){$('exp-status').textContent=s;statusUntil=elapsed+3}
function buttons(items){$('exp-actions').replaceChildren(...items.map(([label,cb,disabled])=>{const b=document.createElement('button');b.textContent=label;b.disabled=!!disabled;b.onclick=()=>{if(running&&!MBG.R4.paused){MBG.sfx.click();cb();game.ui()}};return b}))}
function score(n){MBG.submitScore(id,Math.max(0,Math.floor(n)))}
function award(type,n=1,coins=25){MBG.R4.track(type,n);MBG.addCoins(coins);MBG.sfx.coin()}
function save(v){MBG.R4.save(id,v)}
function getSave(defaults){return Object.assign({},defaults,MBG.R4.load(id)||{})}
function move(o,dt,speed,bound=25){let dx=Number(input.right)-Number(input.left),dz=Number(input.down)-Number(input.up);const len=Math.hypot(dx,dz);if(len){dx/=len;dz/=len;o.position.x=clamp(o.position.x+dx*speed*dt,-bound,bound);o.position.z=clamp(o.position.z+dz*speed*dt,-bound,bound);o.rotation.y=Math.atan2(-dx,-dz)}return len}
function cameraIso(x,z,height=20,dist=18){const aspect=camera.aspect;const f=aspect<.8?1.22:1;camera.position.set(x+dist*.68*f,height*f,z+dist*f);camera.lookAt(x,0,z)}
function cameraTop(x,z,height=23){let f=camera.aspect<.75?1.33:1;camera.position.set(x,height*f,z+height*.46*f);camera.lookAt(x,0,z)}
function driving(bus){
 sky(0x80cbe6,0xd3e7d8);ground(0x5a9f63,90);
 const roadV=surf('roadV',()=>tex.asphalt({rx:2,ry:20,base:'#555953'})),roadH=surf('roadH',()=>tex.asphalt({rx:20,ry:2,base:'#555953'})),pavement=surf('pavement',()=>tex.concrete('#c2b9a8',false,4,4));
 for(const x of [-14,0,14])box(6,.04,58,roadV,x,.02,0);for(const z of [-14,0,14])box(58,.055,6,roadH,0,.035,z);
 const centers=[-14,0,14];const clearCross=j=>centers.every(k=>Math.abs(j-k)>3.6);for(let j=-26;j<=26;j+=3.7){if(!clearCross(j))continue;for(const x of centers)box(.095,.014,1.8,0xe2d49f,x,.073,j);for(const z of centers)box(1.8,.014,.095,0xe2d49f,j,.073,z)}
 // Sidewalks and driveways as separated city blocks, never obstruct the road.
 for(const x of [-21,-7,7,21])for(const z of [-21,-7,7,21]){
   box(7.85,.14,7.85,pavement,x,.055,z);box(7.2,.06,7.2,surf('lawn',()=>tex.grass('#819b66',3,3)),x,.15,z);
   const palette=[0xe4d0b4,0xdfd9c8,0xc4d7cb,0xd5c5ac,0xc6d6d8];const h=house(x,z,palette[(Math.abs(x*3+z*7)/7)%5|0]);h.rotation.y=((Math.abs(x+z)/7)%4)*Math.PI/2;h.scale.y=.92+(Math.abs(x-z)%5)*.05;const t=tree(x+2.1,z-2.1);t.position.y=.17;if(!low){const t2=tree(x-2.2,z+2.2);t2.position.y=.17}
   box(1.2,.035,2.25,pavement,x,.19,z+2.55);for(const side of [-1,1])box(.13,.35,1.8,0xc0ae90,x+side*1.1,.35,z+2.8);
 }
 for(const x of centers)for(let k=-25;k<=25;k+=2.5)if(clearCross(k)){for(const side of [-1,1])box(.065,.012,2.45,0xc7c6be,x+side*2.74,.071,k)}for(const z of centers)for(let k=-25;k<=25;k+=2.5)if(clearCross(k)){for(const side of [-1,1])box(2.45,.012,.065,0xc7c6be,k,.071,z+side*2.74)}
 for(const x of centers)for(const z of centers){for(let i=0;i<5;i++) {box(.48,.012,1.7,0xe2e4d7,x-1.8+i*.9,.078,z+3.25);box(1.7,.012,.48,0xe2e4d7,x-3.25,.078,z-1.8+i*.9)}}
 for(const [x,z] of [[-14,-14],[14,-14],[14,14],[-14,14]]){
   if(bus){box(3.5,.13,1.45,0x999a88,x+4,.14,z+2.7);box(3.6,.16,1.7,0x507b83,x+4,2.5,z+2.7);for(const a of [-1.4,1.4])box(.10,2.2,.10,0x74868a,x+4+a,1.24,z+2.7);box(3.1,1.3,.09,surf('glass',()=>surfaceTexture('glass')),x+4,1.56,z+3.3);box(2.7,.15,.45,0x9a7955,x+4,.69,z+2.7)}
   else{box(3.1,1.85,1.8,0xb6bdb4,x+4.3,.99,z+2);box(3.3,.2,2.1,0x647f87,x+4.3,2,z+2);box(1.58,1.55,.06,surf('cargo',()=>tex.corrugated('#d9ddd6','#8e8f86',2,1)),x+4.3,.94,z+3);for(let k=0;k<2;k++)box(.52,.52,.52,0xba9a66,x+3.7+k*.65,.32,z+3.4)}
 }
 if(!low)for(const x of [-17.3,3.3,17.3])for(const z of [-20,-8,8,20]){cyl(.055,.09,3.2,0x677677,x,1.6,z,group,8);box(.63,.06,.065,0x677677,x+.3,3.16,z);box(.35,.13,.22,0xeee2be,x+.65,3.1,z)}
 // Low cost distant terrain skyline and varied roadside planting.
 for(let i=0;i<9;i++){const a=i*2*Math.PI/9;const hill=sphere(9+(i%3)*3,[0x79916e,0x809a80,0x78958b][i%3],Math.cos(a)*47,-3.2,Math.sin(a)*47,group,12);hill.scale.set(1.7,.55,1.1)}
 const stops=bus?[[-14,-14,'Terminal Utara'],[14,-14,'Pasar'],[14,14,'Stasiun'],[-14,14,'Terminal Selatan']]:[[-14,-14,'Gudang Utara'],[14,-14,'Pasar Timur'],[14,14,'Depot Selatan'],[-14,14,'Koperasi Barat']];
 const markers=stops.map(([x,z,label],i)=>{const g=mark(x,z);sign(label,x+3.4,2.7,z+2.6);g.visible=i===0;return g});
 const car=vehicle(bus);const dat=getSave({total:0,level:1,coins:0});
 let dest=0,remaining=125,runScore=0,stopping=0,speed=0,yaw=0,turn=0,view=0,arcade=false,camReady=false;const npc=[];
 if(bus)for(let i=0;i<4;i++)npc.push(human(stops[i][0]+3.9,stops[i][1]+1.65,0xac6151));
 function distance(){return Math.hypot(car.position.x-stops[dest][0],car.position.z-stops[dest][1])}
 function positionCamera(dt=1){const p=car.position;if(view===1){cameraIso(p.x,p.z,15,13);return}
  const f=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),look=p.clone().addScaledVector(f,view===2?10:2.5);look.y=1.1;let desired;
  if(view===2){desired=p.clone().addScaledVector(f,bus?2.62:2.3);desired.y=bus?2.32:2.18}else{desired=p.clone().addScaledVector(f,-(camera.aspect<.8?12.4:10.4));desired.y=camera.aspect<.8?7.2:5.8}
  if(!camReady||view===2){camera.position.copy(desired);camReady=true}else camera.position.lerp(desired,1-Math.exp(-dt*6));camera.lookAt(look)
 }
 const update=()=>{const [x,z,label]=stops[dest];const dx=x-car.position.x,dz=z-car.position.z;const dir=(Math.abs(dz)>2?(dz<0?'Utara ':'Selatan '):'')+(Math.abs(dx)>2?(dx<0?'Barat':'Timur'):'');goal(label,Math.round(Math.hypot(dx,dz))+' m '+dir.trim()+' • '+(distance()<3.3?(Math.abs(speed)>.6?'Rem kendaraan':'Siap dilayani'):'Ikuti jalan dan tanda hijau'));stats([['KM/J',Math.round(Math.abs(speed)*3.6)],['WAKTU',Math.ceil(remaining)+' s'],[bus?'HALTE':'KIRIM',dat.total],['SKOR',runScore]])};
 function reset(){car.position.set(0,0,0);speed=0;yaw=0;turn=0;car.rotation.y=0;stopping=0;remaining=125;runScore=0;markers[dest].visible=false;dest=0;markers[0].visible=true;camReady=false}
 function action(){if(!running)return;if(distance()>3.3){status('Dekati lokasi tujuan (maks 3,3 m)');return}if(Math.abs(speed)>.6||stopping<.45){status('Rem hingga berhenti di tujuan');return}runScore+=100+Math.ceil(remaining);dat.total++;dat.level=1+Math.floor(dat.total/4);award(bus?'bus':'delivery',1,50);score(dat.total*100);save(dat);remaining=Math.min(130,remaining+25);markers[dest].visible=false;dest=(dest+1)%stops.length;markers[dest].visible=true;status(bus?'Penumpang terlayani!':'Paket berhasil dikirim!');update()}
 function controls(){buttons([[bus?'Naik / turun':'Kirim paket',action],[['Kamera: Kejar','Kamera: Iso','Kamera: Depan'][view],()=>{view=(view+1)%3;camReady=false;controls()}],[arcade?'Kontrol: Arkade':'Kontrol: Sim',()=>{arcade=!arcade;speed=0;controls();status(arcade?'Arah langsung (arkade)':'Gas / rem / setir')}],['Rute baru',()=>{reset();status('Rute baru dimulai')}]]);}
 controls();$('exp-pad').hidden=false;const pad=$('exp-pad');pad.querySelector('[data-dir=up]').setAttribute('aria-label','Gas / maju');pad.querySelector('[data-dir=down]').setAttribute('aria-label','Rem / mundur');pad.querySelector('[data-dir=up]').textContent='▲';pad.querySelector('[data-dir=down]').textContent='▼';
 const collision=(x,z)=>[-21,-7,7,21].some(a=>[-21,-7,7,21].some(b=>Math.abs(x-a)<2.4&&Math.abs(z-b)<2.45));
 return {ui:update,step(dt){remaining=Math.max(0,remaining-dt);if(!remaining){reset();status('Waktu habis — rute diulang')}
   if(arcade){const prev=car.position.clone(),moved=move(car,dt,bus?7.3:8.8,25);if(collision(car.position.x,car.position.z))car.position.copy(prev);speed=moved?prev.distanceTo(car.position)/dt:0;yaw=car.rotation.y;}
   else{const roadDist=Math.min(...centers.flatMap(a=>[Math.abs(car.position.x-a),Math.abs(car.position.z-a)]));const max=roadDist>3.15?3.5:(bus?11.5:13.5);const forward=input.up?1:0,brake=input.down?1:0;
     if(forward)speed+=3.6*dt;if(brake)speed-=(speed>0?8.5:2.6)*dt;if(!forward&&!brake)speed*=Math.exp(-1.2*dt);if(Math.abs(speed)<.045)speed=0;speed=clamp(speed,-3.2,max);
     turn=lerp(turn,Number(input.left)-Number(input.right),1-Math.exp(-dt*8));yaw+=turn*Math.sign(speed)*Math.min(Math.abs(speed)*.43,1.65)*dt;
     const nx=clamp(car.position.x-Math.sin(yaw)*speed*dt,-26,26),nz=clamp(car.position.z-Math.cos(yaw)*speed*dt,-26,26);
     if(collision(nx,nz)){speed=0;status('Terhalang bangunan — mundur dan putar setir')}else{car.position.x=nx;car.position.z=nz}car.rotation.y=yaw;
   }
   stopping=Math.abs(speed)<.6?stopping+dt:0;
   for(const wheel of car.userData.wheels)wheel.rotation.x-=speed*dt/.42;for(const pivot of car.userData.steer)pivot.rotation.y=arcade?0:turn*.34;
   positionCamera(dt);markers[dest].children[1].position.y=2.6+Math.sin(elapsed*4)*.24;
 },initial(){positionCamera(1)}}
}
function farming(){
sky(0x86d7e7,0xc8e5cd);ground(0x76ab52,64);house(-8,-5,0xf4dfb5);sign('KEBUN MERDEKA',-8,3.3,-3.2);const waterM=surf('irrigation',()=>surfaceTexture('water'));box(12.7,.06,.72,waterM,0,.025,-7.1);for(const z of [-7.55,-6.65])box(13,.22,.16,0x9c9480,0,.11,z);box(2.2,.16,1.12,surf('wood-deck',()=>tex.wood('#a88b62','#725942',2,1)),0,.13,-7.1);for(let z=-11;z<12;z+=5){tree(-11,z);tree(11,z)}const pathSoil=surf('soil-path',()=>surfaceTexture('sand'));box(.75,.035,13,pathSoil,-6.5,.04,0);box(.75,.035,13,pathSoil,6.5,.04,0);box(13,.035,.7,pathSoil,0,.04,6.5);for(let j=-6;j<=6;j+=2){box(.14,.72,.14,0x94816a,-7,.36,j);box(.14,.72,.14,0x94816a,7,.36,j)}box(.07,.09,12.1,0x9c8564,-7,.48,0);box(.07,.09,12.1,0x9c8564,7,.48,0)
const def={cash:160,seeds:12,produce:0,harvest:0,level:1,plots:Array.from({length:16},(_,i)=>({stage:i===5?4:i===6?2:i===9?1:0,water:i===6?8:0,crop:i===9?'jagung':'padi'}))};
const dat=getSave(def);if(!Array.isArray(dat.plots)||dat.plots.length!==16)dat.plots=def.plots;
let selected=0,crop='padi',tick=0;const tiles=[],plants=[];
// Each crop clump uses a single lightweight leaf geometry (not hundreds of draw calls).
function leaves(corn){const vertices=[],colors=[];const n=corn?7:11;
 for(let i=0;i<n;i++){const angle=i*Math.PI*2/n,dx=Math.cos(angle),dz=Math.sin(angle),h=corn?.95:.59,r=corn?.49:.28,w=corn?.072:.025;
 const points=[[0,.04,0],[dx*r*.45-dz*w,h*.63,dz*r*.45+dx*w],[dx*r,h,dz*r],[dx*r*.45+dz*w,h*.63,dz*r*.45-dx*w]];
 for(const j of [0,1,2,0,2,3])vertices.push(...points[j]);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();return geo
}
const cornLeaf=leaves(true),riceLeaf=leaves(false),riceMat=mat(0x739c44,{side:THREE.DoubleSide}),cornMat=mat(0x688d37,{side:THREE.DoubleSide}),soilTex=surfaceTexture('soil');
const plantVisuals=[];
for(let i=0;i<16;i++){
 const x=(i%4-1.5)*3,z=(Math.floor(i/4)-1.5)*3;const tile=box(2.7,.2,2.7,mat(0xffffff,{map:soilTex}),x,.1,z);tile.userData.index=i;tiles.push(tile);
 for(const side of [-1,1])box(2.74,.12,.13,0x846a45,x,.21,z+side*1.29);
 const p=new THREE.Group();p.position.set(x,.23,z);group.add(p);const rice=new THREE.Group(),corn=new THREE.Group();p.add(rice,corn);
 for(const dx of [-.86,0,.86])for(const dz of [-.75,0,.75]){
  mesh(riceLeaf,riceMat,dx,0,dz,rice);const grain=cyl(.028,.066,.18,0xd3bc62,dx,.56,dz,rice,5);grain.rotation.z=.21;
  cyl(.022,.05,.83,0x587b36,dx,.43,dz,corn,6);mesh(cornLeaf,cornMat,dx,.1,dz,corn);const ear=cyl(.065,.085,.23,0xd3b34d,dx+.065,.68,dz,corn,7);ear.rotation.z=-.24;
 }
 plantVisuals.push({rice,corn});plants.push(p)
}
box(3.5,.55,3,0x9d6940,7.5,.28,-7);sign('PASAR',7.5,2,-5.4);const selector=mark(tiles[0].position.x,tiles[0].position.z,0xffdf6f);selector.children[1].visible=false;
function refresh(){tiles.forEach((t,i)=>{const p=dat.plots[i];plants[i].visible=p.stage>0;plants[i].scale.setScalar(.25+Math.min(1,p.stage/4)*.75);paint(t.material,p.water>0?0xafbbc3:0xffffff);plantVisuals[i].rice.visible=p.crop!=='jagung';plantVisuals[i].corn.visible=p.crop==='jagung'});const t=tiles[selected];selector.position.set(t.position.x,.22,t.position.z);const p=dat.plots[selected];goal('Petak '+(selected+1)+' • '+(p.stage===0?'Kosong':p.stage>=4?'Siap panen':(p.water>0?'Tumbuh':'Butuh air')),p.stage>0?p.crop+' • '+Math.min(100,Math.floor(p.stage*25))+'%':'Benih: '+crop);stats([['KAS',dat.cash],['BENIH',dat.seeds],['PANEN',dat.produce],['LV',dat.level]])}
function choose(i){selected=i;refresh()}
const raycaster=new THREE.Raycaster();renderer.domElement.addEventListener('pointerdown',e=>{if(!running||MBG.R4.paused)return;raycaster.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);const hit=raycaster.intersectObjects(tiles)[0];if(hit)choose(hit.object.userData.index)});
function plant(){const p=dat.plots[selected];if(p.stage>0||dat.seeds<1){status('Petak harus kosong dan punya benih');return}dat.seeds--;p.stage=.1;p.crop=crop;p.water=0;save(dat)}
function water(){const p=dat.plots[selected];if(p.stage>0&&p.stage<4){p.water=12;status('Tanaman disiram');save(dat)}}
function harvest(){const p=dat.plots[selected];if(p.stage<4){status('Belum matang');return}dat.produce+=p.crop==='jagung'?3:2;dat.harvest++;dat.level=1+Math.floor(dat.harvest/8);p.stage=0;p.water=0;award('harvest');score(dat.harvest*10);save(dat)}
buttons([['Tanam',plant],['Siram',water],['Panen',harvest],['Benih padi/jagung',()=>{crop=crop==='padi'?'jagung':'padi';status('Dipilih '+crop)}],['Beli 5 benih (20)',()=>{if(dat.cash>=20){dat.cash-=20;dat.seeds+=5;save(dat)}else status('Kas kurang')}],['Jual panen',()=>{dat.cash+=dat.produce*12;dat.produce=0;save(dat)}],['Petak berikutnya',()=>choose((selected+1)%16)]]);
return {ui:refresh,step(dt){tick+=dt;if(tick>=1){const t=tick;tick=0;dat.plots.forEach(p=>{if(p.stage>0&&p.stage<4&&p.water>0){p.stage=Math.min(4,p.stage+t*.44);p.water=Math.max(0,p.water-t)}});save(dat);refresh()}for(let i=0;i<plants.length;i++)if(plants[i].visible){plants[i].rotation.z=Math.sin(elapsed*1.9+i*.51)*.035}cameraTop(0,0,camera.aspect<.75?23:17.2)},initial(){cameraTop(0,0,camera.aspect<.75?23:17.2)}}
}
function warung(){
sky(0x86c6e4,0xdbe9cb);ground(0x87ab65,60);box(12,.2,10,surf('ceramic',()=>tex.tiles('#d4c9ad','#e5dcc7','#a89b88',5,5,3,3)),0,.1,0);box(12,3,.25,0xf1b968,0,1.6,-4.7);box(.25,3,9,0xf1b968,-6,1.6,-.2);for(const x of [-5.5,5.5])box(.22,3,.22,0x874e37,x,1.5,4.4);
box(12,.25,1.8,0xb64538,0,3,3.8);for(let x=-5.5;x<6;x+=2)box(.9,.28,1.86,0xffebd1,x,3.16,3.8);sign('WARUNG NUSANTARA',0,3.6,4.72);
box(7,1.15,1.5,surf('counterwood',()=>tex.wood('#a07952','#684c36',2,1)),0,.7,-.2);box(7.25,.14,1.65,0xe0d8c2,0,1.33,-.2);for(let i=0;i<3;i++){const x=-2.1+i*2.1;box(1.7,.15,1,0xf5ecd9,x,1.33,-.2);cyl(.35,.28,.12,0xbec9c8,x,1.48,-.2,group,18);if(i===2){cyl(.14,.11,.32,0xc1833d,x,1.72,-.2,group,12);cyl(.145,.145,.025,0x75432e,x,1.89,-.2,group,12)}else{const meal=sphere(.29,[0xe5d5a0,0xdcb653][i],x,1.59,-.2,group,10);meal.scale.y=.47;for(let j=0;j<5;j++){sphere(.075,0x718a45,x+Math.cos(j*1.25)*.17,1.64,-.2+Math.sin(j*1.25)*.17,group,6)}}sign(['Nasi','Mie','Teh'][i],x,2.2,-.5,group,'#704d30')};const cook=human(0,-2,0xae5145);cook.rotation.y=0;for(let i=0;i<4;i++)tree(-9+i*6,-7);const steel=surf('steel',()=>tex.brushedMetal('#b2b9b8',2,2));box(4,.86,1.05,steel,2.8,.63,-3.85);box(4.1,.13,1.16,0xc6cbca,2.8,1.11,-3.85);for(const x of [1.7,3.5]){cyl(.32,.32,.06,0x343d3d,x,1.21,-3.85,group,16);cyl(.26,.21,.29,steel,x,1.37,-3.85,group,16);cyl(.28,.28,.04,0x727c7c,x,1.56,-3.85,group,16)}box(1.6,1.65,.7,0x8eaaa7,-3.9,1.02,-3.98);box(1.46,.96,.06,surf('glass',()=>surfaceTexture('glass')),-3.9,1.3,-3.59);box(.1,.5,.07,0x647577,-3.34,1.2,-3.54);
const dat=getSave({cash:130,stock:[7,7,7],served:0,level:1,rep:5});let orders=[],timer=0;const customers=[],tables=[];for(let i=0;i<5;i++){customers.push(human(-4+i*2,2.55, [0x35a9c7,0x5caf79,0xf4af45,0xa98bdf,0xde6970][i]));const tx=-4+i*2;const t=box(1.3,.12,1.2,surf('wood-deck',()=>tex.wood('#a88b62','#725942',2,1)),tx,.83,6);for(const dx of [-.49,.49])for(const dz of [-.44,.44])box(.08,.77,.08,0x6d6251,tx+dx,.39,6+dz);for(const side of [-1,1]){box(.6,.10,.6,0xa69c86,tx,.45,6+side*1.1);for(const dx of [-.22,.22])box(.07,.4,.07,0x716453,tx+dx,.21,6+side*1.1);box(.58,.45,.08,0x9b8c73,tx,.69,6+side*1.34)}tables.push(t)}function addOrder(){if(orders.length<5)orders.push({kind:Math.floor(Math.random()*3),patience:35+dat.level*3})}addOrder();addOrder();addOrder();
const names=['Nasi','Mie','Teh'],prices=[18,15,8];function refresh(){customers.forEach((n,i)=>{n.visible=i<orders.length;n.position.x=-4+i*2;n.rotation.y=Math.PI});const o=orders[0];goal(o?('Pesanan: '+names[o.kind]):'Menunggu pembeli',o?'Antrean '+orders.length+' • Sabar '+Math.ceil(o.patience)+' s':'Restock atau upgrade');stats([['KAS',dat.cash],['LAYAN',dat.served],['REP',dat.rep.toFixed(1)],['LV',dat.level]])}
function serve(k){if(!orders.length||orders[0].kind!==k){status('Pilih menu sesuai pesanan depan');return}if(dat.stock[k]<1){status('Stok habis — restock');return}dat.stock[k]--;dat.cash+=prices[k]+dat.level;dat.served++;dat.rep=Math.min(5,dat.rep+.15);orders.shift();award('food',1,25);score(dat.served);save(dat)}
function controls(){buttons(names.map((n,k)=>[n+' ('+dat.stock[k]+')',()=>{serve(k);controls()}]).concat([['Restock (30)',()=>{if(dat.cash<30){status('Kas kurang');return}dat.cash-=30;dat.stock=dat.stock.map(v=>v+5);save(dat);controls()}],['Upgrade ('+dat.level*80+')',()=>{if(dat.cash<dat.level*80){status('Kas kurang');return}dat.cash-=dat.level*80;dat.level++;tables.forEach((t,i)=>t.scale.x=1+Math.min(dat.level,5)*.08);save(dat);controls()}]]))}
controls();return {ui:refresh,step(dt){timer+=dt;if(timer>=4){timer=0;addOrder()}orders.forEach(o=>o.patience-=dt);if(orders[0]&&orders[0].patience<=0){orders.shift();dat.rep=Math.max(1,dat.rep-.4);save(dat);status('Pembeli pergi; reputasi turun')}cook.userData.walk(elapsed*1.1,.08);for(let i=0;i<customers.length;i++)if(customers[i].visible)customers[i].userData.walk(elapsed*.9+i,.045);cameraIso(0,0,camera.aspect<.75?15:10.4,camera.aspect<.75?13:9.2)},initial(){cameraIso(0,0,camera.aspect<.75?15:10.4,camera.aspect<.75?13:9.2)}}
}
function island(){
sky(0x89d6ec,0xaddbe6);const sea=ground(0x3299bd,95,'water');const sand=cyl(12.5,13.6,.8,surf('sand',()=>surfaceTexture('sand')),0,.15,0,group,48);cyl(10.6,11.7,.2,surf('island-grass',()=>tex.grass('#799d56',8,8)),0,.65,0,group,48);for(let i=0;i<14;i++){const a=i*Math.PI*2/14;const palm=MBGFX.geo.createPalmTree(2.6+(i%4)*.31);palm.position.set(Math.cos(a)*10, .76,Math.sin(a)*10);group.add(palm);shadow(palm.position.x,palm.position.z,.75,group,.9,.77)}const foamMat=new THREE.MeshBasicMaterial({color:0xc5e8da,transparent:true,opacity:.63,depthWrite:false});const foam=mesh(new THREE.RingGeometry(13.03,13.2,64),foamMat,0,.012,0);foam.rotation.x=-Math.PI/2;const tiles=[],buildings=[];
const def={cash:240,food:20,power:15,pop:4,builds:0,grid:Array.from({length:25},(_,i)=>({6:'house',8:'farm',18:'solar'}[i]||''))};const d=getSave(def);if(!Array.isArray(d.grid)||d.grid.length!==25)d.grid=def.grid;let sel=12,t=0;
function make(i,type){let g=new THREE.Group();g.position.copy(tiles[i].position);g.position.y=.94;group.add(g);if(type==='house'){house(0,0,0xfad9ae,g)}else if(type==='farm'){box(2.25,.19,2.25,surf('soil',()=>surfaceTexture('soil')),0,.1,0,g);for(let x=-.7;x<=.7;x+=.7)for(let z=-.7;z<=.7;z+=.7){cyl(.08,.1,.55,0x3b9351,x,.4,z,g,6);sphere(.15,0xe5cb5c,x,.72,z,g,8)}}else if(type==='leaf'){for(let i=0;i<3000;i++){ctx.fillStyle=['#496a343c','#e2e7a866','#76924755','#2c523044'][Math.floor(rand()*4)];ctx.beginPath();ctx.ellipse(rand()*256,rand()*256,1+rand()*4,1+rand()*2,rand()*6.28,0,6.28);ctx.fill()}}else if(type==='solar'){const panel=box(2.0,.12,1.9,surf('solar',()=>surfaceTexture('solar')),0,1,0,g);panel.rotation.x=-.3;for(const x of [-.7,.7]){box(.11,.86,.12,0x939ca3,x,.43,0,g);box(.1,.07,1.9,0xb9c1c4,x,1.04,0,g).rotation.x=-.3}box(.28,.4,.48,0x9da8ab,.9,.24,.62,g)}else if(type==='dock'){box(2.45,.28,1.9,surf('wood-deck',()=>tex.wood('#a88b62','#725942',2,1)),0,.15,0,g);box(1.65,.9,1.4,0xd7d5c7,0,.65,0,g);box(1.86,.13,1.62,0x5e7a83,0,1.14,0,g);box(.55,.75,.08,0x7e8f90,0,.62,.73,g);for(const dx of [-.9,.9])for(const dz of [-.7,.7])cyl(.07,.09,.47,0x8e7958,dx,.22,dz,g,8);sign('LOGISTIK',0,1.65,.75,g)}buildings[i]=g}
for(let i=0;i<25;i++){const x=(i%5-2)*3,z=(Math.floor(i/5)-2)*3;const o=box(2.7,.12,2.7,surf('plot-grass',()=>tex.grass('#9bb875',2,2)),x,.83,z);o.userData.index=i;tiles.push(o);if(d.grid[i])make(i,d.grid[i])}
const cursor=mark(0,0,0xfdeb7e);cursor.children[1].visible=false;const ray=new THREE.Raycaster();renderer.domElement.addEventListener('pointerdown',e=>{if(!running||MBG.R4.paused)return;ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);const hit=ray.intersectObjects(tiles)[0];if(hit){sel=hit.object.userData.index;refresh()}});
const types=[['house','Rumah',50],['farm','Kebun',40],['solar','Surya',45],['dock','Pelabuhan',80]];function refresh(){const tile=tiles[sel];cursor.position.set(tile.position.x,.96,tile.position.z);goal('Petak '+(sel+1)+' • '+(types.find(x=>x[0]===d.grid[sel])?.[1]||'Kosong'),'Bangun rumah, kebun, surya dan pelabuhan agar pulau berkembang');stats([['KAS',d.cash],['PANGAN',d.food],['ENERGI',d.power],['WARGA',d.pop]])}
function build(k,price){if(d.grid[sel]||d.cash<price){status('Petak telah terisi atau kas kurang');return}d.cash-=price;d.grid[sel]=k;d.builds++;if(k==='house')d.pop+=4;make(sel,k);award('build',1,40);score(d.builds*100);save(d)}
function produce(){const n=k=>d.grid.filter(x=>x===k).length;d.food=clamp(d.food+n('farm')*5-Math.ceil(d.pop/4),0,999);d.power=clamp(d.power+n('solar')*5-Math.ceil(d.pop/4),0,999);if(d.food>0&&d.power>0)d.cash+=8+n('dock')*15+n('house')*5;else status('Kekurangan pangan atau daya');save(d)}
buttons(types.map(([k,l,p])=>[l+' '+p,()=>build(k,p)]).concat([['Petak berikutnya',()=>{sel=(sel+1)%25}],['Jual 5 pangan',()=>{if(d.food>=5){d.food-=5;d.cash+=15;save(d)}else status('Pangan kurang')}]]));return {ui:refresh,step(dt){t+=dt;if(t>=8){t=0;produce();refresh()}sea.material.map.offset.set(elapsed*.005,elapsed*.002);foam.material.opacity=.48+Math.sin(elapsed*1.2)*.15;foam.scale.setScalar(1+Math.sin(elapsed*1.2)*.006);cameraTop(0,0,camera.aspect<.75?32:26.8)},initial(){cameraTop(0,0,31)}}
}
function robot(c){const g=new THREE.Group();group.add(g);const m=mat(c),steel=surf('steel',()=>tex.brushedMetal('#b2b9b8',2,2)),joint=0x343e48,legs=[],arms=[];
 shadow(0,0,.85,g,1.03,.05);round(.94,.82,.66,.12,m,0,1.45,0,g);round(.60,.3,.53,.075,0x394852,0,.93,0,g);round(.62,.48,.59,.08,steel,0,2.03,0,g);box(.48,.14,.08,0x213f51,0,2.06,-.33,g);box(.39,.045,.10,0x89e2ed,0,2.08,-.38,g);round(.52,.38,.1,.035,0x526575,0,1.49,-.36,g);box(.28,.08,.12,0xb2e2e8,0,1.62,-.43,g);
 for(const side of [-1,1]){
 const l=new THREE.Group();l.position.set(side*.31,.97,0);g.add(l);legs.push(l);sphere(.18,joint,0,-.09,0,l,8);round(.31,.43,.35,.07,m,0,-.32,0,l);sphere(.14,steel,0,-.54,0,l,8);round(.35,.31,.40,.06,0x435463,0,-.68,0,l);round(.45,.16,.67,.05,0x3b464e,0,-.86,-.12,l);
 const arm=new THREE.Group();arm.position.set(side*.61,1.69,0);g.add(arm);arms.push(arm);sphere(.20,joint,0,0,0,arm,10);round(.42,.28,.52,.075,m,0,.03,0,arm);round(.26,.34,.31,.06,steel,0,-.27,0,arm);sphere(.13,joint,0,-.46,0,arm,8);round(.3,.32,.38,.055,m,0,-.61,0,arm);
 }
 round(.33,.26,.8,.06,0x52646d,.63,1.33,-.38,g);cyl(.08,.1,.25,0x2d3e48,.63,1.34,-.86,g,10).rotation.x=Math.PI/2;
 g.userData.animate=(phase,amp)=>{const f=Math.sin(phase)*amp;legs[0].rotation.x=f;legs[1].rotation.x=-f;arms[0].rotation.x=-f*.45;arms[1].rotation.x=f*.45};return {g,m}}
function mecha(){
sky(0x1c344a,0x3f6879);ground(0x213d50,65,'concrete');for(let x=-15;x<=15;x+=3)for(let z=-15;z<=15;z+=3){if((x+z)%6===0)box(2.95,.025,2.95,surf('arena-floor',()=>tex.concrete('#485660',false,1,1)),x,.03,z)}for(const x of [-16,16]){box(.45,1,33,0x677c83,x,.5,0);box(33,1,.45,0x677c83,0,.5,x);box(.12,.055,33,0x9cc3cc,x,1.04,0);box(33,.055,.12,0x9cc3cc,0,1.04,x);for(let j=-15;j<=15;j+=5){box(.54,2.3,.54,0x81959c,x,1.15,j);box(.54,2.3,.54,0x81959c,j,1.15,x);box(.57,.15,.57,0xc4e2e5,x,2.36,j);box(.57,.15,.57,0xc4e2e5,j,2.36,x)}}for(const [x,z] of [[-12,-12],[12,12],[-12,12],[12,-12]]){shadow(x,z,2,group,2,.06);box(2.6,1.3,2.6,surf('arena-wall',()=>tex.corrugated('#647581','#3c4e57',1,1)),x,.65,z);box(2.8,.12,2.8,0x778c98,x,1.35,z);for(const dx of [-1.25,1.25])box(.09,1.3,.1,0xb5c6c6,x+dx,.65,z+1.32)}
const player=robot(0x38b5c8);MBG.R4.paint(player.m);MBG.Garage.apply(player.g,player.m);let hp=100,kills=0,wave=1,cool=0,enemies=[],shots=[],online=null,remote=new Map(),connectState='';const room=new URLSearchParams(location.search).get('room');
function spawn(){for(let i=0;i<Math.min(8,2+wave);i++){const a=Math.PI*2*i/(2+wave)+Math.random()*.4;const r=robot(0xe86c53);r.g.position.set(Math.sin(a)*13,0,Math.cos(a)*13);r.hp=30+wave*6;r.attack=0;enemies.push(r)}}
function remove(o){group.remove(o);const sharedGeo=new Set(geomCache.values()),sharedMat=new Set([...materialCache.values(),...surfaceCache.values(),shadowMat]),disposed=new Set();o.traverse(x=>{for(const r of [x.geometry,...(Array.isArray(x.material)?x.material:[x.material])])if(r&&!sharedGeo.has(r)&&!sharedMat.has(r)&&!disposed.has(r)){disposed.add(r);r.dispose()}})}
function beam(a,b){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a.x,1.6,a.z),new THREE.Vector3(b.x,1.3,b.z)]),l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x9aeafa}));group.add(l);shots.push({l,life:.13})}
function shoot(){if(cool>0)return;cool=.3;const choices=enemies.filter(e=>e.hp>0).sort((a,b)=>a.g.position.distanceTo(player.g.position)-b.g.position.distanceTo(player.g.position));const e=choices[0];if(e&&e.g.position.distanceTo(player.g.position)<14){beam(player.g.position,e.g.position);e.hp-=18;MBG.sfx.pop();if(e.hp<=0){remove(e.g);enemies=enemies.filter(a=>a!==e);kills++;award('robot',1,35);score(kills*100);if(!enemies.length){wave++;hp=Math.min(100,hp+24);spawn();status('Gelombang '+wave)}}}}
function refresh(){goal(room?'Arena online • '+room:'Gelombang '+wave,room?connectState:'Tahan tembak, bergerak untuk menghindari robot');stats([['HP',Math.max(0,Math.floor(hp))],['KALAHKAN',kills],['WAVE',wave]])}
$('exp-pad').hidden=false;$('exp-fire').hidden=false;buttons([['Mulai ulang',()=>{if(room){status('Keluar ke portal untuk ganti ruang');return}enemies.forEach(e=>remove(e.g));enemies=[];hp=100;kills=0;wave=1;player.g.position.set(0,0,0);spawn()}]]);
async function beginOnline(){if(!room){spawn();return}if(!MBG.Online||!MBG.Online.token()){connectState='Login diperlukan; kembali ke portal';return}try{
online=await MBG.Online.joinRoom(room);connectState='Terhubung • arena 2–8 pemain';let busy=false;setInterval(async()=>{if(busy||!running)return;busy=true;try{const dx=MBG.R4.paused?0:Number(input.right)-Number(input.left),dz=MBG.R4.paused?0:Number(input.down)-Number(input.up);const data=await MBG.Online.api('rooms/'+encodeURIComponent(room)+'/input','POST',{dx,dz,fire:!!input.fire&&!MBG.R4.paused});connectState=data.players.length+' pemain • '+data.seconds+' s';for(const p of data.players){if(p.id===online.me){player.g.position.set(p.x,0,p.z);player.g.rotation.y=p.angle;hp=p.hp;kills=p.score}else{let o=remote.get(p.id);if(!o){o=robot(0xe9ad58);remote.set(p.id,o)}o.g.position.set(p.x,0,p.z);o.g.rotation.y=p.angle;o.g.visible=p.hp>0}}for(const [key,o] of remote)if(!data.players.some(p=>p.id===key)){remove(o.g);remote.delete(key)}for(const hit of data.beams||[])beam(new THREE.Vector3(hit.x,0,hit.z),new THREE.Vector3(hit.tx,0,hit.tz));if(data.ended){connectState='Ronde selesai • skor '+kills;clear()}}catch(e){connectState='Koneksi terputus — '+e.message}finally{busy=false}},150);
}catch(e){connectState=e.message;status('Gagal masuk ruang')}}
return {ui:refresh,start:beginOnline,step(dt){cool-=dt;if(!room){if(hp>0){const moved=move(player.g,dt,6.4,15);player.g.userData.animate(elapsed*9,moved?.53:.04);if(input.fire)shoot();for(const e of enemies){const dx=player.g.position.x-e.g.position.x,dz=player.g.position.z-e.g.position.z,dist=Math.hypot(dx,dz);if(dist>1.45){e.g.position.x+=dx/dist*(1.6+wave*.12)*dt;e.g.position.z+=dz/dist*(1.6+wave*.12)*dt;e.g.rotation.y=Math.atan2(-dx,-dz);e.g.userData.animate(elapsed*6,.37)}else{e.attack-=dt;if(e.attack<=0){hp-=7;e.attack=1;status('HP berkurang!')}}}if(hp<=0)status('Robot tumbang — tekan Mulai ulang')}}for(const s of shots)s.life-=dt;shots=shots.filter(s=>{if(s.life<=0){remove(s.l);return false}return true});cameraIso(player.g.position.x*.76,player.g.position.z*.76,camera.aspect<.75?14:10.5,camera.aspect<.75?12:9.5)},initial(){cameraIso(0,0,camera.aspect<.75?14:10.5,camera.aspect<.75?12:9.5)}}
}
const modes={'logistik-nusantara':()=>driving(false),'bus-antarprovinsi':()=>driving(true),'petani-merdeka':farming,'warung-nusantara':warung,'pulau-mandiri':island,'mecha-arena':mecha};
if(!modes[id])return;game=modes[id]();game.initial();game.ui();$('exp-instruction').textContent=['logistik-nusantara','bus-antarprovinsi'].includes(id)?'Gas: W / ▲ • Rem & mundur: S / ▼ • Setir: A/D / ◀▶. Ikuti penunjuk tujuan, berhenti, lalu layani. Ganti kamera atau gunakan kontrol arkade jika diinginkan.':MBG.R4.games[id][1];$('btn-start').onclick=()=>{MBG.sfx.unlock();MBG.recordPlay(id);running=true;$('exp-intro').hidden=true;game.start?.();game.ui()};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);game.initial()});
camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();game.initial();const clock=new THREE.Clock();
function frame(){requestAnimationFrame(frame);const dt=Math.min(.12,clock.getDelta());if(document.hidden||MBG.R4.paused){clear();return}if(running){elapsed+=dt;const steps=Math.max(1,Math.ceil(dt/.04));for(let i=0;i<steps;i++)game.step(dt/steps);uiTimer+=dt;if(uiTimer>.22){uiTimer=0;game.ui();if(elapsed>statusUntil)$('exp-status').textContent=''}}if(dome)dome.update(elapsed);MBGFX.render(renderer,scene,camera)}frame();
})();
