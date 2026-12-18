(() => {
'use strict';
const P = Array.isArray(window.TELEFONY_PHONES) ? window.TELEFONY_PHONES : [];
const RAR = ['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический','Секретный'];
const COLORS = ['#858b98','#35c979','#3898ff','#b36bff','#ffc83d','#ff4c62','#ff55dc'];
const KEY = 'telefony_offline_save_v2';
const $ = s => document.querySelector(s);
const fmt = n => Math.round(Number(n)||0).toLocaleString('ru-RU') + ' ₸';
const fresh = () => ({money:150000,inv:{},seen:[],clicks:0,cases:0,upgrades:0,market:{},shopIds:[],condition:{},faults:{},nextRefreshAt:Date.now()+120000,created:Date.now()});
function cleanSave(x) {
  if (!x || typeof x !== 'object') return fresh();
  const s = fresh();
  s.money = Math.min(1e15,Math.max(0,Number.isFinite(Number(x.money))?Number(x.money):0));
  s.inv = {};
  if (x.inv && typeof x.inv === 'object') for (const [k,v] of Object.entries(x.inv)) {
    const id = Number(k), n = Math.floor(Number(v));
    if (Number.isInteger(id) && P[id] && n > 0) s.inv[id] = Math.min(n,100000);
  }
  s.seen = Array.isArray(x.seen) ? [...new Set(x.seen.filter(id => Number.isInteger(+id) && P[+id]).map(Number))] : [];
  for (const k of ['clicks','cases','upgrades']) s[k] = Math.min(1e15,Math.max(0,Number.isFinite(Number(x[k]))?Number(x[k]):0));
  s.condition = {}; if(x.condition&&typeof x.condition==='object') for(const [k,v] of Object.entries(x.condition)){const id=Number(k);if(P[id]&&Number.isFinite(+v))s.condition[id]=Math.max(0,Math.min(100,Math.round(+v)));}
   s.faults={}; if(x.faults&&typeof x.faults==='object') for(const [k,v] of Object.entries(x.faults)){const id=Number(k);if(P[id]&&Array.isArray(v))s.faults[id]=[...new Set(v.filter(z=>['screen','battery','camera','port','speaker'].includes(z)))];}
  s.market = {};
  if (x.market && typeof x.market === 'object') for (const [k,v] of Object.entries(x.market)) { const id=Number(k); if (P[id] && Number.isFinite(+v)) s.market[id]=Math.max(Math.round(P[id].launchPrice*.6),Math.min(Math.round(P[id].launchPrice*1.15),Math.round(+v))); }
  s.shopIds = Array.isArray(x.shopIds) ? [...new Set(x.shopIds.map(Number).filter(id=>Number.isInteger(id)&&P[id]))].slice(0,12) : [];
  s.nextRefreshAt = Number.isFinite(Number(x.nextRefreshAt)) && Number(x.nextRefreshAt)>0 ? Number(x.nextRefreshAt) : Date.now()+120000;
  s.created = Number(x.created)||Date.now();
  return s;
}
let S;
try { S = cleanSave(JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('telefony_offline_save_v1') || 'null')); }
catch { S = fresh(); }
const save = () => { try { localStorage.setItem(KEY,JSON.stringify(S)); } catch { toast('Не удалось сохранить прогресс'); } };
const total = () => Object.values(S.inv).reduce((a,n)=>a+n,0);
const price = p => Math.round(S.market[p.id] || p.launchPrice || p.p);
const cost = p => Math.round(price(p)*0.72);
const resale = p => Math.round(price(p)*(.45+(S.condition?.[p.id]??100)/100*.55));
const worth = () => Object.entries(S.inv).reduce((a,[id,n])=>a+(P[+id]?price(P[+id]):0)*n,0);
let tab='shop', sort='price', creator=false, busy=false, soundOn=false, audio=null, musicTimer=null, musicTrack=0;
let refreshAt=Number(S.nextRefreshAt)||Date.now()+120000;
function refreshMarket(initial=false) {
  for (const p of P) {
    const base=Number(p.launchPrice)||Number(p.p)||1;
    const old=price(p), drift=initial?0:(Math.random()*0.10-0.045);
    S.market[p.id]=Math.max(Math.round(base*.6),Math.min(Math.round(base*1.15),Math.round(old*(1+drift))));
  }
  const shuffled=P.slice();
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
  S.shopIds=shuffled.slice(0,12).map(p=>p.id);
  refreshAt=Date.now()+120000;S.nextRefreshAt=refreshAt;
  save();
}
function toast(msg) {
  const x=$('#toast'); if(!x)return;
  x.textContent=msg; x.classList.add('show');
  clearTimeout(toast._t); toast._t=setTimeout(()=>x.classList.remove('show'),2300);
}
function addPhone(id,n=1) {
  if (!P[id]) return;
  S.inv[id]=(S.inv[id]||0)+n; if(!S.condition)S.condition={}; if(S.condition[id]===undefined)S.condition[id]=Math.floor(55+Math.random()*41);
  if (!S.seen.includes(id)) S.seen.push(id);
  save();
}
function tone(freq=660,duration=.09) {
  if(!soundOn)return;
  try {
    audio ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended') audio.resume();
    const o=audio.createOscillator(),g=audio.createGain();
    o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.045,audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);
    o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);
  } catch {}
}
function toggleSound() {
  soundOn=!soundOn;
  if(soundOn) { tone(523); startMusic(); } else {stopMusic();const b=$('#soundToggle');if(b)b.textContent='♫ Музыка: ВЫКЛ';}
}
function startMusic() {
 stopMusic();try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();}catch{return;}
 const tracks=[
  {name:'City Drive',tempo:260,notes:[523,659,784,659,587,698,880,784,659,587,523,392],bass:[131,165,196,165]},
  {name:'Neon Night',tempo:210,notes:[392,494,587,740,587,494,440,587,659,587,494,392],bass:[98,123,147,123]},
  {name:'Sunny Mall',tempo:300,notes:[659,784,880,784,698,880,988,880,784,698,659,523],bass:[165,196,220,196]}
 ];const t=tracks[musicTrack%tracks.length];let step=0;
 musicTimer=setInterval(()=>{if(!soundOn||!audio)return;const now=audio.currentTime,n=t.notes[step%t.notes.length],b=t.bass[Math.floor(step/3)%t.bass.length];
  const pluck=audio.createOscillator(),pg=audio.createGain();pluck.type='triangle';pluck.frequency.setValueAtTime(n,now);pg.gain.setValueAtTime(.0001,now);pg.gain.exponentialRampToValueAtTime(.035,now+.025);pg.gain.exponentialRampToValueAtTime(.0001,now+.24);pluck.connect(pg);pg.connect(audio.destination);pluck.start(now);pluck.stop(now+.25);
  if(step%3===0){const bass=audio.createOscillator(),bg=audio.createGain();bass.type='sine';bass.frequency.value=b;bg.gain.setValueAtTime(.0001,now);bg.gain.exponentialRampToValueAtTime(.055,now+.04);bg.gain.exponentialRampToValueAtTime(.0001,now+.42);bass.connect(bg);bg.connect(audio.destination);bass.start(now);bass.stop(now+.43);}
  step++;
 },t.tempo);
 const b=$('#soundToggle');if(b)b.textContent='♫ '+t.name+' · ВКЛ';
}
function stopMusic(){if(musicTimer)clearInterval(musicTimer);musicTimer=null;}
function card(p,extra='') {
  return '<article class="card" style="--c:'+COLORS[p.r]+'"><div class="ph">📱</div><b>'+p.n+'</b><small>'+p.b+' · '+RAR[p.r]+'</small><strong>'+fmt(price(p))+'</strong>'+extra+'</article>';
}
function header() {
  return '<header class="top"><b>📱 ТЕЛЕФОНЫ</b><span>💰 '+fmt(S.money)+'</span></header>'+
  '<div class="toolbar"><span class="muted">Телефонов: '+total()+' · Смена телефона дня через <b id="refreshTimer">02:00</b></span><button class="s" id="soundToggle">'+(soundOn?'♫ Звук: ВКЛ':'♫ Звук: ВЫКЛ')+'</button></div>';
}
function nav() {
  const items=[['world','🌆','Мир'],['shop','🛒','Магазин'],['cases','🎁','Кейсы'],['inv','🎒','Сумка'],['click','👆','Кликер'],['upgrade','⚡','Апгрейд'],['account','👤','Профиль']];
  $('#nav').innerHTML=items.map(([k,i,t])=>'<button class="'+(tab===k?'on':'')+'" data-tab="'+k+'"><span>'+i+'</span>'+t+'</button>').join('');
}

let worldPlace='street', mallFloor=1, worldEngine=null;
const BRANDS=['Apple','Samsung','Xiaomi','Redmi','POCO','Vivo','iQOO','OnePlus','OPPO','Realme','Google','Honor','Tecno','Infinix'];
function worldOfferCard(p,used=false){
 const pool=['screen','battery','camera','port','speaker'],broken=Math.random()<(used?.62:.28),condition=broken?Math.floor(25+Math.random()*43):Math.floor(78+Math.random()*22),faults=broken?pool.slice().sort(()=>Math.random()-.5).slice(0,1+Math.floor(Math.random()*2)):[];
 const priceTag=used?Math.round(cost(p)*.72):cost(p);
 return card(p,'<small>'+(used?'Б/У · ':'Магазин · ')+'Состояние: '+condition+'%'+(faults.length?' · ⚠️ '+faults.map(x=>({screen:'экран',battery:'батарея',camera:'камера',port:'разъём',speaker:'динамик'}[x])).join(', '):' · Проверен')+'</small><button class="b" data-world-buy="'+p.id+'" data-cond="'+condition+'" data-faults="'+faults.join(',')+'" data-fee="'+priceTag+'">Купить за '+fmt(priceTag)+'</button>');
}
function worldView(){
  const brandTiles=BRANDS.map(b=>'<button class="brand-tile" data-brand="'+b+'"><span class="brand-logo">'+b.slice(0,1)+'</span><b>'+b+'</b><small>Смартфоны и аксессуары</small></button>').join('');
  const owned=Object.keys(S.inv).filter(id=>S.inv[id]>0&&P[+id]);
  const partNames={screen:'Экран',battery:'Батарея',camera:'Камера',port:'Разъём зарядки',speaker:'Динамик'}; const repairCards=owned.map(id=>{const p=P[+id],faults=S.faults?.[id]||[];const tools=faults.map(part=>'<div class="repair-tool-row"><span>⚠️ '+partNames[part]+'</span><button class="b" data-fix="'+id+'" data-part="'+part+'">'+({screen:'🧲 Замена экрана',battery:'🔋 Комплект батареи',camera:'📷 Модуль камеры',port:'🪛 Ремонт разъёма',speaker:'🔊 Динамик'}[part])+' · '+fmt(({screen:18000,battery:12000,camera:15000,port:9000,speaker:7000}[part]))+'</button></div>').join('');return '<article class="repair-device"><b>📱 '+p.n+'</b><small>В наличии: '+S.inv[id]+' · состояние: '+(S.condition?.[id]??75)+'%</small><p>'+(faults.length?'Неисправности: '+faults.map(x=>partNames[x]).join(', '):'✅ Серьёзных неисправностей не обнаружено')+'</p><button class="s" data-diagnose="'+id+'">🔬 Проверить · 5 000 ₸</button>'+(tools||'<small>Телефон уже исправен.</small>')+'</article>';}).join('');
  if(worldPlace==='street') return '<h2>🌆 ТВОЙ ГОРОД</h2><section class="world-game"><canvas id="cityCanvas" aria-label="Игровой мир с домом и торговым центром"></canvas><div class="world-hud"><span id="worldStatus">Ты пешком</span><span id="worldPlaceLabel">Район АДК</span></div><div class="world-controls"><div class="move-pad"><button data-move="up">▲</button><div><button data-move="left">◀</button><button data-move="down">▼</button><button data-move="right">▶</button></div></div><div class="world-actions"><button class="s" id="carToggle">🚗 Сесть в машину</button><button class="b" id="worldInteract">Взаимодействовать</button></div></div><p class="muted world-help">Управление: кнопки или WASD/стрелки. Подъедь к дому или АДК и нажми «Взаимодействовать».</p></section><section class="panel"><b>📍 Район</b><p>Твой дом расположен на отдельной улице. До ТЦ АДК можно доехать на машине.</p><p>Баланс: <b>'+fmt(S.money)+'</b> · Техника: <b>'+total()+'</b></p></section>';
  if(worldPlace==='home') return '<div class="world-head"><button class="s" data-place="street">← На улицу</button><span>🏠 ТВОЙ ДОМ · МАСТЕРСКАЯ</span></div><section class="home-room"><div class="room-label">РАБОЧИЙ СТОЛ · ИНСТРУМЕНТЫ</div><div class="tool-shelf"><span>🪛 Отвёртки</span><span>🔋 Набор батарей</span><span>🧰 Набор инструментов</span><span>🔬 Диагностический тестер</span><span>🧲 Присоска для экрана</span><span>🧴 Чистка разъёмов</span></div><p class="repair-hint">💡 Подсказка: выбери телефон, посмотри неисправности и нажми инструмент с подходящей деталью. Это игровые действия, не инструкция по ремонту настоящего телефона.</p></section><h3>Техника для ремонта</h3><div class="repair-list">'+(repairCards||'<section class="panel">Пока нет техники. Купи телефон в АДК или на рынке.</section>')+'</div>';
  if(worldPlace==='mall') {
    const shops = mallFloor===1 ? '<h3>Магазины смартфонов</h3><div class="brand-grid">'+brandTiles+'</div><p class="muted">Магазины расположены в два ряда: слева и справа.</p>' : '<h3>Сервисные центры брендов</h3><div class="brand-grid">'+BRANDS.map(b=>'<button class="brand-tile" data-service="'+b+'"><span class="brand-logo">🛠</span><b>'+b+'</b><small>Официальная диагностика</small></button>').join('')+'</div><section class="hasbik"><div class="hasbik-title">🧢 РЕМОНТ ХАСБИКА</div><p>Очень низкие цены. Но качество никто не гарантирует.</p><button class="b" data-hasbik="1">Попробовать дешёвый ремонт</button><small>Возможны обман, потеря телефона или неудачный ремонт.</small></section>';
    return '<div class="world-head"><button class="s" data-place="street">← В район</button><span>🏬 ТЦ «АДК»</span></div><div class="mall-banner"><b>АДК</b><small>ТОРГОВО-РАЗВЛЕКАТЕЛЬНЫЙ ЦЕНТР</small></div><div class="floor-switch"><button class="'+(mallFloor===1?'selected':'')+'" data-floor="1">1 ЭТАЖ · МАГАЗИНЫ</button><button class="'+(mallFloor===2?'selected':'')+'" data-floor="2">2 ЭТАЖ · СЕРВИС</button></div><section class="mall-floor"><div class="mall-rail">◀ ЛЕВЫЙ РЯД <span>ПРАВЫЙ РЯД ▶</span></div>'+shops+'</section>';
  }
  if(worldPlace==='brand') {
    const brand=window.TFBrand||'Apple',list=P.filter(p=>p.b===brand||p.n.toLowerCase().includes(brand.toLowerCase())).sort((a,b)=>a.n.localeCompare(b.n));
    return '<div class="world-head"><button class="s" data-place="mall">← В АДК</button><span>🏪 '+brand+'</span></div><h2>'+brand+' · каталог</h2><p class="muted">Модели разных поколений. Выбирай телефон для перепродажи.</p><div class="grid">'+(list.length?list.map(p=>worldOfferCard(p,false)).join(''):'<section class="panel">Модели этого бренда скоро появятся в каталоге.</section>')+'</div>';
  }
  if(worldPlace==='market') return '<div class="world-head"><button class="s" data-place="street">← В район</button><span>🧍 УЛИЧНЫЙ РЫНОК</span></div><h2>Перекупщики и частники</h2><p class="muted">Здесь можно найти технику дешевле магазина. Состояние случайное.</p><div class="grid">'+P.slice(0,18).map(p=>worldOfferCard(p,true)).join('')+'</div>';
  if(worldPlace==='service') return '<div class="world-head"><button class="s" data-place="mall">← На 2 этаж</button><span>🛠 '+(window.TFBrand||'Сервис')+'</span></div><section class="panel"><h3>Диагностика на месте</h3><p>Мастер проверит телефон и оценит состояние прямо в сервисе.</p>'+ (owned.length?owned.map(id=>'<div class="service-row"><b>'+P[+id].n+'</b><button class="s" data-diagnose="'+id+'">Проверить · 5 000 ₸</button></div>').join(''):'У тебя пока нет телефонов.')+'</section>';
  return '<button class="s" data-place="street">← Назад</button>';
}


const WORLD={x:365,y:360,carX:335,carY:405,inCar:false,keys:{},last:0,raf:0,ctx:null,canvas:null};

function stopWorld(){
 if(WORLD.raf)cancelAnimationFrame(WORLD.raf);WORLD.raf=0;WORLD.keys={};
 if(WORLD.cleanup)WORLD.cleanup();if(WORLD.keyCleanup)WORLD.keyCleanup();
 if(WORLD.renderer){WORLD.renderer.dispose();WORLD.renderer.domElement.remove();WORLD.renderer=null;}
 WORLD.canvas=null;WORLD.scene=null;WORLD.camera=null;WORLD.player=null;WORLD.car=null;
}
function startWorld(){
 stopWorld();const canvas=$('#cityCanvas');if(!canvas)return;WORLD.canvas=canvas;
 import('./vendor/three.module.js').then(THREE=>{
  if(!WORLD.canvas||tab!=='world'||worldPlace!=='street')return;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x9ac5e8);scene.fog=new THREE.Fog(0x9ac5e8,430,1250);WORLD.scene=scene;
  const camera=new THREE.PerspectiveCamera(58,1,.1,1800);WORLD.camera=camera;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;WORLD.renderer=renderer;
  scene.add(new THREE.HemisphereLight(0xd8edff,0x526047,2.0));
  const sun=new THREE.DirectionalLight(0xffe2b6,2.4);sun.position.set(-260,390,180);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-650;sun.shadow.camera.right=650;sun.shadow.camera.top=500;sun.shadow.camera.bottom=-500;scene.add(sun);
  const mat=(color,roughness=.86)=>new THREE.MeshStandardMaterial({color,roughness});
  const ground= new THREE.Mesh(new THREE.PlaneGeometry(1400,900),mat(0x668b62));ground.rotation.x=-Math.PI/2;ground.position.set(600,-.2,350);ground.receiveShadow=true;scene.add(ground);
  function box(x,y,z,w,h,d,color,opts={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));m.position.set(x,y+h/2,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
  function tree(x,z,s=1){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1.2*s,1.8*s,9*s,7),mat(0x765036));trunk.position.set(x,4.5*s,z);trunk.castShadow=true;scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(7*s,1),mat(0x397d49));crown.position.set(x,13*s,z);crown.castShadow=true;scene.add(crown);const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(5*s,1),mat(0x4e9958));crown2.position.set(x+3*s,16*s,z-1*s);scene.add(crown2);}
  function building(x,z,w,d,h,color,label,glass=false){
   box(x,z===undefined?0:0,z,w,h,d,color); // base is repositioned below
   const base=scene.children[scene.children.length-1];base.position.set(x,h/2,z);
   const roof=new THREE.Mesh(new THREE.BoxGeometry(w+3,2,d+3),mat(0x35475a));roof.position.set(x,h+1,z);roof.castShadow=true;scene.add(roof);
   for(let floor=0;floor<Math.max(1,Math.floor(h/34));floor++)for(let side=-1;side<=1;side++){
    const winmat=mat(glass?0x78c5df:0x9bc9d6,.3);
    for(const face of [-1,1]){const win=new THREE.Mesh(new THREE.BoxGeometry(17,15,1.2),winmat);win.position.set(x+side*w*.27,15+floor*34,z+face*(d/2+.8));scene.add(win);}
   }
   const sign=new THREE.Mesh(new THREE.BoxGeometry(Math.min(w*.72,150),13,2),mat(0x163e61));sign.position.set(x,h*.68,z+d/2+1.5);scene.add(sign);
   const canvas2=document.createElement('canvas');canvas2.width=512;canvas2.height=64;const cx=canvas2.getContext('2d');cx.fillStyle='#ffffff';cx.font='bold 34px Arial';cx.textAlign='center';cx.fillText(label,256,44);
   const tex=new THREE.CanvasTexture(canvas2);const sprite=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w*.72,150),19),new THREE.MeshBasicMaterial({map:tex,transparent:true}));sprite.position.set(x,h*.68,z+d/2+3);scene.add(sprite);
  }
  // Streets, pavements and lane markings.
  box(600,0,385,1280,.18,112,0x343b45);box(600,0,320,1280,.25,13,0xb7b6a9);box(600,0,450,1280,.25,13,0xb7b6a9);
  for(let x=0;x<1280;x+=86)box(x,0,385,43,.28,1.4,0xe8dca4);
  box(600,0,285,1280,.16,24,0x929b9d);box(600,0,485,1280,.16,24,0x929b9d);
  // House, ADK mall, market and surrounding city blocks.
  building(185,235,132,112,72,0xb78a60,'ТВОЙ ДОМ');
  building(965,230,210,145,190,0x477fa9,'АДК · ТОРГОВЫЙ ЦЕНТР',true);
  building(610,515,135,88,62,0x9d704c,'РЫНОК');
  building(400,140,110,90,90,0x9babb9,'ЖИЛОЙ ДОМ');building(720,135,145,100,116,0x8b9eac,'БИЗНЕС-ЦЕНТР');
  building(360,570,150,100,75,0x9d806b,'МАГАЗИН');building(900,555,140,100,86,0x7d8e9f,'ОФИСЫ');
  for(let i=0;i<36;i++){const x=30+(i*97)%1200,z=45+(i*137)%610;if((x>100&&x<280&&z>170&&z<320)||(x>840&&x<1090&&z>160&&z<330)||(z>335&&z<455))continue;tree(x,z,.72+(i%4)*.12);}
  function makePerson(){
   const g=new THREE.Group();const shirt=mat(0x263e79),skin=mat(0xe4b995),pants=mat(0x172235);
   const body=new THREE.Mesh(new THREE.CapsuleGeometry(5,13,4,8),shirt);body.position.y=19;body.castShadow=true;g.add(body);
   const head=new THREE.Mesh(new THREE.SphereGeometry(5.3,16,12),skin);head.position.y=34;head.castShadow=true;g.add(head);
   const hair=new THREE.Mesh(new THREE.SphereGeometry(5.5,12,8,0,Math.PI*2,0,Math.PI*.55),mat(0x29201d));hair.position.y=36;g.add(hair);
   for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(2.2,8,3,6),pants);leg.position.set(side*3.1,7,0);g.add(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(1.8,9,3,6),skin);arm.position.set(side*7,21,0);arm.rotation.z=side*.12;g.add(arm);}
   scene.add(g);return g;
  }
  function makeCar(){
   const g=new THREE.Group(),body=mat(0xb92742),glass=mat(0x9cc9db,.25),black=mat(0x111820);
   const lower=new THREE.Mesh(new THREE.BoxGeometry(55,14,27),body);lower.position.y=13;lower.castShadow=true;g.add(lower);
   const cabin=new THREE.Mesh(new THREE.BoxGeometry(30,15,23),glass);cabin.position.set(-2,27,0);cabin.castShadow=true;g.add(cabin);
   for(const x of [-18,18])for(const z of [-14,14]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(6,6,4,16),black);wheel.rotation.x=Math.PI/2;wheel.position.set(x,7,z);g.add(wheel);}
   scene.add(g);return g;
  }
  WORLD.player=makePerson();WORLD.car=makeCar();WORLD.player.position.set(WORLD.x,0,WORLD.y);WORLD.car.position.set(WORLD.carX,0,WORLD.carY);
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};resize();window.addEventListener('resize',resize);
  const down=e=>{const b=e.target.closest('[data-move]');if(!b)return;e.preventDefault();WORLD.keys[b.dataset.move]=true;};
  const up=()=>{for(const k of ['up','down','left','right'])WORLD.keys[k]=false;};
  canvas.parentElement.addEventListener('pointerdown',down);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  WORLD.cleanup=()=>{window.removeEventListener('resize',resize);canvas.parentElement.removeEventListener('pointerdown',down);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);};
  $('#carToggle')?.addEventListener('click',toggleCar);$('#worldInteract')?.addEventListener('click',interactWorld);
  const keydown=e=>{const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};if(map[e.key]){WORLD.keys[map[e.key]]=true;e.preventDefault();}if(e.key==='e'||e.key==='Enter')interactWorld();};
  const keyup=e=>{const map={ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right'};if(map[e.key])WORLD.keys[map[e.key]]=false;};
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);WORLD.keyCleanup=()=>{window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);};
  WORLD.last=performance.now();
  const frame=now=>{
   if(!WORLD.canvas||tab!=='world'||worldPlace!=='street')return;
   const dt=Math.min(.05,(now-WORLD.last)/1000);WORLD.last=now;
   const speed=WORLD.inCar?260:135,dx=(WORLD.keys.right?1:0)-(WORLD.keys.left?1:0),dy=(WORLD.keys.down?1:0)-(WORLD.keys.up?1:0),len=Math.hypot(dx,dy)||1;
   WORLD.x=Math.max(30,Math.min(1230,WORLD.x+dx/len*speed*dt));WORLD.y=Math.max(25,Math.min(680,WORLD.y+dy/len*speed*dt));
   if(WORLD.inCar){WORLD.carX=WORLD.x;WORLD.carY=WORLD.y;}
   WORLD.player.position.set(WORLD.x,0,WORLD.y);WORLD.car.position.set(WORLD.carX,0,WORLD.carY);
   WORLD.player.visible=!WORLD.inCar;WORLD.car.visible=true;
   const heading=Math.atan2(dx,dy);if(dx||dy){if(WORLD.inCar)WORLD.car.rotation.y=heading;else WORLD.player.rotation.y=heading;}
   const focus=new THREE.Vector3(WORLD.x,13,WORLD.y);const desired=new THREE.Vector3(WORLD.x+85,92,WORLD.y+135);
   camera.position.lerp(desired,.09);camera.lookAt(focus);renderer.render(scene,camera);
   const near=[['home',185,270,'Твой дом'],['mall',965,265,'ТЦ АДК'],['market',610,515,'Рынок']].sort((a,b)=>Math.hypot(WORLD.x-a[1],WORLD.y-a[2])-Math.hypot(WORLD.x-b[1],WORLD.y-b[2]))[0];
   const label=$('#worldPlaceLabel');if(label)label.textContent='Ближайшее: '+near[3];const status=$('#worldStatus');if(status)status.textContent=WORLD.inCar?'🚗 За рулём':'🧍 Пешком';
   WORLD.raf=requestAnimationFrame(frame);
  };
  WORLD.raf=requestAnimationFrame(frame);
 }).catch(err=>{console.error('3D engine failed',err);toast('Не удалось загрузить 3D-сцену. Перезапусти приложение.');});
}
function toggleCar(){
 if(WORLD.inCar){WORLD.inCar=false;WORLD.x=WORLD.carX+35;WORLD.y=WORLD.carY+12;toast('Ты вышел из машины');}
 else if(Math.hypot(WORLD.x-WORLD.carX,WORLD.y-WORLD.carY)<95){WORLD.inCar=true;toast('Ты сел в машину. Можно ехать!');}
 else toast('Подойди к своей машине поближе.');
 const b=$('#carToggle');if(b)b.textContent=WORLD.inCar?'🚶 Выйти из машины':'🚗 Сесть в машину';
}
function interactWorld(){
 const spots=[{x:185,y:270,name:'home',label:'Твой дом'},{x:965,y:265,name:'mall',label:'ТЦ АДК'},{x:610,y:515,name:'market',label:'Уличный рынок'}];
 const p=spots.sort((a,b)=>Math.hypot(WORLD.x-a.x,WORLD.y-a.y)-Math.hypot(WORLD.x-b.x,WORLD.y-b.y))[0];
 if(Math.hypot(WORLD.x-p.x,WORLD.y-p.y)>(WORLD.inCar?130:85)){toast('Подойди или подъедь ближе к зданию.');return;}
 if(WORLD.inCar){WORLD.inCar=false;WORLD.x=WORLD.carX+30;WORLD.y=WORLD.carY+10;}
 worldPlace=p.name;render();
}

function render() {
  const root=$('#app'); if(!root)return;
  let html=header();
  if(tab==='world') html+=worldView();
  if(tab==='shop') {
    const stock=(S.shopIds.length?S.shopIds:P.slice(0,12).map(p=>p.id)).map(id=>P[id]).filter(Boolean);
    const featured=stock[0];
    html+='<h2>Магазин</h2><section class="panel"><b>✨ Телефон дня</b><p>'+ (featured?.n||'') +' · '+fmt(featured?price(featured):0)+'</p><small class="muted">Ассортимент и рыночные цены обновляются каждые 2 минуты.</small></section><div class="grid">'+stock.map(p=>card(p,'<small>Себестоимость: '+fmt(cost(p))+'</small><button class="b" data-buy="'+p.id+'">Купить за '+fmt(cost(p))+'</button>')).join('')+'</div>';
  }
  if(tab==='cases') {
    const cases=[['Стартовый',25000,0,2,'Для начала коллекции'],['Редкий',100000,1,4,'Больше шансов на ценные модели'],['Премиум',300000,3,6,'Самые редкие смартфоны']];
    html+='<h2>Кейсы</h2><p class="muted">Открывай кейсы и получай случайный смартфон.</p>'+cases.map(([n,c,min,max,d],i)=>'<section class="panel case-panel"><div class="case-icon">🎁</div><h3>'+n+'</h3><p>'+d+'</p><small>Редкость: '+RAR[min]+' — '+RAR[max]+'</small><h3>'+fmt(c)+'</h3><button class="b" data-case="'+i+'">Открыть кейс</button></section>').join('');
  }
  if(tab==='inv') {
    const items=Object.entries(S.inv).filter(([,n])=>n>0).map(([i,n])=>({p:P[+i],n})).filter(x=>x.p);
    items.sort((a,b)=>sort==='price'?price(b.p)-price(a.p):sort==='rarity'?b.p.r-a.p.r:a.p.n.localeCompare(b.p.n));
    html+='<h2>Инвентарь</h2><section class="panel"><b>Всего телефонов: '+total()+'</b><p>Общая стоимость: '+fmt(worth())+'</p><div class="sort"><button class="s" data-sort="price">Цена</button><button class="s" data-sort="rarity">Редкость</button><button class="s" data-sort="name">Название</button></div></section><div class="grid">'+(items.length?items.map(({p,n})=>card(p,'<small>В наличии: '+n+' · состояние: '+(S.condition?.[p.id]??75)+'%</small><button class="s" data-sell="'+p.id+'">Продать за '+fmt(resale(p))+'</button>')).join(''):'<section class="panel">Пока пусто. Купи телефон или открой кейс!</section>')+'</div>';
  }
  if(tab==='click') html+='<h2>Кликер</h2><section class="panel center"><p>Каждый клик приносит 10% стоимости твоей коллекции.</p><h2>'+fmt(worth()*.1)+'</h2><button class="click" id="clicker">КЛИК!</button><p>Заработано кликами: '+fmt(S.clicks)+'</p></section>';
  if(tab==='upgrade') {
    html+='<h2>Апгрейд</h2><section class="panel"><p>Поставь свой телефон и выбери модель дороже. При неудаче исходный телефон теряется.</p><label>Твой телефон<select id="from"><option value="">Выбрать</option>'+Object.keys(S.inv).filter(i=>S.inv[i]>0&&P[+i]).map(i=>'<option value="'+i+'">'+P[i].n+' · '+fmt(price(P[i]))+'</option>').join('')+'</select></label><label>Желаемый телефон<select id="to"><option value="">Выбрать</option>'+P.map(p=>'<option value="'+p.id+'">'+p.n+' · '+fmt(price(p))+'</option>').join('')+'</select></label><p id="chance">Выбери две модели.</p><button class="b" id="upgrade">Попробовать</button></section>';
  }
  if(tab==='account') {
    html+='<h2>Профиль</h2><section class="panel"><h3>Статистика</h3><p>Баланс: <b>'+fmt(S.money)+'</b></p><p>Коллекция: '+S.seen.length+'/'+P.length+'</p><p>Телефонов: '+total()+'</p><p>Стоимость: '+fmt(worth())+'</p><p>Кейсов открыто: '+S.cases+' · апгрейдов: '+S.upgrades+'</p><button class="s" id="backup">Экспорт сохранения</button> <button class="s" id="restore">Импорт сохранения</button><input type="file" id="file" accept="application/json" hidden></section><section class="panel"><h3>Панель создателя</h3><p class="muted">Выдача денег и телефонов действует только в этом локальном сохранении.</p><button class="s" id="creator">'+(creator?'Скрыть':'Открыть')+'</button>'+(creator?'<label>Сумма тенге<input id="grantMoney" type="number" value="1000000" min="0"></label><button class="b" id="grant">Начислить деньги</button><label>Телефон<select id="grantPhone">'+P.map(p=>'<option value="'+p.id+'">'+p.n+'</option>').join('')+'</select></label><label>Количество<input id="grantCount" type="number" value="1" min="1" max="100"></label><button class="b" id="grantPhoneBtn">Выдать телефон</button><button class="s danger" id="reset">Сбросить прогресс</button>':'')+'</section>';
  }
  root.innerHTML=html; nav(); bindPage(); if(tab==='world'&&worldPlace==='street')startWorld(); else stopWorld();
}
function bindPage() {
  $('#soundToggle')?.addEventListener('click',()=>{if(soundOn){musicTrack=(musicTrack+1)%3;startMusic();}else toggleSound();});
  $('#clicker')?.addEventListener('click',()=>{
    if(!total())return toast('Сначала получи телефон');
    const gain=Math.max(1,Math.floor(worth()*.1));S.money+=gain;S.clicks+=gain;save();tone(740);render();
  });
  $('#from')?.addEventListener('change',calcChance);$('#to')?.addEventListener('change',calcChance);
  $('#upgrade')?.addEventListener('click',doUpgrade);
  $('#creator')?.addEventListener('click',()=>{creator=!creator;render()});
  $('#grant')?.addEventListener('click',()=>{S.money+=Math.max(0,Math.floor(+$ ('#grantMoney').value||0));save();render();toast('Деньги начислены')});
  $('#grantPhoneBtn')?.addEventListener('click',()=>{const id=+$('#grantPhone').value,n=Math.max(1,Math.min(100,Math.floor(+$ ('#grantCount').value||1)));addPhone(id,n);render();toast('Телефон выдан')});
  $('#reset')?.addEventListener('click',()=>{if(confirm('Точно удалить весь прогресс?')){S=fresh();refreshMarket(true);render();}});
  $('#backup')?.addEventListener('click',exportSave);
  $('#restore')?.addEventListener('click',()=>$('#file')?.click());
  $('#file')?.addEventListener('change',importSave);
}
function calcChance() {
  const f=$('#from')?.value,t=$('#to')?.value;if(!$('#chance'))return;
  const ok=f!==''&&t!==''&&price(P[+t])>price(P[+f]);
  const chance=ok?Math.min(.85,Math.max(.03,.95*price(P[+f])/price(P[+t]))):0;
  $('#chance').textContent=ok?'Шанс успеха: '+(chance*100).toFixed(1)+'%':'Выбери телефон и модель дороже.';
  return {f,t,chance};
}
function doUpgrade() {
  const v=calcChance();if(!v?.chance||!S.inv[v.f])return toast('Выбери подходящие телефоны');
  S.inv[v.f]--;S.upgrades++;
  if(Math.random()<v.chance){addPhone(+v.t);toast('Успех! Получен '+P[+v.t].n);tone(880);}
  else {save();toast('Неудача. Телефон потерян.');tone(180);}
  save();render();
}
function exportSave() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='telefony-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importSave(e) {
  try {const file=e.target.files?.[0];if(!file)return;const data=JSON.parse(await file.text());S=cleanSave(data);if(!S.shopIds.length||!Object.keys(S.market).length)refreshMarket(true);else save();refreshAt=Number(S.nextRefreshAt)||Date.now()+120000;render();toast('Сохранение загружено');}
  catch {toast('Не удалось прочитать сохранение');}
}
function openCase(index) {
  if(busy)return;
  const cases=[[25000,0,2],[100000,1,4],[300000,3,6]],cfg=cases[index];
  if(!cfg)return toast('Неизвестный кейс');
  const [caseCost,min,max]=cfg;
  if(S.money<caseCost)return toast('Не хватает денег');
  const pool=P.filter(p=>p.r>=min&&p.r<=max);if(!pool.length)return toast('В кейсе нет телефонов');
  const weights=pool.map(p=>1/Math.pow(price(p),.55));let roll=Math.random()*weights.reduce((a,v)=>a+v,0),pick=pool[0];
  for(let i=0;i<pool.length;i++){roll-=weights[i];if(roll<=0){pick=pool[i];break;}}
  S.money-=caseCost;addPhone(pick.id);S.cases++;save();busy=true;
  const overlay=document.createElement('div');overlay.className='roulette-overlay';
  overlay.innerHTML='<section class="roulette-box"><h2>🎰 Открытие кейса</h2><p>Какой смартфон тебе попадётся?</p><div class="roulette-window"><div class="roulette-pointer"></div><div class="roulette-track"></div></div><p class="roulette-status">Рулетка крутится...</p><button class="roulette-close" disabled>Крутим...</button></section>';
  document.body.appendChild(overlay);
  const track=overlay.querySelector('.roulette-track'),windowEl=overlay.querySelector('.roulette-window'),status=overlay.querySelector('.roulette-status'),close=overlay.querySelector('.roulette-close');
  const winIndex=42,totalItems=48;
  for(let i=0;i<totalItems;i++){
    const p=i===winIndex?pick:pool[Math.floor(Math.random()*pool.length)];
    const item=document.createElement('div');item.className='roulette-item';item.style.setProperty('--rarity',COLORS[p.r]);
    item.innerHTML='<span>📱</span><b></b><small>'+RAR[p.r]+'</small>';item.querySelector('b').textContent=p.n;track.appendChild(item);
  }
  let settled=false, fallbackTimer;
  const finish=()=>{
    if(settled)return;settled=true;clearTimeout(fallbackTimer);
    save();busy=false;
    status.textContent='🎉 Выпал '+pick.n+' · '+fmt(price(pick));
    close.disabled=false;close.textContent='Забрать телефон';tone(880,.22);
    close.onclick=()=>{overlay.remove();render();toast('Получен '+pick.n+'!');};
  };
  const start=()=>{
    const winner=track.children[winIndex];
    const w=windowEl.getBoundingClientRect(),r=winner.getBoundingClientRect();
    const current=track.style.transform;
    track.style.transition='none';track.style.transform='translateX(0px)';void track.offsetWidth;
    const itemCenter=winner.offsetLeft+winner.offsetWidth/2;
    const target=itemCenter-windowEl.clientWidth/2;
    track.style.transition='transform 5.4s cubic-bezier(.08,.72,.08,1)';
    void track.offsetWidth;
    track.style.transform='translateX('+(-target)+'px)';
    fallbackTimer=setTimeout(finish,6200);
  };
  track.addEventListener('transitionend',e=>{if(e.propertyName==='transform')finish();});
  requestAnimationFrame(()=>requestAnimationFrame(start));
}
function handleClick(e) {
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab){tab=b.dataset.tab;render();return;}
  if(b.dataset.place){worldPlace=b.dataset.place;render();return;}
  if(b.dataset.floor){mallFloor=+b.dataset.floor;render();return;}
  if(b.dataset.brand){window.TFBrand=b.dataset.brand;worldPlace='brand';render();return;}
  if(b.dataset.service){window.TFBrand=b.dataset.service;worldPlace='service';render();return;}
  if(b.dataset.worldBuy!==undefined){const p=P[+b.dataset.worldBuy];if(!p)return;const fee=Number(b.dataset.fee)||cost(p);if(S.money<fee)return toast('Не хватает денег');S.money-=fee;addPhone(p.id);S.condition[p.id]=Number(b.dataset.cond)||85;S.faults[p.id]=(b.dataset.faults||'').split(',').filter(Boolean);save();render();toast((S.faults[p.id]||[]).length?'Куплено: '+p.n+'. Внимание: есть неисправности!':'Куплено: '+p.n+'. Телефон в хорошем состоянии.');return;}
  if(b.dataset.diagnose!==undefined){const id=+b.dataset.diagnose;if(S.money<5000)return toast('Не хватает денег на диагностику');if(!S.inv[id])return;S.money-=5000;const q=S.condition?.[id]??75,parts=S.faults?.[id]||[];save();render();toast(P[id].n+': состояние '+q+'%. '+(parts.length?'Неисправности: '+parts.join(', '):'Критичных неисправностей нет.'));return;}
  if(b.dataset.fix!==undefined){const id=+b.dataset.fix,part=b.dataset.part,fees={screen:18000,battery:12000,camera:15000,port:9000,speaker:7000};if(!S.inv[id]||!S.faults?.[id]?.includes(part))return;const fee=fees[part];if(S.money<fee)return toast('Не хватает денег на инструмент и запчасть: '+fmt(fee));S.money-=fee;S.faults[id]=S.faults[id].filter(x=>x!==part);S.condition[id]=Math.min(100,(S.condition[id]??50)+Math.ceil(45/(1+(S.faults[id].length))));save();render();toast('Готово! Неисправность устранена. Состояние '+S.condition[id]+'%');return;}
  if(b.dataset.hasbik!==undefined){const ids=Object.keys(S.inv).filter(id=>S.inv[id]>0);if(!ids.length)return toast('Нужен телефон для ремонта');const id=+ids[Math.floor(Math.random()*ids.length)];if(S.money<3000)return toast('Нужно 3 000 ₸ на ремонт');S.money-=3000;const roll=Math.random();if(roll<.22){S.inv[id]--;toast('Хасбик пропал с телефоном!');}else if(roll<.42){toast('Похоже, тебя обманули. Ремонт не сделан.');}else{if(!S.condition)S.condition={};S.condition[id]=Math.min(100,(S.condition[id]??60)+45);S.faults[id]=[];toast('Хасбик починил '+P[id].n+' за копейки!');}save();render();return;}
  if(b.dataset.buy!==undefined){const p=P[+b.dataset.buy];if(!p)return;if(S.money<cost(p))return toast('Не хватает денег');S.money-=cost(p);addPhone(p.id);tone(620);render();toast('Куплено: '+p.n);return;}
  if(b.dataset.sell!==undefined){const id=+b.dataset.sell;if(!S.inv[id])return;S.inv[id]--;S.money+=resale(P[id]);save();tone(480);render();toast('Продано по оценке состояния: '+fmt(resale(P[id])));return;}
  if(b.dataset.case!==undefined){openCase(+b.dataset.case);return;}
  if(b.dataset.sort){sort=b.dataset.sort;render();}
}
function tick() {
  const left=Math.max(0,refreshAt-Date.now()),m=String(Math.floor(left/60000)).padStart(2,'0'),s=String(Math.floor(left/1000)%60).padStart(2,'0');
  const timer=$('#refreshTimer');if(timer)timer.textContent=m+':'+s;
  if(left===0){refreshMarket();if(tab==='shop')render();toast('Ассортимент и цены обновлены!');}
}
function init(){
  if(window.__telefonyInit)return;window.__telefonyInit=true;
  const root=$('#app'),navigation=$('#nav');
  if(!root||!navigation)return;
  root.addEventListener('click',handleClick);
  navigation.addEventListener('click',handleClick);
  if(!S.shopIds.length||!Object.keys(S.market).length)refreshMarket(true);
  render();setInterval(tick,1000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
// Keep local game state safe across refreshes and interrupted animations.
})();