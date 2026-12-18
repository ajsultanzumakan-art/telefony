(() => {
'use strict';
const phonesRaw=`Redmi|Redmi A3|45000|0
POCO|POCO C65|52000|0
Samsung|Galaxy A05|55000|0
Honor|Honor X5|58000|0
Realme|Realme C53|60000|0
Tecno|Tecno Spark 20|65000|0
Infinix|Infinix Hot 40|68000|0
Redmi|Redmi 13C|72000|0
Samsung|Galaxy A15|95000|1
OPPO|OPPO A58|98000|1
Vivo|Vivo Y36|100000|1
POCO|POCO M6 Pro|105000|1
Redmi|Redmi Note 13|110000|1
Realme|Realme 12|115000|1
Samsung|Galaxy A35|175000|2
iQOO|iQOO Z9|180000|2
OnePlus|OnePlus Nord CE4|190000|2
POCO|POCO X6 Pro|195000|2
Google|Pixel 7a|210000|2
Redmi|Redmi Note 13 Pro+|220000|2
Vivo|Vivo V30|230000|2
Realme|Realme GT 6|260000|3
Samsung|Galaxy S23 FE|280000|3
OnePlus|OnePlus 12R|300000|3
Xiaomi|Xiaomi 13T|310000|3
Apple|iPhone 13|330000|3
Google|Pixel 8|340000|3
Xiaomi|Xiaomi 14T|350000|3
Apple|iPhone 14|380000|3
OnePlus|OnePlus 12|420000|4
iQOO|iQOO 12|430000|4
Apple|iPhone 15|450000|4
Xiaomi|Xiaomi 14|470000|4
Samsung|Galaxy S24|480000|4
Google|Pixel 9|500000|4
Apple|iPhone 16|560000|4
Vivo|Vivo X100 Pro|600000|4
Apple|iPhone 16 Pro|680000|5
Samsung|Galaxy S24 Ultra|720000|5
Xiaomi|Xiaomi 14 Ultra|750000|5
OPPO|OPPO Find X7 Ultra|780000|5
Apple|iPhone 16 Pro Max|800000|5
Samsung|Galaxy S25 Ultra|850000|5
Samsung|Galaxy Z Fold6|1000000|6
Apple|iPhone 17 Pro Max|1100000|6
Samsung|Galaxy Z Fold7|1150000|6
Vivo|Vivo X Fold3 Pro|1300000|6`;
const P=phonesRaw.split('\n').map((s,id)=>{const [b,n,p,r]=s.split('|');return{id,b,n,p:+p,r:+r}});
const rar=['Обычный','Необычный','Редкий','Эпический','Легендарный','Мифический','Секретный'];
const colors=['#858b98','#35c979','#3898ff','#b36bff','#ffc83d','#ff4c62','#ff55dc'];
const key='telefony_offline_save_v1';
const fresh=()=>({money:150000,inv:{},seen:[],clicks:0,cases:0,upgrades:0,created:Date.now()});
let S;try{S=JSON.parse(localStorage.getItem(key))||fresh()}catch{S=fresh()}
let tab='shop',sort='price',creator=false;
const save=()=>localStorage.setItem(key,JSON.stringify(S));
const fmt=n=>Math.round(n).toLocaleString('ru-RU')+' ₸';
const worth=()=>Object.entries(S.inv).reduce((a,[i,n])=>a+P[+i].p*n,0);
const count=()=>Object.values(S.inv).reduce((a,n)=>a+n,0);
const el=s=>document.querySelector(s);
function toast(t){const x=el('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2200)}
function add(id,n=1){S.inv[id]=(S.inv[id]||0)+n;if(!S.seen.includes(+id))S.seen.push(+id);save()}
function phoneCard(p,extra=''){return '<article class="card" style="--rar:'+colors[p.r]+'"><div class="phone">📱</div><b>'+p.n+'</b><small>'+p.b+' · '+rar[p.r]+'</small><strong>'+fmt(p.p)+'</strong>'+extra+'</article>'}
function nav(){el('#nav').innerHTML=[['shop','🛒','Магазин'],['cases','🎁','Кейсы'],['inv','🎒','Инвентарь'],['click','👆','Кликер'],['upgrade','⚡','Апгрейд'],['account','👤','Аккаунт']].map(([k,i,t])=>'<button class="'+(tab===k?'active':'')+'" data-tab="'+k+'"><span>'+i+'</span>'+t+'</button>').join('');el('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()})}
function render(){
 const root=el('#app');let html='<header><b>📱 ТЕЛЕФОНЫ</b><span>💰 '+fmt(S.money)+'</span></header>';
 if(tab==='shop'){html+='<h2>Магазин</h2><p class="muted">Выбирай телефон и собирай коллекцию.</p><div class="grid">'+P.map(p=>phoneCard(p,'<button data-buy="'+p.id+'">Купить</button>')).join('')+'</div>'}
 if(tab==='cases'){const cases=[['Стартовый',25000,0,2],['Редкий',100000,1,4],['Премиум',300000,3,6]];html+='<h2>Кейсы</h2>'+cases.map(([n,cost,min,max],i)=>'<section class="panel"><h3>🎁 '+n+'</h3><p>Цена: '+fmt(cost)+' · редкости: '+rar[min]+' — '+rar[max]+'</p><button data-case="'+i+'">Открыть кейс</button></section>').join('')}
 if(tab==='inv'){const items=Object.entries(S.inv).filter(([,n])=>n>0).map(([i,n])=>({p:P[+i],n})).sort((a,b)=>sort==='price'?b.p.p-a.p.p:sort==='rarity'?b.p.r-a.p.r:a.p.n.localeCompare(b.p.n));html+='<h2>Инвентарь</h2><p>Телефонов: '+count()+' · стоимость: '+fmt(worth())+'</p><div class="sort"><button data-sort="price">По цене</button><button data-sort="rarity">По редкости</button><button data-sort="name">По названию</button></div><div class="grid">'+(items.length?items.map(({p,n})=>phoneCard(p,'<small>Количество: '+n+'</small><button class="secondary" data-sell="'+p.id+'">Продать за '+fmt(p.p)+'</button>')).join(''):'<p>Пока пусто. Загляни в магазин!</p>')+'</div>'}
 if(tab==='click'){html+='<h2>Кликер</h2><section class="panel center"><p>Награда за клик — 10% стоимости твоего инвентаря.</p><h2>'+fmt(worth()*.1)+'</h2><button class="click" id="clicker">КЛИК!</button><p>Всего заработано кликами: '+fmt(S.clicks)+'</p></section>'}
 if(tab==='upgrade'){html+='<h2>Апгрейд</h2><section class="panel"><p>Выбери телефон из коллекции и цель подороже. При неудаче исходный телефон теряется.</p><label>Твой телефон<select id="from"><option value="">Выбрать</option>'+Object.keys(S.inv).filter(i=>S.inv[i]>0).map(i=>'<option value="'+i+'">'+P[i].n+' · '+fmt(P[i].p)+'</option>').join('')+'</select></label><label>Желаемый телефон<select id="to"><option value="">Выбрать</option>'+P.map(p=>'<option value="'+p.id+'">'+p.n+' · '+fmt(p.p)+'</option>').join('')+'</select></label><p id="chance">Шанс зависит от стоимости телефонов.</p><button id="upgrade">Пробовать апгрейд</button></section>'}
 if(tab==='account'){html+='<h2>Аккаунт</h2><section class="panel"><h3>Мой профиль</h3><p>Локальное сохранение на этом устройстве.</p><p>Баланс: <b>'+fmt(S.money)+'</b></p><p>Коллекция: '+S.seen.length+'/47</p><p>Телефонов: '+count()+'</p><p>Стоимость инвентаря: '+fmt(worth())+'</p><p>Открыто кейсов: '+S.cases+' · апгрейдов: '+S.upgrades+'</p><button class="secondary" id="backup">Скачать сохранение</button> <button class="secondary" id="restore">Импорт сохранения</button><input type="file" id="file" accept="application/json" hidden></section><section class="panel"><h3>Панель создателя</h3><p class="muted">Локальные команды доступны только на этом устройстве.</p><button class="secondary" id="creator">'+(creator?'Скрыть панель':'Открыть панель создателя')+'</button>'+(creator?'<label>Сумма тенге<input id="grantMoney" type="number" value="1000000"></label><button id="grant">Начислить деньги</button><label>Телефон<select id="grantPhone">'+P.map(p=>'<option value="'+p.id+'">'+p.n+'</option>').join('')+'</select></label><label>Количество<input id="grantCount" type="number" value="1" min="1" max="100"></label><button id="grantPhoneBtn">Выдать телефон</button><button class="danger" id="reset">Сбросить весь прогресс</button>':'')+'</section>'}
 root.innerHTML=html;nav();
 root.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{let p=P[+b.dataset.buy];if(S.money<p.p)return toast('Не хватает денег');S.money-=p.p;add(p.id);toast('Куплено: '+p.n);render()});
 root.querySelectorAll('[data-sell]').forEach(b=>b.onclick=()=>{let i=+b.dataset.sell;if(!S.inv[i])return;S.inv[i]--;S.money+=P[i].p;save();render();toast('Продано за полную стоимость')});
 // Рулетка кейса: показывает семь карточек в окне, прокручивает ленту и останавливается на выигранном телефоне.
 root.querySelectorAll('[data-case]').forEach(b=>{b.type='button';});
 if(!root.dataset.caseHandler){root.dataset.caseHandler='1';root.addEventListener('click',e=>{
  const b=e.target.closest('[data-case]');if(!b)return;e.preventDefault();e.stopPropagation();
  if(root.querySelector('.roulette-overlay'))return;
  const i=Number(b.dataset.case),cs=[[25000,0,2],[100000,1,4],[300000,3,6]][i];
  if(!cs)return toast('Ошибка кейса');if(S.money<cs[0])return toast('Не хватает денег');
  const pool=P.filter(p=>p.r>=cs[1]&&p.r<=cs[2]);if(!pool.length)return toast('В кейсе нет телефонов');
  const weights=pool.map(p=>1/Math.pow(p.p,.55));let roll=Math.random()*weights.reduce((a,v)=>a+v,0),pick=pool[0];
  for(let j=0;j<pool.length;j++){roll-=weights[j];if(roll<=0){pick=pool[j];break;}}
  S.money-=cs[0];save();
  const overlay=document.createElement('div');overlay.className='roulette-overlay';
  overlay.innerHTML='<section class="roulette-box"><h2>🎰 Открываем кейс</h2><p>Смотри, какой телефон выпадет!</p><div class="roulette-window"><div class="roulette-pointer"></div><div class="roulette-track"></div></div><p class="roulette-status">Рулетка крутится...</p><button class="roulette-close" type="button" disabled>Ожидание...</button></section>';
  document.body.appendChild(overlay);
  const track=overlay.querySelector('.roulette-track'),status=overlay.querySelector('.roulette-status'),close=overlay.querySelector('.roulette-close');
  const winIndex=32,items=[];
  for(let k=0;k<40;k++){const p=k===winIndex?pick:pool[Math.floor(Math.random()*pool.length)];items.push(p);const card=document.createElement('div');card.className='roulette-item';card.style.setProperty('--rarity',colors[p.r]);card.innerHTML='<span>📱</span><b>'+p.n+'</b><small>'+rar[p.r]+'</small>';track.appendChild(card);}
  requestAnimationFrame(()=>{const winner=track.children[winIndex];const distance=winner.offsetLeft+winner.offsetWidth/2-overlay.querySelector('.roulette-window').clientWidth/2;track.style.transform='translateX('+(-distance)+'px)';});
  track.addEventListener('transitionend',()=>{add(pick.id);S.cases++;save();status.textContent='Выпал: '+pick.n+' · '+fmt(pick.p);close.disabled=false;close.textContent='Забрать телефон';close.onclick=()=>{overlay.remove();render();toast('Получен '+pick.n+'!');};},{once:true});
 });}
 root.querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{sort=b.dataset.sort;render()});
 if(el('#clicker'))el('#clicker').onclick=()=>{if(!count())return toast('Сначала купи телефон');let gain=Math.max(1,Math.floor(worth()*.1));S.money+=gain;S.clicks+=gain;save();render()};
 if(el('#upgrade')){const calc=()=>{let f=el('#from').value,t=el('#to').value;let chance=f!==''&&t!==''&&P[t].p>P[f].p?Math.min(.85,Math.max(.03,.95*P[f].p/P[t].p)):0;el('#chance').textContent='Шанс успеха: '+(chance*100).toFixed(1)+'%';return {f,t,chance}};el('#from').onchange=calc;el('#to').onchange=calc;el('#upgrade').onclick=()=>{let {f,t,chance}=calc();if(!chance||!S.inv[f])return toast('Выбери подходящие телефоны');S.inv[f]--;S.upgrades++;if(Math.random()<chance){add(+t);toast('Успех! Получен '+P[t].n)}else toast('Неудача. Телефон потерян.');save();render()}}
 if(el('#creator'))el('#creator').onclick=()=>{creator=!creator;render()};
 if(el('#grant'))el('#grant').onclick=()=>{let n=Math.max(0,Math.floor(+el('#grantMoney').value||0));S.money+=n;save();render();toast('Деньги начислены')};
 if(el('#grantPhoneBtn'))el('#grantPhoneBtn').onclick=()=>{let n=Math.max(1,Math.min(100,Math.floor(+el('#grantCount').value||1)));add(+el('#grantPhone').value,n);render();toast('Телефон выдан')};
 if(el('#reset'))el('#reset').onclick=()=>{if(confirm('Точно удалить весь прогресс?')){S=fresh();save();render()}};
 if(el('#backup'))el('#backup').onclick=()=>{let a=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.href=u;a.download='telefony-save.json';a.click();URL.revokeObjectURL(u)};
 if(el('#restore'))el('#restore').onclick=()=>el('#file').click();
 if(el('#file'))el('#file').onchange=async e=>{try{let x=JSON.parse(await e.target.files[0].text());if(!x.inv||typeof x.money!=='number')throw Error();S=x;save();render();toast('Сохранение загружено')}catch{toast('Файл сохранения не подходит')}};
}
document.addEventListener('DOMContentLoaded',render);render();
})();