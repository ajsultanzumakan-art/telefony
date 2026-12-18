(() => {
'use strict';
const P = Array.isArray(window.TELEFONY_PHONES) ? window.TELEFONY_PHONES : [];
const RAR = ['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический','Секретный'];
const COLORS = ['#858b98','#35c979','#3898ff','#b36bff','#ffc83d','#ff4c62','#ff55dc'];
const KEY = 'telefony_offline_save_v2';
const $ = s => document.querySelector(s);
const fmt = n => Math.round(Number(n)||0).toLocaleString('ru-RU') + ' ₸';
const fresh = () => ({money:150000,inv:{},seen:[],clicks:0,cases:0,upgrades:0,market:{},shopIds:[],condition:{},nextRefreshAt:Date.now()+120000,created:Date.now()});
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
let tab='shop', sort='price', creator=false, busy=false, soundOn=false, audio=null, musicTimer=null;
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
  if(soundOn) { tone(523); startMusic(); } else stopMusic();
  const b=$('#soundToggle'); if(b)b.textContent=soundOn?'♫ Звук: ВКЛ':'♫ Звук: ВЫКЛ';
}
function startMusic() {
  stopMusic(); let i=0; const notes=[523,659,784,659,587,698,880,698];
  musicTimer=setInterval(()=>{if(soundOn)tone(notes[i++%notes.length],.16);},650);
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

let worldPlace='street', mallFloor=1;
const BRANDS=['Apple','Samsung','Xiaomi','Redmi','POCO','Vivo','iQOO','OnePlus','OPPO','Realme','Google','Honor','Tecno','Infinix'];
function worldView(){
  const brandTiles=BRANDS.map(b=>'<button class="brand-tile" data-brand="'+b+'"><span class="brand-logo">'+b.slice(0,1)+'</span><b>'+b+'</b><small>Смартфоны и аксессуары</small></button>').join('');
  const owned=Object.keys(S.inv).filter(id=>S.inv[id]>0&&P[+id]);
  const repairCards=owned.map(id=>{const p=P[+id];return '<article class="repair-device"><b>📱 '+p.n+'</b><small>В наличии: '+S.inv[id]+' · состояние: '+(S.condition?.[id]??75)+'%</small><button class="s" data-diagnose="'+id+'">Диагностика · 5 000 ₸</button><button class="b" data-home-repair="'+id+'">Починить дома</button></article>';}).join('');
  if(worldPlace==='street') return '<h2>🌆 Твой район</h2><section class="world-scene"><div class="skyline">АСТАНА · ТВОЙ БИЗНЕС</div><div class="road"></div><div class="place-grid"><button class="place-card home-place" data-place="home"><span>🏠</span><b>ТВОЙ ДОМ</b><small>Личная мастерская</small></button><button class="place-card mall-place" data-place="mall"><span>🏬</span><b>ТЦ АДК</b><small>2 этажа магазинов и сервисов</small></button><button class="place-card market-place" data-place="market"><span>🧍</span><b>Уличный рынок</b><small>Покупка техники у людей</small></button></div></section><section class="panel"><b>📍 Карта района</b><p class="muted">Передвигайся между домом, рынком и торговым центром. Развивай свой бизнес.</p><p>Баланс: <b>'+fmt(S.money)+'</b> · Техника: <b>'+total()+'</b></p></section>';
  if(worldPlace==='home') return '<div class="world-head"><button class="s" data-place="street">← На улицу</button><span>🏠 ТВОЙ ДОМ</span></div><section class="home-room"><div class="room-label">ЛИЧНАЯ МАСТЕРСКАЯ</div><div class="workbench">🔧<br><b>РАБОЧИЙ СТОЛ</b><small>Инструменты · детали · диагностика</small></div><div class="room-shelf">📦 Запчасти　🔋 Батареи　📱 Доноры</div></section><h3>Техника для ремонта</h3><p class="muted">Чини дома дешевле, но нужны деньги на детали.</p><div class="repair-list">'+(repairCards||'<section class="panel">Пока нет техники. Купи телефон в АДК или на рынке.</section>')+'</div>';
  if(worldPlace==='mall') {
    const shops = mallFloor===1 ? '<h3>Магазины смартфонов</h3><div class="brand-grid">'+brandTiles+'</div><p class="muted">Магазины расположены в два ряда: слева и справа.</p>' : '<h3>Сервисные центры брендов</h3><div class="brand-grid">'+BRANDS.map(b=>'<button class="brand-tile" data-service="'+b+'"><span class="brand-logo">🛠</span><b>'+b+'</b><small>Официальная диагностика</small></button>').join('')+'</div><section class="hasbik"><div class="hasbik-title">🧢 РЕМОНТ ХАСБИКА</div><p>Очень низкие цены. Но качество никто не гарантирует.</p><button class="b" data-hasbik="1">Попробовать дешёвый ремонт</button><small>Возможны обман, потеря телефона или неудачный ремонт.</small></section>';
    return '<div class="world-head"><button class="s" data-place="street">← В район</button><span>🏬 ТЦ «АДК»</span></div><div class="mall-banner"><b>АДК</b><small>ТОРГОВО-РАЗВЛЕКАТЕЛЬНЫЙ ЦЕНТР</small></div><div class="floor-switch"><button class="'+(mallFloor===1?'selected':'')+'" data-floor="1">1 ЭТАЖ · МАГАЗИНЫ</button><button class="'+(mallFloor===2?'selected':'')+'" data-floor="2">2 ЭТАЖ · СЕРВИС</button></div><section class="mall-floor"><div class="mall-rail">◀ ЛЕВЫЙ РЯД <span>ПРАВЫЙ РЯД ▶</span></div>'+shops+'</section>';
  }
  if(worldPlace==='brand') {
    const brand=window.TFBrand||'Apple',list=P.filter(p=>p.b===brand||p.n.toLowerCase().includes(brand.toLowerCase())).sort((a,b)=>a.n.localeCompare(b.n));
    return '<div class="world-head"><button class="s" data-place="mall">← В АДК</button><span>🏪 '+brand+'</span></div><h2>'+brand+' · каталог</h2><p class="muted">Модели разных поколений. Выбирай телефон для перепродажи.</p><div class="grid">'+(list.length?list.map(p=>card(p,'<button class="b" data-world-buy="'+p.id+'">Купить · '+fmt(cost(p))+'</button>')).join(''):'<section class="panel">Модели этого бренда скоро появятся в каталоге.</section>')+'</div>';
  }
  if(worldPlace==='market') return '<div class="world-head"><button class="s" data-place="street">← В район</button><span>🧍 УЛИЧНЫЙ РЫНОК</span></div><h2>Перекупщики и частники</h2><p class="muted">Здесь можно найти технику дешевле магазина. Состояние случайное.</p><div class="grid">'+P.slice(0,18).map(p=>'<article class="card"><div class="ph">📱</div><b>'+p.n+'</b><small>Проверка не проводилась</small><strong>'+fmt(cost(p))+'</strong><button class="b" data-world-buy="'+p.id+'">Купить б/у</button></article>').join('')+'</div>';
  if(worldPlace==='service') return '<div class="world-head"><button class="s" data-place="mall">← На 2 этаж</button><span>🛠 '+(window.TFBrand||'Сервис')+'</span></div><section class="panel"><h3>Диагностика на месте</h3><p>Мастер проверит телефон и оценит состояние прямо в сервисе.</p>'+ (owned.length?owned.map(id=>'<div class="service-row"><b>'+P[+id].n+'</b><button class="s" data-diagnose="'+id+'">Проверить · 5 000 ₸</button></div>').join(''):'У тебя пока нет телефонов.')+'</section>';
  return '<button class="s" data-place="street">← Назад</button>';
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
  root.innerHTML=html; nav(); bindPage();
}
function bindPage() {
  $('#soundToggle')?.addEventListener('click',toggleSound);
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
  if(b.dataset.worldBuy!==undefined){const p=P[+b.dataset.worldBuy];if(!p)return;if(S.money<cost(p))return toast('Не хватает денег');S.money-=cost(p);addPhone(p.id);save();render();toast('Покупка оформлена: '+p.n);return;}
  if(b.dataset.diagnose!==undefined){const id=+b.dataset.diagnose;if(S.money<5000)return toast('Не хватает денег на диагностику');if(!S.inv[id])return;S.money-=5000;const q=S.condition?.[id]??75;save();render();toast(P[id].n+': состояние '+q+'%. '+(q<60?'Есть серьёзные неисправности.':'Можно перепродавать или улучшить.'));return;}
  if(b.dataset.homeRepair!==undefined){const id=+b.dataset.homeRepair;if(!S.inv[id])return;const fee=Math.max(2500,Math.round(price(P[id])*.12));if(S.money<fee)return toast('Не хватает денег на детали: '+fmt(fee));S.money-=fee;if(!S.condition)S.condition={};S.condition[id]=Math.min(100,(S.condition[id]??70)+35);save();render();toast('Ремонт дома завершён. Состояние: '+S.condition[id]+'%');return;}
  if(b.dataset.hasbik!==undefined){const ids=Object.keys(S.inv).filter(id=>S.inv[id]>0);if(!ids.length)return toast('Нужен телефон для ремонта');const id=+ids[Math.floor(Math.random()*ids.length)];if(S.money<3000)return toast('Нужно 3 000 ₸ на ремонт');S.money-=3000;const roll=Math.random();if(roll<.22){S.inv[id]--;toast('Хасбик пропал с телефоном!');}else if(roll<.42){toast('Похоже, тебя обманули. Ремонт не сделан.');}else{if(!S.condition)S.condition={};S.condition[id]=Math.min(100,(S.condition[id]??60)+45);toast('Хасбик починил '+P[id].n+' за копейки!');}save();render();return;}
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