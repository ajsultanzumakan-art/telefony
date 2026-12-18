const fs=require('fs'),http=require('http'),crypto=require('crypto'),path=require('path'),express=require('express');
const {Server}=require('socket.io'),{DatabaseSync}=require('node:sqlite');
const {PHONES,RAR}=require('../shared/catalog');
const dbp=process.env.DB_PATH||path.join(__dirname,'../database/game.db');fs.mkdirSync(path.dirname(dbp),{recursive:true});
const db=new DatabaseSync(dbp);
db.exec(`create table if not exists users(id integer primary key,name text unique collate nocase,salt text,hash text,role text default 'player',data text,ts integer);
create table if not exists sessions(t text primary key,uid integer);
create table if not exists meta(k text primary key,v text);
create table if not exists log(id integer primary key,ts integer,uid integer,act text)`);
const Q=(s,...a)=>db.prepare(s).get(...a),R=(s,...a)=>db.prepare(s).run(...a),ALL=(s,...a)=>db.prepare(s).all(...a);
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
if(!Q("select v from meta where k='owner'")){const c=crypto.randomBytes(9).toString('hex');R("insert into meta values('owner',?)",sha(c));console.log('\n=== ОДНОРАЗОВЫЙ КОД ВЛАДЕЛЬЦА: '+c+' ===\n(введите его во вкладке «Аккаунт» после регистрации)\n');}
const E=m=>{throw Object.assign(new Error(m),{u:1})};
const W=[50,25,13,7,3.5,1.3,.2],wt=i=>W[PHONES[i].r];
const rnd=()=>crypto.randomInt(1e9)/1e9;
const roll=ids=>{let t=ids.reduce((s,i)=>s+wt(i),0),x=rnd()*t;for(const i of ids){x-=wt(i);if(x<0)return i}return ids.at(-1)};
// кейсы: цена = матожидание × 1.1 (прозрачно и сбалансировано)
const CASES=[['Бюджетный',p=>p.r<=1],['Redmi / POCO',p=>/Redmi|POCO/.test(p.b)],['Samsung',p=>p.b=='Samsung'],['Apple',p=>p.b=='Apple'],['Флагманский',p=>p.r>=3],['Премиум',p=>p.r>=4],['Секретный',p=>p.r>=5]].map(([name,f],id)=>{
  const pool=PHONES.filter(f).map(p=>p.id),tot=pool.reduce((s,i)=>s+wt(i),0);
  return{id,name,pool,tot,price:Math.round(pool.reduce((s,i)=>s+wt(i)*PHONES[i].p,0)/tot*1.1/1000)*1000}});
let bump=+(Q("select v from meta where k='bump'")?.v||0);
const slot=()=>Math.floor(Date.now()/120000)+bump*1e6,nextAt=()=>(Math.floor(Date.now()/120000)+1)*120000;
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const offers=()=>{const r=mul(slot()),ids=[];while(ids.length<8){const w=PHONES.map(p=>ids.includes(p.id)?0:W[p.r]);let x=r()*w.reduce((a,b)=>a+b),i=0;while(i<46&&(x-=w[i])>=0)i++;ids.push(i)}return ids};
const load=u=>JSON.parse(u.data),save=(u,d)=>R('update users set data=? where id=?',JSON.stringify(d),u.id);
const worth=d=>Object.entries(d.inv).reduce((s,[i,c])=>s+PHONES[i].p*c,0),cnt=d=>Object.values(d.inv).reduce((a,b)=>a+b,0);
const lvl=x=>Math.floor(Math.sqrt(x/100))+1,add=(d,i,n=1)=>{d.inv[i]=(d.inv[i]||0)+n;d.seen[i]=1};
const gain=(d,x)=>{const a=lvl(d.xp);d.xp+=x;for(let l=a+1;l<=lvl(d.xp);l++)d.bal+=5000*l};
const upc=(a,b)=>Math.min(.85,Math.max(.03,.95*a/b)); // шанс = 0.95 × цена_исходного / цена_желаемого, в пределах 3%…85%
const last={};
const view=(u,d)=>({id:u.id,name:u.name,role:u.role,bal:d.bal,inv:d.inv,xp:d.xp,lvl:lvl(d.xp),xpFrom:100*(lvl(d.xp)-1)**2,xpTo:100*lvl(d.xp)**2,stats:d.stats,worth:worth(d),count:cnt(d),seen:Object.keys(d.seen).length,top:Math.max(0,...Object.keys(d.inv).map(i=>PHONES[i].p)),created:u.ts});
const tok=uid=>{const t=crypto.randomBytes(24).toString('hex');R('insert into sessions values(?,?)',t,uid);return t};
const H={
 catalog:()=>({phones:PHONES,rar:RAR,cases:CASES.map(c=>({id:c.id,name:c.name,price:c.price,pool:c.pool.map(i=>({id:i,ch:+(wt(i)/c.tot*100).toFixed(2)}))}))}),
 register:(_,__,b)=>{const n=String(b.name||''),pw=String(b.pw||'');if(!/^[A-Za-z0-9_А-Яа-яЁё]{3,16}$/.test(n))E('Ник: 3–16 букв, цифр или _');if(pw.length<6)E('Пароль от 6 символов');
  const salt=crypto.randomBytes(16).toString('hex'),hash=crypto.scryptSync(pw,salt,64).toString('hex');
  if(Q('select 1 from users where name=?',n))E('Ник занят');
  const r=R('insert into users(name,salt,hash,data,ts) values(?,?,?,?,?)',n,salt,hash,JSON.stringify({bal:100000,inv:{},seen:{},xp:0,stats:{cases:0,up:0,upw:0,earned:0}}),Date.now());
  return{token:tok(r.lastInsertRowid)}},
 login:(_,__,b)=>{const u=Q('select * from users where name=?',String(b.name||''));if(!u)E('Неверный ник или пароль');
  const h=crypto.scryptSync(String(b.pw||''),u.salt,64);if(!crypto.timingSafeEqual(h,Buffer.from(u.hash,'hex')))E('Неверный ник или пароль');return{token:tok(u.id)}},
 me:(u,d)=>view(u,d),
 shop:()=>({ids:offers(),next:nextAt(),now:Date.now()}),
 buy:(u,d,b)=>{const i=+b.id;if(!offers().includes(i))E('Этого телефона уже нет в магазине');const p=PHONES[i];if(d.bal<p.p)E('Не хватает тенге');d.bal-=p.p;add(d,i);gain(d,Math.ceil(p.p/10000));return{ok:1}},
 sell:(u,d,b)=>{const i=+b.id;if(!(d.inv[i]>0))E('Нет такого телефона');d.inv[i]--;if(!d.inv[i])delete d.inv[i];d.bal+=PHONES[i].p;return{ok:1}},
 click:(u,d)=>{const t=Date.now();if(t-(last[u.id]||0)<100)E('Слишком часто');last[u.id]=t;if(!cnt(d))E('Нужен хотя бы один телефон');const g=Math.floor(worth(d)*.1);d.bal+=g;d.stats.earned+=g;return{gain:g,bal:d.bal}},
 open:(u,d,b)=>{const c=CASES[+b.id],n=+b.n;if(!c||![1,3].includes(n))E('Неверный кейс');const cost=c.price*n;if(d.bal<cost)E('Не хватает тенге');d.bal-=cost;const drops=[];
  for(let k=0;k<n;k++){const i=roll(c.pool);add(d,i);drops.push(i);gain(d,20+PHONES[i].r*30)}d.stats.cases+=n;return{drops}},
 upgrade:(u,d,b)=>{const a=+b.from,t=+b.to;if(!(d.inv[a]>0))E('Нет исходного телефона');if(!PHONES[t]||PHONES[t].p<=PHONES[a].p)E('Выберите более дорогой телефон');
  d.inv[a]--;if(!d.inv[a])delete d.inv[a];d.stats.up++;const ch=upc(PHONES[a].p,PHONES[t].p),win=crypto.randomInt(10000)<ch*10000;
  if(win){add(d,t);d.stats.upw++;gain(d,50)}return{win,chance:ch}},
 board:(u,d,b)=>{const k=b.k,rows=ALL('select id,name,data from users').map(x=>{const q=JSON.parse(x.data);return{id:x.id,name:x.name,v:{worth:worth(q),count:cnt(q),bal:q.bal,lvl:lvl(q.xp),seen:Object.keys(q.seen).length}[k]??0}});return rows.sort((a,b)=>b.v-a.v).slice(0,10)},
 profile:(u,d,b)=>{const t=Q('select * from users where id=?',+b.id);if(!t)E('Нет игрока');const q=load(t);return{...view(t,q),role:undefined}},
 claim:(u,d,b)=>{const m=Q("select v from meta where k='owner'").v;if(m==='used'||Q("select 1 from users where role='owner'"))E('Владелец уже назначен');if(sha(String(b.code||''))!==m)E('Неверный код');
  R("update users set role='owner' where id=?",u.id);R("update meta set v='used' where k='owner'");return{ok:1}},
 admin:(u,d,b)=>{if(Q('select role from users where id=?',u.id).role!=='owner')E('Нет прав');
  const t=b.to?Q('select * from users where id=? or name=?',+b.to||0,String(b.to)):u;if(!t)E('Игрок не найден');const td=t.id===u.id?d:load(t),lg=x=>R('insert into log values(null,?,?,?)',Date.now(),u.id,x+' → '+t.name);
  const amt=Math.floor(+b.amt),n=Math.min(Math.max(+b.n||1,1),1000),i=+b.phone;let out={ok:1};
  if(b.act==='money'||b.act==='setbal'){if(!Number.isFinite(amt)||Math.abs(amt)>1e13)E('Неверная сумма');b.act==='money'?td.bal+=amt:td.bal=amt;lg(b.act+' '+amt)}
  else if(b.act==='phone'){if(!PHONES[i])E('Нет такой модели');add(td,i,n);lg('phone '+i+'×'+n)}
  else if(b.act==='inspect')out=view(t,td);
  else if(b.act==='stats')out={players:Q('select count(*) c from users').c,online:io.engine.clientsCount};
  else if(b.act==='refresh'){bump++;R("insert or replace into meta values('bump',?)",String(bump));lg('refresh shop');io.emit('shop')}
  else if(b.act==='log')out=ALL('select ts,uid,act from log order by id desc limit 30');
  else E('Неизвестное действие');
  if(t.id!==u.id)save(t,td);return out}};
const PUB=new Set(['catalog','register','login']);
const app=express();app.use(express.json({limit:'10kb'}));
app.use((q,r,n)=>{r.set({'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,x-token'});q.method==='OPTIONS'?r.end():n()});
app.use(express.static(path.join(__dirname,'../client')));
app.post('/api/:a',(q,r)=>{try{const f=H[q.params.a];if(!f)E('Нет такого действия');let u=null,d=null;
  if(!PUB.has(q.params.a)){const s=Q('select uid from sessions where t=?',String(q.get('x-token')));if(!s)return r.status(401).json({e:'Войдите в аккаунт'});u=Q('select * from users where id=?',s.uid);d=load(u)}
  const out=f(u,d,q.body||{});if(d&&q.params.a!=='admin'||d&&q.body.to===undefined)save(u,d);else if(d)save(u,d);r.json(out)}
 catch(e){r.status(e.u?400:500).json({e:e.u?e.message:'Ошибка сервера'});if(!e.u)console.error(e)}});
const srv=http.createServer(app),io=new Server(srv,{cors:{origin:'*'}});
io.on('connection',()=>io.emit('online',io.engine.clientsCount));io.engine.on('connection_error',()=>{});
let sl=slot();setInterval(()=>{if(slot()!==sl){sl=slot();io.emit('shop')}},1000);
srv.listen(process.env.PORT||3000,()=>console.log('ТЕЛЕФОНЫ: порт',process.env.PORT||3000));
