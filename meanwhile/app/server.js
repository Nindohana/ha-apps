'use strict';
// Serveur de Meanwhile. Deux portes séparées :
//   8100 : l'appli, ouverte sur internet derrière le reverse proxy, chacun entre avec son lien personnel
//   8099 : les réglages, visibles seulement dans Home Assistant
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');
const Core=require('./core.js'),Bank=require('./bank.js'),Push=require('./push.js'),Widget=require('./widget.js');
const env=process.env,DATA=env.MW_DATA||'/data',PORT=+(env.MW_PORT||8100),ADMIN=+(env.MW_ADMIN||8099);
const ALLOW=(env.MW_ALLOW||'172.30.32.2').split(','),TEST=!!env.MW_TEST;
const STATE=path.join(DATA,'meanwhile.json'),CONF=path.join(DATA,'settings.json'),PHOTOS=path.join(DATA,'photos'),WWW=path.join(__dirname,'www');
const log=(...a)=>console.log(new Date().toLocaleString('sv'),...a);
const secret=()=>crypto.randomBytes(24).toString('hex');

/* ---------- données ---------- */
fs.mkdirSync(PHOTOS,{recursive:true});
// un fichier illisible arrête le démarrage : mieux vaut ça qu'écraser les réponses
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
function write(f,o){const t=f+'.tmp',h=fs.openSync(t,'w',0o600);try{fs.writeFileSync(h,JSON.stringify(o));fs.fsyncSync(h)}finally{fs.closeSync(h)}fs.renameSync(t,f)}
const conf={url:'',hour:6,links:[secret(),secret()],vapid:Push.newKeys(),subs:[[],[]],where:[{},{}],...read(CONF)};
const saveConf=()=>write(CONF,conf);saveConf();
// décalage du début de journée par rapport à minuit UTC, dans le fuseau horaire de Home Assistant
const ZONE=Intl.DateTimeFormat().resolvedOptions().timeZone;
const shift=()=>{const v=conf.hour*36e5+new Date(now()).getTimezoneOffset()*6e4;return((v%Core.DAY)+Core.DAY)%Core.DAY};
const now=()=>Date.now()+(TEST?(+env.MW_SKIP||0)+(global.skip||0):0);
let S=read(STATE)||Core.fresh(['Person 1','Person 2'],Core.dayOf(now(),shift())),dirty=!fs.existsSync(STATE);
const save=()=>{write(STATE,S);dirty=false};if(dirty)save();
Core.setWords(fs.readFileSync(path.join(__dirname,'words.txt'),'utf8').split('\n'));
// tant que personne n'a répondu, le premier jour reste aujourd'hui
function settle(){if(!Object.keys(S.days).length&&!Object.keys(S.own).length)S.start=Core.dayOf(now(),shift())}
function view(me){settle();const r=S.rev,v=Core.view(S,me,now(),shift());if(S.rev!==r){save();v.rev=S.rev}
 v.where=conf.where.map((p,i)=>place(p,i,i===me));v.tag=v.rev+'.'+v.today.d+'.'+stamp;return{...v,now:now()}}

/* ---------- heure et météo de chacun ---------- */
// La position reste ici, arrondie à une dizaine de kilomètres. L'autre personne ne reçoit que l'heure et le temps qu'il fait.
const METEO=env.MW_METEO||'https://api.open-meteo.com/v1/forecast',sky=[null,null];let stamp=0;
const kind=c=>c<2?'clear':c===2?'clouds':c===3?'overcast':c<50?'fog':c>=95?'storm':(c>=71&&c<78)||c===85||c===86?'snow':'rain';
const located=p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon);
async function meteo(i,force){const p=conf.where[i],t=Date.now();if(!located(p))return;const k=p.lat+','+p.lon,s=sky[i]&&sky[i].k===k?sky[i]:(sky[i]={k,ok:0,next:0,w:null});
 if(!force&&t<s.next)return;s.next=t+3e5; // après un échec, nouvel essai cinq minutes plus tard
 try{const r=await fetch(`${METEO}?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code&daily=sunrise,sunset&forecast_days=1&timezone=auto&timeformat=unixtime`,{signal:AbortSignal.timeout(8e3)});
  if(!r.ok)throw new Error('code '+r.status);const o=await r.json(),T=o.current.temperature_2m,c=o.current.weather_code;if(!Number.isFinite(T)||!Number.isInteger(c))throw new Error('réponse inattendue');
  const w={t:Math.round(T),c:kind(c),rise:o.daily.sunrise[0]*1e3||null,set:o.daily.sunset[0]*1e3||null};if(sky[i]!==s)return;
  if(JSON.stringify(w)!==JSON.stringify(s.w))stamp++;s.w=w;s.ok=t;s.next=t+18e5}catch(e){log('Météo indisponible :',e.message);if(s.w&&t-s.ok>108e5){s.w=null;stamp++}}}
function place(p,i,own){if(located(p))meteo(i);const s=sky[i],o={tz:p.tz||null,on:located(p),w:located(p)&&s&&s.k===p.lat+','+p.lon?s.w:null};if(located(p))o.south=p.lat<0;if(own&&p.at)o.at=p.at;return o}
const zone=z=>{try{return typeof z==='string'&&z.length<60&&new Intl.DateTimeFormat('en',{timeZone:z}).resolvedOptions().timeZone?z:null}catch{return null}};

/* ---------- photos ---------- */
const PIC=/^p\/([a-f0-9]{32})\.jpg$/,waiting=new Map(); // photos reçues, pas encore scellées
const file=id=>path.join(PHOTOS,id+'.jpg');
function photoOwner(id){const u='p/'+id+'.jpg';for(const d in S.days){const p=S.days[d].photo;for(const i of[0,1])if(p[i]&&(p[i].selfie===u||p[i].front===u))return{i,open:!!(p[0]&&p[1])}}return null}
function mayDelete(id){try{if(!photoOwner(id))fs.unlinkSync(file(id))}catch{}waiting.delete(id)}
function sweep(){for(const f of fs.readdirSync(PHOTOS)){const id=f.slice(0,32);if(!waiting.has(id)&&!photoOwner(id)&&Date.now()-fs.statSync(path.join(PHOTOS,f)).mtimeMs>864e5)mayDelete(id)}
 for(const[id,w]of waiting)if(Date.now()-w.t>864e5)mayDelete(id)}
sweep();setInterval(sweep,36e5).unref();

/* ---------- notifications ---------- */
async function notify(who,body,tab='today',tag=tab){let gone=false,sent=0;
 for(const s of[...conf.subs[who]]){try{const c=await Push.send(s,{title:'Meanwhile',body,tag,url:'./#'+tab},conf.vapid,conf.url||'https://github.com/Nindohana/ha-apps');
  if(c===404||c===410){conf.subs[who]=conf.subs[who].filter(x=>x!==s);gone=true}else if(c<300)sent++;else log('Notification refusée, code',c)}catch(e){log('Notification non envoyée :',e.message)}}
 if(gone)saveConf();return sent}
const GAME={draw:'the drawings',half:'Two halves',dig:'Dig',word:'the secret word',groups:'the four groups',mini:'the mini crossword',letters:'the seven letters',sudoku:'the sudoku'};
// prévient l'autre personne, sans jamais donner une réponse ; a et b : ce qu'elle voyait avant et après
function news(me,type,v,a,b){const n=S.names[me],you=1-me;
 if(type==='five'||type==='photo'){const what=type==='five'?'the five questions':'a photo',mine=(v.d===b.today.d?b.today:b.journal.find(x=>x.d===v.d)||{})[type]||{};
  return notify(you,mine.open?`${n} sent ${what} too. Both sides are open.`:type==='five'?`${n} has answered the five questions. Your turn.`:`${n} has sent today's photo. Your turn.`,v.d===b.today.d&&b.today.n<4?'today':'journal',type)}
 if(type==='heart'){const p=S.days[v.d],h=p[v.k==='p'?'photo':'five'][you].h;if(h.includes(v.k))return notify(you,v.k==='p'?`${n} loved your photo.`:`${n} loved your answer.`,v.d===b.today.d&&b.today.n<4?'today':'journal','heart');return}
 if(type==='note'){const t=b.note.theirs;if(t&&t!==a.note.theirs)return notify(you,`${n} left you a note.`,'today','note');return}
 if(type==='quiz'){const p=Core.packs[v.id];return notify(you,b.quiz[v.id].open?`${n} has played “${p.title}” too. See how you match.`:`${n} played the quiz “${p.title}”. Your turn.`,'quizzes','quiz-'+v.id)}
 if(type==='draw'){const s=b.play.draw.step;return notify(you,v.k==='start'?(s?`${n} has started a drawing for you to finish.`:`${n} has started a drawing. Start yours to see it.`):s===2?'Both drawings are finished. Come and see them.':`${n} has finished your drawing. Finish the other one to see it.`,'games','game-draw')}
 if(type==='half'){const x=a.play.half,y=b.play.half;if(y.done)return notify(you,`Solved together: “${y.world}”.`,'games','game-half');if(y.turn&&!x.turn)return notify(you,`${n} has moved Two halves forward. Your clues can help now.`,'games','game-half');return}
 if(GAME[type]&&b.play[type].theirsDone&&!a.play[type].theirsDone)return notify(you,b.play[type].done?`${n} has finished ${GAME[type]} too. Compare your results.`:`${n} has finished ${GAME[type]}. Your turn.`,'games','game-'+type)}

/* ---------- réponses HTTP ---------- */
const HEAD={'x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-robots-tag':'noindex, nofollow','x-frame-options':'DENY',
 'content-security-policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.png':'image/png'};
function out(q,r,code,type,body,more={}){let b=Buffer.from(body);const h={...HEAD,'content-type':type,'cache-control':'no-store',...more};
 if(b.length>1200&&/text|json|svg/.test(type)){h.vary='accept-encoding';if(/\bgzip\b/.test(q.headers['accept-encoding']||'')){b=zlib.gzipSync(b);h['content-encoding']='gzip'}}
 h['content-length']=b.length;r.writeHead(code,h);r.end(q.method==='HEAD'?undefined:b)}
const json=(q,r,c,o)=>out(q,r,c,'application/json; charset=utf-8',JSON.stringify(o));
const body=(q,max)=>new Promise((ok,no)=>{const l=[];let n=0;q.on('data',c=>{n+=c.length;if(n>max){no(Object.assign(new Error('trop gros'),{status:413}));q.destroy()}else l.push(c)});q.on('end',()=>ok(Buffer.concat(l)));q.on('error',no)});
const parse=async(q,max=1e5)=>{try{return JSON.parse((await body(q,max)).toString()||'{}')||{}}catch(e){if(!e.status)e.status=400;throw e}};
const same=(a,b)=>{const x=crypto.createHash('sha256').update(String(a)).digest(),y=crypto.createHash('sha256').update(String(b)).digest();return crypto.timingSafeEqual(x,y)};
const whoIs=t=>t?conf.links.findIndex(l=>same(l,t)):-1;
const cookie=q=>((q.headers.cookie||'').match(/(?:^|;\s*)mw=([\w-]+)/)||[])[1];
const door=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Private</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;background:#5a1238;color:#ffe9e6;font:18px/1.5 system-ui,sans-serif;text-align:center}h1{font-size:28px;margin:0 0 8px}p{margin:0;max-width:34ch}</style></head><body><h1>This place is private</h1><p>Open it with your personal link. If your link has stopped working, ask for a new one.</p></body></html>`;

/* ---------- l'appli (port 8100) ---------- */
const PUBLIC=new Set(['app.js','games.js','scenes.js','api.js','sw.js','figtree.woff2','young-serif.woff2','clock-bebas.woff2','icon-192.png','icon-512.png','icon-mask.png','icon-apple.png','badge.png']);
const page=fs.readFileSync(path.join(WWW,'index.html'),'utf8');
const app=http.createServer(async(q,r)=>{try{
 const u=new URL(q.url,'http://x'),p=u.pathname,get=q.method==='GET'||q.method==='HEAD';
 if(p==='/health')return json(q,r,200,{ok:true});
 if(p==='/robots.txt')return out(q,r,200,'text/plain','User-agent: *\nDisallow: /\n');
 // le lien personnel : il reconnaît la personne et pose un cookie, valable aussi dans l'appli installée
 let m=p.match(/^\/i\/([\w-]{20,64})$/);
 if(m&&get){if(whoIs(m[1])<0)return out(q,r,404,TYPES['.html'],door);
  const https=(q.headers['x-forwarded-proto']||'').split(',')[0].trim()==='https';
  r.writeHead(302,{...HEAD,'cache-control':'no-store',location:'/','set-cookie':`mw=${m[1]}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${https?'; Secure':''}`});return r.end()}
 // les fichiers de l'appli ne contiennent rien de personnel
 const f=p.slice(1);
 if(get&&PUBLIC.has(f)){const b=fs.readFileSync(path.join(WWW,f)),tag='"'+crypto.createHash('sha1').update(b).digest('base64url')+'"',c={etag:tag,'cache-control':'no-cache'};
  if(q.headers['if-none-match']===tag){r.writeHead(304,{...HEAD,...c});return r.end()}return out(q,r,200,TYPES[path.extname(f)],b,c)}
 if(get&&f==='bank.js')return out(q,r,200,TYPES['.js'],'const Bank='+JSON.stringify({themes:Bank.themes}),{'cache-control':'no-cache'});
 // le widget pour iPhone : des décors sans rien de personnel, et un accès en lecture seule, avec sa propre clé
 if(get&&(m=p.match(/^\/w\/([a-z-]{3,30}\.png)$/))){const b=Widget.pic(m[1]);return b?out(q,r,200,'image/png',b,{'cache-control':'public, max-age=86400'}):json(q,r,404,{error:'none'})}
 if(get&&(m=p.match(/^\/w\/([a-f0-9]{40})\.json$/))){const i=conf.links.findIndex(l=>same(Widget.key(l),m[1]));const g=k=>(u.searchParams.get(k)||'').replace(/[^a-z0-9-]/gi,'').slice(0,20);
  // un script copié avant la 1.3.1 ne sait pas dessiner ceci : il affiche alors qu'il faut le copier à nouveau
  if(i<0||g('v')!=='2')return json(q,r,404,{error:'link'});await Promise.all([meteo(0),meteo(1)]);return json(q,r,200,Widget.picture(view(i),now(),g('name'),g('size')))}
 const t=cookie(q),me=whoIs(t);
 if(me<0)return p.startsWith('/api/')?json(q,r,401,{error:'link'}):out(q,r,p==='/'?401:404,TYPES['.html'],door);
 if(get&&p==='/')return out(q,r,200,TYPES['.html'],page);
 // l'appli installée repart du lien personnel, car un iPhone ne lui transmet pas le cookie de Safari
 if(get&&p==='/manifest.webmanifest')return out(q,r,200,'application/manifest+json; charset=utf-8',JSON.stringify({id:'/',name:'Meanwhile',short_name:'Meanwhile',start_url:'/i/'+t,scope:'/',display:'standalone',background_color:'#ff9a86',theme_color:'#ff9a86',lang:'en',
  icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png'},{src:'/icon-512.png',sizes:'512x512',type:'image/png'},{src:'/icon-mask.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}));
 m=p.match(/^\/p\/([a-f0-9]{32})\.jpg$/);
 if(m&&get){const o=photoOwner(m[1]);if(!o||(o.i!==me&&!o.open)||!fs.existsSync(file(m[1])))return json(q,r,404,{error:'none'});
  return out(q,r,200,'image/jpeg',fs.readFileSync(file(m[1])),{'cache-control':'private, max-age=31536000, immutable'})}
 // un dessin n'existe ici que lorsque les deux personnes l'ont terminé
 m=p.match(/^\/d\/(\d{1,6})-([01])\.svg$/);
 if(m&&get){const s=Core.art(S,+m[1],+m[2]);return s?out(q,r,200,'image/svg+xml',s,{'cache-control':'private, max-age=86400'}):json(q,r,404,{error:'none'})}
 if(p==='/api/widget'&&get&&q.headers['x-mw']==='1'){const b=u.searchParams.get('base')||'';if(!/^https?:\/\/[\w.:-]{1,200}$/.test(b))return json(q,r,400,{error:'base'});return json(q,r,200,{script:Widget.script(b,conf.links[me])})}
 if(p==='/api/view'&&get){const v=view(me);return json(q,r,200,u.searchParams.get('rev')===v.tag?{same:true,now:v.now}:v)}
 // l'en-tête x-mw ne peut pas être envoyé par un autre site
 if(q.method!=='POST'||q.headers['x-mw']!=='1')return json(q,r,404,{error:'none'});
 if(p==='/api/photo'){const b=await body(q,4e6);if(b.length<100||b[0]!==0xff||b[1]!==0xd8||b[2]!==0xff)return json(q,r,400,{user:true,error:'This picture cannot be read.'});
  if([...waiting.values()].filter(w=>w.me===me).length>=12)mayDelete([...waiting].find(([,w])=>w.me===me)[0]);
  const id=crypto.randomBytes(16).toString('hex');fs.writeFileSync(file(id),b,{mode:0o600});waiting.set(id,{me,t:Date.now()});return json(q,r,200,{src:'p/'+id+'.jpg'})}
 if(p==='/api/act'){const{type,v}=await parse(q,3e5);let ids=[];
  if(type==='photo'){ids=[v&&v.selfie,v&&v.front].map(x=>(PIC.exec(x)||[])[1]);
   if(ids[0]===ids[1]||ids.some(i=>!i||!waiting.has(i)||waiting.get(i).me!==me))return json(q,r,409,{user:true,error:'The photo was not saved. Try again.'})}
  settle();const you=1-me,before=GAME[type]||type==='note'?Core.view(S,you,now(),shift()):null,copy=JSON.stringify(S);
  try{Core.act(S,me,String(type),v,now(),shift());save()}catch(e){S=JSON.parse(copy);if(e.user)return json(q,r,422,{user:true,code:e.code,error:e.message});throw e}
  ids.forEach(i=>waiting.delete(i));json(q,r,200,view(me));
  Promise.resolve(news(me,type,v||{},before,Core.view(S,you,now(),shift()))).catch(e=>log('Notification en erreur :',e.message));return}
 // le fuseau suit le téléphone ; la position n'est enregistrée que si la personne la donne, et effacée quand elle le demande
 if(p==='/api/place'){const v=await parse(q),w={...conf.where[me]};if(v.tz!==undefined){const z=zone(v.tz);if(!z)return json(q,r,400,{error:'zone'});w.tz=z}
  if(v.at===null){delete w.lat;delete w.lon;delete w.at;sky[me]=null}
  else if(v.at){const a=Number(v.at.lat),b=Number(v.at.lon);if(!(Math.abs(a)<=90&&Math.abs(b)<=180))return json(q,r,400,{error:'position'});w.lat=Math.round(a*10)/10;w.lon=Math.round(b*10)/10;w.at=Date.now()}
  conf.where[me]=w;stamp++;saveConf();if(v.at)await meteo(me,true);return json(q,r,200,view(me))}
 if(p==='/api/push'){const v=await parse(q);if(v.key)return json(q,r,200,{key:conf.vapid.pub});
  if(v.off){conf.subs=conf.subs.map(l=>l.filter(s=>s.endpoint!==v.off));saveConf();return json(q,r,200,{})}
  if(!Push.valid(v.sub||{},TEST))return json(q,r,400,{error:'subscription'});
  const s={endpoint:v.sub.endpoint,keys:{p256dh:v.sub.keys.p256dh,auth:v.sub.keys.auth}},known=conf.subs[me].some(x=>x.endpoint===s.endpoint&&x.keys.auth===s.keys.auth);
  if(!known){conf.subs=conf.subs.map(l=>l.filter(x=>x.endpoint!==s.endpoint));conf.subs[me]=[...conf.subs[me],s].slice(-6);saveConf()}
  if(v.hello)notify(me,`You will know when ${S.names[1-me]} has answered.`,'today','hello');return json(q,r,200,{})}
 json(q,r,404,{error:'none'})}catch(e){if(!e.status)log('Erreur :',e.message);if(!r.headersSent)try{json(q,r,e.status||500,{error:'error'})}catch{}}});
app.requestTimeout=12e4;app.headersTimeout=2e4;

/* ---------- les réglages (port 8099, ingress) ---------- */
const admin=http.createServer(async(q,r)=>{try{
 const ip=(q.socket.remoteAddress||'').replace('::ffff:','');if(!ALLOW.includes(ip)){r.writeHead(403);return r.end()}
 const p=new URL(q.url,'http://x').pathname.replace(/^\/+/,'/'),send=(c,t,b)=>{r.writeHead(c,{'content-type':t,'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});r.end(b)};
 const info=()=>send(200,'application/json; charset=utf-8',JSON.stringify({names:S.names,url:conf.url,hour:conf.hour,zone:ZONE,next:Core.startOf(Core.dayOf(now(),shift())+1,shift()),links:conf.links,devices:conf.subs.map(l=>l.length),days:Object.keys(S.days).length,photos:fs.readdirSync(PHOTOS).length}));
 if(q.method==='GET'&&p==='/')return send(200,TYPES['.html'],fs.readFileSync(path.join(__dirname,'admin.html')));
 if(q.method==='GET'&&p==='/data')return info();
 if(q.method==='POST'&&q.headers['x-mw']==='1'){const v=await parse(q);
  if(p==='/save'){let url='';if(String(v.url||'').trim()){try{const u=new URL(/^https?:\/\//.test(v.url.trim())?v.url.trim():'https://'+v.url.trim());if(u.protocol!=='https:')throw 0;url=u.origin}catch{return send(400,'application/json',JSON.stringify({error:"L'adresse doit commencer par https://"}))}}
   const h=Number(v.hour);if(!Number.isInteger(h)||h<0||h>23)return send(400,'application/json',JSON.stringify({error:'Heure invalide.'}));
   try{if(v.names.join()!==S.names.join()){Core.act(S,0,'names',{names:v.names},now(),shift());save()}}catch{return send(400,'application/json',JSON.stringify({error:'Il faut les deux prénoms.'}))}
   conf.url=url;conf.hour=h;saveConf();return info()}
  if(p==='/link'&&[0,1].includes(v.i)){conf.links[v.i]=secret();conf.subs[v.i]=[];conf.where[v.i]={};sky[v.i]=null;stamp++;saveConf();log('Nouveau lien pour',S.names[v.i]);return info()}
  if(p==='/test'&&[0,1].includes(v.i))return send(200,'application/json',JSON.stringify({sent:await notify(v.i,'This is a test. It works!','today','test')}))}
 send(404,'text/plain','')}catch(e){log('Réglages en erreur :',e.message);if(!r.headersSent){r.writeHead(e.status||500);r.end()}}});

app.listen(PORT,()=>log(`Appli prête sur le port ${PORT}`));admin.listen(ADMIN,()=>log(`Réglages prêts. Nouveau jour à ${conf.hour} h, fuseau ${ZONE}`));
if(!conf.url)log("Ouvre Meanwhile dans la barre latérale pour indiquer l'adresse et récupérer les deux liens.");
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(0));
if(TEST)process.on('message',m=>{global.skip=(global.skip||0)+m;process.send('ok')});
