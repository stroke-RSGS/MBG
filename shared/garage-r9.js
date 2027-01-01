/* Original vehicle paint, trim, underglow, and simulator decoration options. */
(function(){
const $=id=>document.getElementById(id),colors={stock:null,teal:0x24c5a5,sun:0xf3ba46,berry:0xcc4f88,ice:0x83caff,graphite:0x38495e},rims={silver:0xc5d4da,gold:0xf2b84a,carbon:0x414c5c},effects={none:null,cyan:0x38d9ff,green:0x64ffaf,pink:0xff72c6};
function state(){const s=MBG.getState(),g=s.garage||{};return {body:Object.hasOwn(colors,g.body)?g.body:'stock',rim:Object.hasOwn(rims,g.rim)?g.rim:'silver',effect:Object.hasOwn(effects,g.effect)?g.effect:'none',decor:['asli','tropis','modern'].includes(g.decor)?g.decor:'asli'}}
function save(g){const s=MBG.getState();s.garage=g;MBG.saveState(s)}
function paint(m,c){if(c===null||!m)return;if(m.baseColor){m.baseColor.setHex(c).convertSRGBToLinear();m._lastLevel=-1}else m.color?.setHex(c)}
function apply(group,body,rimMaterials=[]){const g=state();paint(body,colors[g.body]);rimMaterials.forEach(m=>paint(m,rims[g.rim]));if(effects[g.effect]!==null){const m=new THREE.MeshBasicMaterial({color:effects[g.effect],transparent:true,opacity:.66,depthWrite:false});const o=new THREE.Mesh(new THREE.TorusGeometry(.85,.055,6,32),m);o.rotation.x=Math.PI/2;o.position.y=.07;group.add(o);return o}}
function decorate(scene,kind){const g=state();if(g.decor==='asli')return;const add=(geo,color,x,y,z)=>{const m=new THREE.Mesh(geo,new MBGFX.CompatMaterial({color}));m.position.set(x,y,z);scene.add(m);return m};
for(const x of [-5.6,5.6]){const z=kind==='mbg'?1.8:2.8;if(g.decor==='tropis'){add(new THREE.CylinderGeometry(.30,.24,.5,10),0xc67945,x,.3,z);for(let a=0;a<5;a++){const l=add(new THREE.SphereGeometry(.27,8,6),0x31976b,x+Math.cos(a*1.3)*.18,.8+Math.sin(a)*.14,z+Math.sin(a*1.3)*.18);l.scale.set(.9,1.8,.7)}}else{add(new THREE.BoxGeometry(.58,.65,.58),0xc7dce4,x,.38,z);add(new THREE.BoxGeometry(.65,.1,.65),0x4ade80,x,.78,z);add(new THREE.BoxGeometry(.12,.85,.12),0xb4c5da,x,1.2,z);add(new THREE.SphereGeometry(.19,10,8),0xe8fbff,x,1.65,z)}}}
MBG.Garage={state,save,apply,decorate,colors,rims,effects};
if(!$('garage-preview'))return;
const renderer=MBGFX.createRenderer();if(!renderer)return;renderer.domElement.id='garage-canvas';renderer.userData=null;renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x162e43);const camera=new THREE.PerspectiveCamera(42,1,.1,70),g=new THREE.Group();scene.add(g);
const base=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.8,.28,40),new MBGFX.CompatMaterial({color:0x37546e}));base.position.y=-.17;scene.add(base);
const body=new MBGFX.CompatMaterial({color:0x2ab89b}),rmat=new MBGFX.CompatMaterial({color:0xc5d4da});
function part(geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}const dark=new MBGFX.CompatMaterial({color:0x183548});
part(new THREE.BoxGeometry(1.8,.7,3.4),body,0,.8,0);part(new THREE.BoxGeometry(1.5,.8,1.65),dark,0,1.4,.1);part(new THREE.BoxGeometry(1.7,.17,1.9),body,0,1.9,.1);
for(const x of [-.95,.95])for(const z of [-1.12,1.12]){const o=part(new THREE.CylinderGeometry(.48,.48,.27,16),dark,x,.48,z);o.rotation.z=Math.PI/2;const rim=part(new THREE.CylinderGeometry(.27,.27,.29,12),rmat,x,.48,z);rim.rotation.z=Math.PI/2}
const glow=part(new THREE.TorusGeometry(1.5,.075,8,48),new THREE.MeshBasicMaterial({color:0x38d9ff}),0,.06,0);glow.rotation.x=Math.PI/2;
let cfg=state();for(const k of ['body','rim','effect','decor']){$(k).value=cfg[k];$(k).onchange=()=>{cfg[k]=$(k).value;renderPreview()}}
function renderPreview(){paint(body,colors[cfg.body]??0x2ab89b);paint(rmat,rims[cfg.rim]);glow.visible=effects[cfg.effect]!==null;if(glow.visible)glow.material.color.setHex(effects[cfg.effect])}
$('garage-save').onclick=()=>{save(cfg);$('garage-msg').textContent='Tersimpan. Buka game untuk melihat perubahan.'};renderPreview();
function resize(){const b=$('garage-preview').getBoundingClientRect();renderer.setSize(b.width,b.height,false);camera.aspect=b.width/b.height;camera.updateProjectionMatrix()}resize();addEventListener('resize',resize);camera.position.set(5,3.7,6);camera.lookAt(0,.65,0);function animate(){requestAnimationFrame(animate);if(document.hidden)return;g.rotation.y+=.004;MBGFX.render(renderer,scene,camera)}animate();
})();
