// ═══ استودیوی مدل سه‌بعدی (ادمین) + نمایش مدل‌های سفارشی در دنیا ← 01-server-studio.py ═══
'use strict';
(()=>{
const D2R=Math.PI/180,PLACED=new THREE.Group(),CACHE=new Map();scene.add(PLACED);
let IDX={models:[],places:[]},S=null,LIB=null,placing=null,sig='';
const lib=async()=>LIB||(LIB=Object.assign({},...await Promise.all(['loaders/GLTFLoader','loaders/OBJLoader','exporters/GLTFExporter','controls/TransformControls','utils/BufferGeometryUtils'].map(n=>import('three/addons/'+n+'.js')))));
const toB64=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob([b]))});
const parse=async buf=>{const L=await lib();return new Promise((ok,no)=>new L.GLTFLoader().parse(buf,'',ok,no))};
function model(m){const k=m.id+m.rev;if(!CACHE.has(k))CACHE.set(k,fetch('/api/studio/model/'+m.id).then(r=>r.json()).then(j=>parse(Uint8Array.from(atob(j.data),c=>c.charCodeAt(0)).buffer)));return CACHE.get(k)}

// ── انیمیشن: روی userData هر قطعه ذخیره می‌شود و داخل GLB می‌ماند
function animate(root,t){const h=Number(W?.env?.hour??new Date().getHours()),night=(W?.env?.mode==='fixed'?h:new Date().getHours());
 root.traverse(o=>{const a=o.userData.anim;if(!a)return;const b=o.userData.base||(o.userData.base={p:o.position.toArray(),r:o.rotation.y,s:o.scale.toArray()});
  const dark=night<6||night>=19,on=a.when==='day'?!dark:a.when==='night'?dark:true,w=on?t*a.speed:0;
  o.position.fromArray(b.p);o.rotation.y=b.r;o.scale.fromArray(b.s);
  if(a.type==='spin')o.rotation.y+=w;if(a.type==='float')o.position.y+=Math.sin(w*2)*.3;
  if(a.type==='pulse')o.scale.multiplyScalar(1+Math.sin(w*3)*.08);if(a.type==='swing')o.rotation.y+=Math.sin(w*2)*.5})}
function rest(root){root.traverse(o=>{const b=o.userData.base;if(b){o.position.fromArray(b.p);o.rotation.y=b.r;o.scale.fromArray(b.s);delete o.userData.base}})}

// ── مدل‌ها در خود بازی: جایگزینی مدل‌های اصلی و ساختمان‌های تازه
const ORIG={},MERGE={},ACC='__citizen__';let acc=[],arev='';let gsig='';
function refresh(t){BP._tpl.clear();objs.forEach((g,id)=>{if(g.userData.b?.type!==t)return;if(CH_GC.has(id))chDemote(id);g.clear();fillB(g,g.userData.b)})}
function use(t,src){if(!(t in ORIG)){ORIG[t]=build[t];MERGE[t]=CH_MERGE[t]}delete CH_MERGE[t];build[t]=g=>g.add(src.clone(true));refresh(t)}
async function apply(){const s=JSON.stringify(IDX.models);if(s===gsig)return;
 const L=await Promise.all(IDX.models.filter(m=>m.replace||m.build).map(async m=>[m,(await model(m)).scene]));gsig=s;const mine=[],done=new Set();
 for(const[m,src]of L){const t=m.replace||'u_'+m.id;done.add(t);if(m.build){FOOT[t]=[m.w,m.d];mine.push([t,m.icon.startsWith('data:')?`<img src="${m.icon}" width="28" height="28">`:apEsc(m.icon)])}use(t,src)}
 for(const t in ORIG)if(!done.has(t)&&!t.startsWith('u_')){build[t]=ORIG[t];if(MERGE[t]!==undefined)CH_MERGE[t]=MERGE[t];delete ORIG[t];refresh(t)}
 let c=BP_CATS.find(q=>q[0]==='mine');if(!c&&mine.length)BP_CATS.push(c=['mine','مدل‌های من',[]]);if(c){c[2]=mine;BP_CAT_DOM=0;if(BP.on)bpPalette()}}

// ── شهروندان: رنگ‌ها و تناسب هر عضو (قطعه‌های Instancing)
const PALS={skin:['پوست',skin,'sk'],cloth:['لباس',cloth,'cl'],hair:['مو',hairC,'hc'],pants:['شلوار',pants,'pn'],shoes:['کفش',shoes,'sh']};
const LIMB={head:['سر',/^(hskin|hfix|hair|hat)/,.82],body:['تنه',/^body/,0],arm:['دست',/^(arm|hand)/,0],leg:['پا',/^(leg|shoe)/,0]};
const DEF=Object.fromEntries(Object.entries(PALS).map(([k,v])=>[k,[...v[1]]]));let csig='';
function citizens(){const C=IDX.citizen||{},s=JSON.stringify(C);
 if(s!==csig){csig=s;for(const[k,[,arr,key]]of Object.entries(PALS)){arr.splice(0,arr.length,...(C.colors?.[k]||DEF[k]));cits.forEach(c=>{if(c.pal)c.pal[key]=lin(rr(arr))})}}
 if(typeof INST==='undefined'||!INST)return;
 for(const[name,p]of Object.entries(INST.P)){const hit=Object.entries(LIMB).find(([,v])=>v[1].test(name));if(!hit)continue;const[x=1,y=1,z=1]=C.scale?.[hit[0]]||[],sg=[x,y,z].join(),cur=p.m.userData.sg||'1,1,1';if(sg===cur)continue;
  const o=p.orig||(p.orig=p.m.geometry.clone()),py=hit[1][2];p.m.geometry.dispose();p.m.geometry=o.clone().translate(0,-py,0).scale(x,y,z).translate(0,py,0);p.m.userData.sg=sg}}
async function saveCit(reset){const colors={},scale={};if(!reset){S.el.querySelectorAll('[data-col]').forEach(i=>(colors[i.dataset.col]||=[]).push(parseInt(i.value.slice(1),16)));
  S.el.querySelectorAll('[data-limb]').forEach(i=>(scale[i.dataset.limb]||=[])[+i.dataset.ax]=+i.value)}
 await api('/api/admin/studio/citizen','POST',{colors,scale});await sync(true);if(reset){citForm();citPreview()}toast('شهروندان به‌روز شدند')}
function citForm(){const C=IDX.citizen||{};$s('#stcit').innerHTML=Object.entries(PALS).map(([k,[n,arr]])=>`<div><i>${n}</i>${arr.map(c=>`<input type="color" data-col="${k}" value="#${c.toString(16).padStart(6,'0')}">`).join('')}</div>`).join('')
 +Object.entries(LIMB).map(([k,[n]])=>`<div><i>${n}</i>${['عرض','قد','عمق'].map((l,a)=>`<label class="r">${l}<input type="range" min=".5" max="2" step=".1" data-limb="${k}" data-ax="${a}" value="${C.scale?.[k]?.[a]||1}"></label>`).join('')}</div>`).join('')
 +'<div><button data-a="citsave">اعمال روی شهروندان</button><button data-a="citreset">حالت اصلی</button></div>'}
setInterval(citizens,2000);

async function wear(){const m=IDX.models.find(q=>q.name===ACC),k=m?m.rev:'';if(k===arev)return;const src=m?(await model(m)).scene:null;arev=k;acc.forEach(i=>{scene.remove(i);i.dispose()});acc=[];if(!src)return;src.updateMatrixWorld(true);
 meshes(src).forEach(c=>{const i=new THREE.InstancedMesh(c.geometry,c.material,700);i.userData.local=c.matrixWorld.clone();i.frustumCulled=false;i.count=0;scene.add(i);acc.push(i)})}
const _am=new THREE.Matrix4();(function dress(){requestAnimationFrame(dress);for(const i of acc){let n=0;for(const c of cits){if(!c.g||!c.g.visible||c.hid||n>=700)continue;c.g.updateMatrixWorld();i.setMatrixAt(n++,_am.multiplyMatrices(c.g.matrixWorld,i.userData.local))}i.count=n;i.instanceMatrix.needsUpdate=true}})();

// ── دنیا
async function sync(force){try{const j=await (await fetch('/api/studio')).json(),s=JSON.stringify(j);IDX=j;await apply();citizens();await wear();if(s===sig&&!force)return;sig=s;
 const items=await Promise.all(j.places.map(async p=>{const m=j.models.find(q=>q.id===p.m);if(!m)return null;const g=(await model(m)).scene.clone(true);const h=new THREE.Group();h.add(g);h.position.set(p.x,0,p.z);h.rotation.y=p.r;return h}));
 if(sig!==s)return;PLACED.clear();items.forEach(i=>i&&PLACED.add(i))}catch(e){sig='';console.warn('[studio]',e)}}
const savePlaces=async()=>{await api('/api/admin/studio/places','POST',{places:IDX.places});await sync(true)};
let down=null;
addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]},true);
addEventListener('pointerup',async e=>{if(!placing||e.target.tagName!=='CANVAS'||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>8)return;
 const p=gpt(e);if(!p)return;
 if(placing==='erase'){const i=IDX.places.findIndex(q=>Math.hypot(q.x-p[0],q.z-p[1])<3);if(i<0)return;IDX.places.splice(i,1)}else IDX.places.push({m:placing,x:p[0],z:p[1],r:0});
 try{await savePlaces();toast('ذخیره شد')}catch(_){}},true);
function place(id){close();placing=id;let b=document.getElementById('stp');if(!b){b=document.createElement('button');b.id='stp';document.body.append(b);b.onclick=()=>{placing=null;b.remove()}}
 b.textContent=(id==='erase'?'روی مدل بزن تا حذف شود':'روی زمین بزن تا قرار بگیرد')+' (پایان)'}

// ── ویرایشگر
const PRIM={box:['مکعب',()=>new THREE.BoxGeometry(1,1,1)],sphere:['کره',()=>new THREE.SphereGeometry(.6,24,16)],cyl:['استوانه',()=>new THREE.CylinderGeometry(.5,.5,1,24)],cone:['مخروط',()=>new THREE.ConeGeometry(.6,1,24)],roof:['سقف',()=>new THREE.ConeGeometry(.8,.7,4).rotateY(Math.PI/4)],torus:['حلقه',()=>new THREE.TorusGeometry(.6,.18,12,32)]};
const PRESET={wood:['چوب',0x8a5a32,.8,0],stone:['سنگ',0x9a9a94,1,0],metal:['فلز',0xc7ccd1,.3,1],gold:['طلا',0xe8b84a,.25,1],glass:['شیشه',0x9fd8ee,.05,0,.4],lamp:['نورانی',0xffd27a,.5,0,1,1]};
const opts=o=>Object.entries(o).map(([k,v])=>`<option value="${k}">${Array.isArray(v)?v[0]:v}</option>`).join('');
const $s=q=>S.el.querySelector(q);
const copy=()=>S.root.children.map(c=>c.clone(true));
function snap(){rest(S.root);S.redo=[];S.hist.push(copy());if(S.hist.length>25)S.hist.shift()}
function pick(o){if(!$s('#stmulti').checked||!o){S.multi.clear();return select(o)}S.multi.has(o)?S.multi.delete(o):S.multi.add(o);select(S.multi.has(o)?o:[...S.multi].at(-1)||null)}

function select(o){S.sel=o;S.el.classList.toggle('has',!!o);o?S.tc.attach(o):S.tc.detach();S.box.visible=!!o;o&&S.box.setFromObject(o);$s('#stn').textContent=o?(o.name||'قطعه'):'چیزی انتخاب نشده';
 const m=o&&[].concat(meshes(o)[0]?.material||[])[0],a=o?.userData.anim;if(m){$s('#stc').value='#'+m.color.getHexString();$s('#strough').value=m.roughness;$s('#stmetal').value=m.metalness}
 $s('#sta').value=a?.type||'';$s('#stw').value=a?.when||'always';$s('#stv').value=a?.speed||1;nums();if(S.tab==='h')parts()}
function split(src){const g=src.index?src.toNonIndexed():src,p=g.attributes.position,up=[],ids={},find=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a},v=[];
 for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(n=>Math.round(n*1000)).join();if(!(k in ids))up.push(ids[k]=up.length);v.push(ids[k])}
 for(let i=0;i<p.count;i+=3)for(const j of[1,2])up[find(v[i+j])]=find(v[i]);
 const set=new Map();for(let i=0;i<p.count;i+=3){const r=find(v[i]);(set.get(r)||set.set(r,[]).get(r)).push(i,i+1,i+2)}
 if(set.size>2000)return[];
 return[...set.values()].map(l=>{const n=new THREE.BufferGeometry();for(const[k,a]of Object.entries(g.attributes)){const d=new a.array.constructor(l.length*a.itemSize);l.forEach((x,i)=>d.set(a.array.subarray(x*a.itemSize,(x+1)*a.itemSize),i*a.itemSize));n.setAttribute(k,new THREE.BufferAttribute(d,a.itemSize,a.normalized))}return n})}
function cut(m){const parts=split(m.geometry);if(parts.length<2)return null;const h=new THREE.Group();h.position.copy(m.position);h.quaternion.copy(m.quaternion);h.scale.copy(m.scale);h.userData=m.userData;h.name=m.name;parts.forEach(g=>h.add(new THREE.Mesh(g,[].concat(m.material)[0].clone())));m.parent.add(h);m.removeFromParent();return h}
const explode=root=>meshes(root).forEach(m=>m.children.length||cut(m));
function gameObj(t){const o=new THREE.Group();(ORIG[t]||build[t])(o,{id:t==='tree'||t==='hq'?7:1234,type:t,x:0,z:0,rot:0},0);
 o.traverse(c=>{if(c.isMesh){c.userData={};c.material=Array.isArray(c.material)?c.material.map(std):std(c.material)}});o.userData={};return o}
async function addModel(v){let o;if(v.startsWith('m:')){const m=IDX.models.find(q=>q.id===v.slice(2));o=(await model(m)).scene.clone(true)}else o=gameObj(v);
 const a=new THREE.Box3().setFromObject(S.root),b=new THREE.Box3().setFromObject(o);if(!a.isEmpty())o.position.x+=a.max.x-b.min.x+.5;if(S.isCit){o.scale.multiplyScalar(.08);o.position.set(0,1,0)}addObj(o,v.startsWith('m:')?IDX.models.find(q=>q.id===v.slice(2)).name:W.catalog[v]);tab(null);frame(S.isCit?S.cit:S.root)}
// قطعه‌های بی‌حرکتِ هم‌متریال یکی می‌شوند تا مدل در بازی سبک بماند
async function bake(){const L=await lib(),src=S.root.clone(true),out=new THREE.Group(),by=new Map(),moving=[];src.updateMatrixWorld(true);
 (function walk(o){if(o.userData.anim)return moving.push(o);if(o.isMesh){const m=[].concat(o.material)[0],k=[m.color.getHex(),m.roughness,m.metalness,m.opacity,m.emissive?.getHex(),m.map?.uuid,m.vertexColors].join();
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(!g.attributes.normal)g.computeVertexNormals();const n=g.attributes.position.count,c=new THREE.BufferGeometry();
   for(const[name,size]of[['position',3],['normal',3],['uv',2],['color',3]]){if(name==='color'&&!m.vertexColors)continue;const a=g.attributes[name],d=new Float32Array(n*size);if(a)for(let i=0;i<n;i++){d[i*size]=a.getX(i);d[i*size+1]=a.getY(i);if(size>2)d[i*size+2]=a.getZ(i)}c.setAttribute(name,new THREE.BufferAttribute(d,size))}
   c.applyMatrix4(o.matrixWorld);if(o.matrixWorld.determinant()<0)for(const a of Object.values(c.attributes))for(let i=0;i<a.count;i+=3)for(let j=0;j<a.itemSize;j++){const x=a.array[(i+1)*a.itemSize+j];a.array[(i+1)*a.itemSize+j]=a.array[(i+2)*a.itemSize+j];a.array[(i+2)*a.itemSize+j]=x}(by.get(k)||by.set(k,[m,[]]).get(k))[1].push(c)}o.children.forEach(walk)})(src);
 moving.forEach(o=>out.attach(o));for(const[m,l]of by.values())out.add(new THREE.Mesh(L.mergeGeometries(l,false),m));return out}
const glb=async()=>{const L=await lib();return new L.GLTFExporter().parseAsync(await bake(),{binary:true,animations:S.clips})};
async function download(){if(!S.root.children.length)return toast('مدل خالی است');select(null);rest(S.root);const f=new File([await glb()],($s('#stname').value||'model')+'.glb',{type:'model/gltf-binary'});
 const url=URL.createObjectURL(f),box=$s('#stout');box.innerHTML=`<a href="${url}" download="${apEsc(f.name)}">ذخیره‌ی فایل ${apEsc(f.name)}</a>`;
 if(navigator.canShare?.({files:[f]})){const q=document.createElement('button');q.textContent='ارسال / اشتراک';q.onclick=()=>navigator.share({files:[f]}).catch(()=>0);box.append(q)}}
function parts(){const rows=[];S.list=[];(function walk(o,d){o.children.forEach((c,n)=>{if(S.list.length>=400)return;const m=c.isMesh&&[].concat(c.material)[0];
  rows.push(`<button data-a="sel" data-i="${S.list.push(c)-1}" class="${c===S.sel||S.multi.has(c)?'on':''}" style="margin-inline-start:${d*12}px">${m?`<u style="background:#${m.color.getHexString()}"></u>`:'📦 '}${apEsc(c.name||(m?'قطعه ':'گروه ')+(n+1))}</button>`);walk(c,d+1)})})(S.root,0);
 $s('#stparts').innerHTML=rows.join('')||'هنوز قطعه‌ای نیست'}
function nums(){const o=S.sel;S.el.querySelectorAll('[data-n]').forEach(i=>{const[k,a]=i.dataset.n.split('.');i.disabled=!o;i.value=o?+(k==='rotation'?o[k][a]/D2R:o[k][a]).toFixed(2):''})}
function load(t){const m=IDX.models.find(q=>q.replace===t);$s('#strep').value=t;$s('#stname').value=W.catalog[t];if(m)return act('edit',m.id);
 const o=gameObj(t);
 snap();select(null);S.root.clear();S.root.add(...o.children);S.id=null;S.clips=[]}
const meshes=o=>{const a=[];o.traverse(c=>c.isMesh&&a.push(c));return a};
function paint(fn){if(!S.sel)return toast('اول یک قطعه انتخاب کن');snap();meshes(S.sel).forEach(c=>{const m=[].concat(c.material)[0].clone();fn(m);m.needsUpdate=true;c.material=m})}
const std=m=>m.isMeshStandardMaterial?m.clone():new THREE.MeshStandardMaterial({color:m.color||0xffffff,map:m.map||null,transparent:m.transparent,opacity:m.opacity,vertexColors:m.vertexColors});
function addObj(o,name){snap();o.name=name;S.root.add(o);select(o)}
function fit(o){const b=new THREE.Box3().setFromObject(o),s=b.getSize(new THREE.Vector3()),k=4/Math.max(s.x,s.y,s.z,.001),c=b.getCenter(new THREE.Vector3());const w=new THREE.Group();o.position.sub(new THREE.Vector3(c.x,b.min.y,c.z));w.add(o);w.scale.setScalar(k);return w}
async function open(){const L=await lib();if(S)return;
 const el=document.createElement('div');el.id='st';el.innerHTML=`<header><button data-a="close">✕</button><button data-a="undo">↶</button><button data-a="redo">↷</button><input id="stname" value="مدل تازه" aria-label="نام مدل"><button data-a="tab" data-i="s" class="go">فایل</button></header>
<main><canvas></canvas><div class="rail">${[['translate','✥','جابه‌جا'],['rotate','⟳','چرخش'],['scale','⤢','اندازه'],['dup','⧉','کپی'],['mirror','◫','آینه'],['group','▣','گروه'],['into','⋔','تفکیک'],['del','🗑','حذف']].map(([a,i,n])=>`<button data-a="${a}">${i}<small>${n}</small></button>`).join('')}</div><b id="stn"></b></main>
<div class="cats">${[['p','شکل‌ها'],['g','مدل‌های بازی'],['u','مدل‌های من']].map(([k,n])=>`<button data-a="cat" data-i="${k}">${n}</button>`).join('')}<label>＋ فایل<input id="stfile" type="file" accept=".glb,.obj" hidden></label></div>
<div class="chips" data-c="p">${Object.entries(PRIM).map(([k,v])=>`<button data-a="prim" data-i="${k}">${v[0]}</button>`).join('')}</div>
<div class="chips" data-c="g" hidden>${Object.keys(W.catalog).filter(k=>build[k]&&!k.startsWith('u_')&&!['road','path','wall'].includes(k)).map(k=>`<button data-a="add" data-i="${k}"><span></span>${apEsc(W.catalog[k])}</button>`).join('')}</div>
<div class="chips" data-c="u" hidden></div>
<div class="sheet" hidden>
<section data-s="e"><details open><summary>رنگ و جنس</summary><div><select id="stm"><option value="">جنس</option>${opts(PRESET)}</select><input id="stc" type="color"><label>بافت<input id="sttex" type="file" accept="image/*" hidden></label></div><div>زبری<input id="strough" type="range" max="1" step=".05">فلز<input id="stmetal" type="range" max="1" step=".05"></div></details>
<details><summary>عدد دقیق</summary>${[['position','جا'],['rotation','چرخش'],['scale','اندازه']].map(([k,n])=>`<div><i>${n}</i>${['x','y','z'].map(a=>`<label>${a}<input type="number" step="${k==='rotation'?15:.1}" data-n="${k}.${a}"></label>`).join('')}</div>`).join('')}<div><label><input id="stsnap" type="checkbox"> چسبیدن به شبکه</label></div></details>

<details><summary>حرکت</summary><div><select id="sta">${opts({'':'بدون حرکت',spin:'چرخیدن',float:'شناور',pulse:'تپش',swing:'تاب'})}</select><select id="stw">${opts({always:'همیشه',day:'روز',night:'شب'})}</select>سرعت<input id="stv" type="range" min=".2" max="4" step=".2"></div></details>
<details class="citonly"><summary>رنگ و تناسب بدن</summary><div id="stcit"></div></details></section>
<section data-s="h"><div><label><input id="stmulti" type="checkbox"> انتخاب چندتایی</label><button data-a="all">تفکیک همه</button><button data-a="ungroup">باز کردن گروه</button></div><div id="stparts"></div></section>
<section data-s="s"><div><select id="stopen"><option value="">باز کردن برای ویرایش…</option><option value="cit">شهروند</option>${Object.keys(W.catalog).filter(k=>build[k]&&!['road','path','wall'].includes(k)).map(k=>`<option value="${k}">${apEsc(W.catalog[k])}</option>`).join('')}</select><button data-a="new">صحنه‌ی خالی</button></div><button data-a="save" class="go">ذخیره در بازی</button><div class="notcit"><label><input id="stuse" type="checkbox" checked> در منوی ساخت باشد</label>آیکون<input id="stemo" value="🏠" maxlength="4" size="2"><label>عکس<input id="stico" type="file" accept="image/*" hidden></label></div><div class="notcit">عرض<input id="stsw" type="number" value="6">عمق<input id="stsd" type="number" value="6">قیمت<input id="stcost" type="number" value="0"></div><div class="notcit">جایگزین مدل<select id="strep"><option value="">هیچ‌کدام</option>${opts(W.catalog)}</select><button data-a="orig">برگرداندن اصلی</button></div><h4>خروجی برای Unity، Godot، Blender</h4><button data-a="glb">ساخت فایل GLB</button><div id="stout"></div><div id="stlib" class="notcit"></div></section></div>
<nav>${[['h','☰','قطعه‌ها'],['e','🎨','رنگ و حرکت'],['s','⇧','ذخیره و خروجی']].map(([k,i,n])=>`<button data-a="tab" data-i="${k}">${i}<small>${n}</small></button>`).join('')}</nav>`;document.body.append(el);
 const cv=el.querySelector('canvas'),r=new THREE.WebGLRenderer({canvas:cv,antialias:true}),sc=new THREE.Scene(),cm=new THREE.PerspectiveCamera(45,1,.1,500),root=new THREE.Group();
 r.setPixelRatio(Math.min(devicePixelRatio,2));sc.background=new THREE.Color(0x24324a);cm.position.set(7,6,9);
 const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(5,9,6);sc.add(root,sun,new THREE.HemisphereLight(0xdfeaff,0x55483a,1.6),new THREE.GridHelper(20,20,0x7f97bd,0x41557a));
 const oc=new OrbitControls(cm,cv),tc=new L.TransformControls(cm,cv);sc.add(tc);tc.setSize(.8);tc.addEventListener('dragging-changed',e=>{oc.enabled=!e.value;if(e.value)snap()});
 const box=new THREE.BoxHelper(root,0xffd257);sc.add(box);const cit=new THREE.Group();cit.visible=false;sc.add(cit);S={cit,redo:[],tab:null,cm,box,el,r,root,tc,oc,hist:[],sel:null,multi:new Set(),id:null,clips:[]};
 const rc=new THREE.Raycaster();let d0;cv.onpointerdown=e=>d0=[e.clientX,e.clientY];
 cv.onpointerup=e=>{if(!d0||Math.hypot(e.clientX-d0[0],e.clientY-d0[1])>6||tc.dragging)return;const b=cv.getBoundingClientRect();rc.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),cm);
  pick(rc.intersectObjects(root.children,true)[0]?.object||null)};
 el.onclick=e=>{const b=e.target.closest('button');if(b)act(b.dataset.a,b.dataset.i).catch(err=>{console.warn(err);toast('انجام نشد')})};
 el.oninput=e=>{if(e.target.dataset.col||e.target.dataset.limb)citPreview()};
 el.onchange=e=>change(e.target).catch(err=>{console.warn(err);toast('فایل یا مدل خوانده نشد')});
 (function loop(t){if(!S||S.el!==el)return;requestAnimationFrame(loop);const w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.floor(w*r.getPixelRatio())||cv.height!==Math.floor(h*r.getPixelRatio())){r.setSize(w,h,false);cm.aspect=w/h;cm.updateProjectionMatrix()}
  if(!tc.object||!tc.object.userData.anim)animate(root,t/1000);if(S.sel)box.update();r.render(sc,cm)})(0);
 select(null);await sync();list();thumbs();await act('cat','p');await act('new');tab(null)}
function tab(k){S.tab=k;$s('.sheet').hidden=!k;S.el.querySelectorAll('[data-s]').forEach(x=>x.hidden=x.dataset.s!==k);S.el.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.i===k));
 if(k==='h')parts();if(k==='e')nums()}
function mode(c){S.isCit=c;S.cit.visible=c;S.el.classList.toggle('cit',c);select(null);S.multi.clear();S.hist=[];S.redo=[];S.root.clear();S.id=null;S.icon=null;S.clips=[];$s('#stout').innerHTML=''}
async function openCit(){mode(true);citForm();citPreview();const m=IDX.models.find(q=>q.name===ACC);if(m){S.root.add(...(await model(m)).scene.clone(true).children);S.id=m.id}$s('#stname').value='شهروند';frame(S.cit);tab('e')}
function thumbs(){const sc=new THREE.Scene();sc.background=new THREE.Color(0x2c3f63);const cm=new THREE.PerspectiveCamera(40,1,.1,900),l=new THREE.DirectionalLight(0xffffff,2);l.position.set(4,8,6);sc.add(l,new THREE.HemisphereLight(0xffffff,0x55483a,1.6));
 S.el.querySelectorAll('.chips [data-a=add]').forEach(b=>{try{const o=gameObj(b.dataset.i),x=new THREE.Box3().setFromObject(o),c=x.getCenter(new THREE.Vector3()),d=Math.max(...x.getSize(new THREE.Vector3()).toArray(),1)*1.4;sc.add(o);cm.position.set(c.x+d*.7,c.y+d*.6,c.z+d*.8);cm.lookAt(c);S.r.setSize(48,48,false);S.r.render(sc,cm);b.firstChild.innerHTML=`<img src="${S.r.domElement.toDataURL()}" width="48" height="48" alt="">`;sc.remove(o)}catch(e){console.warn(e)}})}
function citPreview(){const C={},L={};S.el.querySelectorAll('[data-col]').forEach(i=>C[i.dataset.col]||=i.value);S.el.querySelectorAll('[data-limb]').forEach(i=>(L[i.dataset.limb]||=[1,1,1])[+i.dataset.ax]=+i.value);S.cit.clear();
 const add=(limb,col,geo,x,y,py=0)=>{const[a,b,c]=L[limb]||[1,1,1],m=new THREE.Mesh(geo.translate(x,y-py,0).scale(a,b,c).translate(0,py,0),new THREE.MeshStandardMaterial({color:C[col]||'#888',roughness:.7}));S.cit.add(m)};
 add('body','cloth',new THREE.CapsuleGeometry(.125,.25,4,10),0,.46);add('head','skin',new THREE.SphereGeometry(.14,16,12),0,.82,.82);add('head','hair',new THREE.SphereGeometry(.15,16,10,0,6.3,0,1.4).rotateX(-.28),0,.835,.82);
 for(const x of[-.05,.05])add('head','shoes',new THREE.SphereGeometry(.018),x,.835+0,.82),S.cit.children.at(-1).position.z=.135;
 for(const x of[-.07,.07]){add('leg','pants',new THREE.BoxGeometry(.085,.28,.085),x,.14);add('leg','shoes',new THREE.BoxGeometry(.095,.06,.15),x,.03)}
 for(const x of[-.17,.17]){add('arm','cloth',new THREE.BoxGeometry(.065,.26,.065),x,.47);add('arm','skin',new THREE.SphereGeometry(.036),x,.33)}}
function frame(o=S.root){const b=new THREE.Box3().setFromObject(o);if(b.isEmpty())return;const c=b.getCenter(new THREE.Vector3()),d=Math.max(...b.getSize(new THREE.Vector3()).toArray(),1)*2.1;S.oc.target.copy(c);S.cm.position.set(c.x+d*.65,c.y+d*.55,c.z+d*.75);S.oc.update()}
function list(){if(S)$s('[data-c=u]').innerHTML=IDX.models.filter(m=>m.name!==ACC).map(m=>`<button data-a="add" data-i="m:${m.id}"><span>${m.icon?.startsWith('data:')?`<img src="${m.icon}" width="40">`:apEsc(m.icon||'📦')}</span>${apEsc(m.name)}</button>`).join('')||'هنوز مدلی ذخیره نکرده‌ای';
 if(S)$s('#stlib').innerHTML=IDX.models.filter(m=>m.name!==ACC).map(m=>`<div>${apEsc(m.name)} <button data-a="edit" data-i="${m.id}">ویرایش</button><button data-a="place" data-i="${m.id}">قرار دادن در دنیا</button></div>`).join('')+'<button data-a="erase">حذف از دنیا</button>'}
function close(){if(!S)return;S.tc.dispose();S.oc.dispose();S.r.dispose();S.el.remove();S=null}
async function change(t){const v=t.value,f=t.files?.[0],id=t.id;
 if(id==='stfile'&&f){const L=await lib();let o;if(/\.obj$/i.test(f.name)){o=new L.OBJLoader().parse(await f.text());meshes(o).forEach(c=>c.material=std([].concat(c.material)[0]))}else{const g=await parse(await f.arrayBuffer());o=g.scene;S.clips.push(...g.animations)}const w=fit(o);if(S.isCit){w.scale.multiplyScalar(.08);w.position.y=1}addObj(w,f.name);tab(null)}
 if(id==='stgame'&&v)await load(v);
 if(id==='stopen'&&v){await act(v==='cit'?'cit':'pick',v);t.value=''}
 if(id==='stmulti'){S.multi.clear();if(t.checked&&S.sel)S.multi.add(S.sel);parts()}
 if(id==='stsnap'){const on=t.checked;S.tc.setTranslationSnap(on?.25:null);S.tc.setRotationSnap(on?15*D2R:null);S.tc.setScaleSnap(on?.1:null)}
 if(t.dataset.n&&S.sel&&v!==''){const[k,a]=t.dataset.n.split('.');snap();S.sel[k][a]=k==='rotation'?v*D2R:k==='scale'?Math.max(.01,+v):+v;nums()}
 if(id==='stico'&&f){const im=await createImageBitmap(f),c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(im,0,0,64,64);S.icon=c.toDataURL();toast('آیکون انتخاب شد')}
 if(id==='stm'&&v){const [,c,ro,me,op=1,glow]=PRESET[v];paint(m=>{m.vertexColors=false;m.color.set(c);m.roughness=ro;m.metalness=me;m.opacity=op;m.transparent=op<1;m.emissive.set(glow?c:0)})}
 if(id==='stc')paint(m=>{m.vertexColors=false;m.color.set(v)});
 if(id==='strough')paint(m=>m.roughness=+v);
 if(id==='stmetal')paint(m=>m.metalness=+v);
 if(id==='sttex'&&f){const u=URL.createObjectURL(f),tx=await new THREE.TextureLoader().loadAsync(u);URL.revokeObjectURL(u);tx.colorSpace=THREE.SRGBColorSpace;tx.flipY=false;paint(m=>{m.map=tx;m.color.set(0xffffff)})}
 if(['sta','stw','stv'].includes(id)&&S.sel){rest(S.root);const type=$s('#sta').value;if(type)S.sel.userData.anim={type,when:$s('#stw').value,speed:+$s('#stv').value};else delete S.sel.userData.anim}
 if(['stadd','stm','stfile','sttex'].includes(id))t.value=''}
async function act(a,i){const o=S.sel;
 if(a==='close')return close();
 if(['translate','rotate','scale'].includes(a))return S.tc.setMode(a);
 if(a==='undo'||a==='redo'){const from=a==='undo'?S.hist:S.redo,to=a==='undo'?S.redo:S.hist,h=from.pop();if(h){rest(S.root);to.push(copy());select(null);S.root.clear();if(h.length)S.root.add(...h)}return}
 if(a==='prim'){const o=new THREE.Mesh(PRIM[i][1](),new THREE.MeshStandardMaterial({color:0xd9c7a3}));const bx=new THREE.Box3().setFromObject(S.sel||S.root),c=bx.getCenter(new THREE.Vector3());if(bx.isEmpty())o.position.y=.5;else o.position.set(c.x,bx.max.y+.5,c.z);if(S.isCit){o.scale.setScalar(.18);if(!S.sel)o.position.set(0,1.05,0);else o.position.y-=.4}addObj(o,PRIM[i][0]);tab(null);return frame(S.isCit?S.cit:S.root)}
 if(a==='new'){S.el.querySelectorAll('.chips button').forEach(b=>b.classList.remove('on'));mode(false);$s('#stname').value='مدل تازه';$s('#strep').value='';S.id=null;return tab(null)}
 if(a==='dup'&&o){rest(S.root);const c=o.clone(true);c.position.x+=1;snap();o.parent.add(c);return select(c)}
 if(a==='del'&&o){snap();select(null);o.removeFromParent();return}
 if(a==='into'&&o){if(!o.isMesh)return toast('روی خود قطعه بزن');snap();const h=cut(o);if(!h){S.hist.pop();return toast('این قطعه یکپارچه است')}select(null);return toast(h.children.length+' جزء جدا شد')}
 if(a==='cit'){S.el.querySelectorAll('.chips button').forEach(b=>b.classList.toggle('on',b.dataset.i==='cit'));return openCit()}
 if(a==='cat'){S.el.querySelectorAll('[data-c]').forEach(x=>x.hidden=x.dataset.c!==i);S.el.querySelectorAll('.cats button').forEach(b=>b.classList.toggle('on',b.dataset.i===i));return}
 if(a==='add')return addModel(i);
 if(a==='sel')return pick(S.list[+i]);
 if(a==='group'){const l=[...S.multi].filter(x=>{for(let q=x.parent;q;q=q.parent)if(S.multi.has(q))return false;return x.parent});if(l.length<2)return toast('«انتخاب چندتایی» را روشن کن و حداقل دو قطعه بزن');snap();const g=new THREE.Group(),c=new THREE.Box3();l.forEach(x=>c.expandByObject(x));c.getCenter(g.position);S.root.add(g);S.root.updateMatrixWorld(true);l.forEach(x=>g.attach(x));S.multi.clear();return select(g)}
 if(a==='ungroup'){if(!o||o.isMesh||!o.parent)return toast('اول یک گروه را انتخاب کن');snap();S.root.updateMatrixWorld(true);const P=o.parent;[...o.children].forEach(x=>P.attach(x));select(null);o.removeFromParent();return parts()}
 if(a==='mirror'){if(!o)return toast('اول یک قطعه انتخاب کن');const c=o.clone(true);c.position.x*=-1;c.scale.x*=-1;c.rotation.y*=-1;c.rotation.z*=-1;snap();o.parent.add(c);return select(c)}
 if(a==='all'){snap();select(null);explode(S.root);return parts()}
 if(a==='glb')return download();
 if(a==='pick'){mode(false);tab(null);if(i.startsWith('u_'))await act('edit',i.slice(2));else await load(i);S.el.querySelectorAll('.chips button').forEach(b=>b.classList.toggle('on',b.dataset.i===i));return frame()}
 if(a==='citsave')return saveCit();if(a==='citreset')return saveCit(true);
 if(a==='tab')return tab(S.tab===i?null:i);
 if(a==='orig'){const t=$s('#strep').value;if(!t)return;await api('/api/admin/studio/override/'+t,'DELETE');await sync(true);load(t);return toast('مدل اصلی برگشت')}
 if(a==='save'&&S.isCit){select(null);rest(S.root);const m=await api('/api/admin/studio/model','POST',{id:S.id,name:ACC,build:false,data:await toB64(await glb())});S.id=m.id;return saveCit()}
 if(a==='save'){if(!S.root.children.length)return toast('مدل خالی است');select(null);rest(S.root);const buf=await glb();
  const m=await api('/api/admin/studio/model','POST',{id:S.id,name:$s('#stname').value,icon:S.icon||$s('#stemo').value,replace:$s('#strep').value,build:$s('#stuse').checked,w:+$s('#stsw').value,d:+$s('#stsd').value,cost:+$s('#stcost').value,data:await toB64(buf)});S.id=m.id;await sync(true);list();return toast('ذخیره شد')}
 if(a==='edit'){const m=IDX.models.find(q=>q.id===i),g=await model(m),c=g.scene.clone(true);snap();select(null);S.root.clear();
  // ریشهٔ ذخیره‌شده را باز می‌کنیم تا قطعه‌ها دوباره جدا انتخاب شوند
  const top=c.children.length===1&&!c.children[0].isMesh&&!c.children[0].name?c.children[0]:c;S.root.add(...top.children);S.id=m.id;S.clips=g.animations;S.icon=m.icon?.startsWith('data:')?m.icon:null;$s('#stname').value=m.name;$s('#strep').value=m.replace||'';$s('#stuse').checked=!!m.build;$s('#stsw').value=m.w||6;$s('#stsd').value=m.d||6;$s('#stcost').value=m.cost||0;$s('#stemo').value=S.icon?'':m.icon||'🏠';return}
 if(a==='place')return place(i);
 if(a==='erase')return place('erase')}

document.head.insertAdjacentHTML('beforeend',`<style>#st{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#17233a;color:#fff;direction:rtl;font-size:12px}
#st button,#st select,#st label,#st input:not([type]),#st input[type=number],#stp{font:inherit;background:#2c3f63;color:#fff;border:0;border-radius:7px;padding:4px 8px}
#st header{display:flex;gap:4px;padding:4px 6px}#st header button{min-width:34px}#stname{flex:1;min-width:0}
#st .chips{display:flex;gap:5px;overflow-x:auto;padding:0 6px 6px;flex:none}#st .chips button{flex:none;width:72px;padding:4px;font-size:10px}#st [data-c=p] button{width:auto;padding:10px 14px;font-size:12px}#st .chips span{display:block;height:48px;line-height:48px;font-size:22px}
#st main{flex:1;min-height:0;position:relative}#st canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}#st b{position:absolute;top:6px;right:8px;pointer-events:none}
#st .tools,#st .cats{display:flex;gap:4px;padding:0 6px 5px;overflow-x:auto;flex:none}#st .cats>*{flex:none;padding:6px 10px}#st .tools button{flex:1;min-width:0;padding:6px 1px;font-size:11px;white-space:nowrap}#st .chips{min-height:50px;align-items:center}#st nav{display:flex;gap:2px;padding:2px 4px}#st nav button{flex:1;padding:2px 0;font-size:14px;background:none}#st button.on,#st .go{background:#ffd257;color:#17233a}
#st .sheet{max-height:30%;overflow:auto;flex:none;padding:4px 8px;border-top:1px solid #ffffff22}#st section div{display:flex;flex-wrap:wrap;gap:5px;padding:3px 0;align-items:center}#st section .grid{display:grid;grid-template-columns:repeat(4,1fr)}
#st summary{padding:5px 0;border-bottom:1px solid #ffffff22}#st h4{margin:6px 0 3px;font-size:12px}#st input[type=color]{width:22px;height:22px;border:0;padding:0;background:none}#st input[type=number]{width:56px}#st input[type=range]{width:62px;margin:0}#st i{width:40px;font-style:normal}#st a{color:#ffd257}
#st [hidden],#st:not(.cit) .citonly,#st.cit .notcit{display:none}#stparts button{display:block}#st u{display:inline-block;width:10px;height:10px;margin-inline-end:5px}#stp{position:fixed;top:70px;left:50%;transform:translateX(-50%);z-index:8000}#st .rail{position:absolute;left:5px;top:5px;bottom:5px;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;gap:3px}#st .rail button{width:36px;padding:2px 0;font-size:15px;background:#2c3f63cc}#st small{display:block;font-size:9px}#st:not(.has) .rail{display:none}
#st .cats{padding-top:3px}#st .cats>*{padding:3px 9px;font-size:11px}#st .chips{min-height:0;padding-bottom:3px}#st .chips button{width:52px;padding:2px;font-size:9px}#st .chips span{height:34px;line-height:34px;font-size:18px}#st .chips img{width:34px;height:34px}#st [data-c=p] button{padding:5px 10px;font-size:11px}</style>`);
const bar=document.getElementById('adm');if(bar){bar.insertAdjacentHTML('beforeend','<div class="btn e g" id="stb" title="استودیوی مدل">🎨</div>');document.getElementById('stb').onclick=e=>{e.stopPropagation();if(W)open()}}
sync();setInterval(sync,20000);
(function tick(t){requestAnimationFrame(tick);animate(PLACED,t/1000)})(0);
})();
