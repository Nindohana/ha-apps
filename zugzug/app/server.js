'use strict';
// Serveur de Zugzug : garde les tâches, lance les rappels, parle à Home Assistant.
const http=require('http'),fs=require('fs'),path=require('path'),L=require('./www/logic.js');
const DATA=process.env.TACHES_DATA||'/data',PORT=+(process.env.TACHES_PORT||8099),TOKEN=process.env.SUPERVISOR_TOKEN||'';
const WS=process.env.TACHES_WS||'ws://supervisor/core/websocket',SUP=process.env.TACHES_SUP||'http://supervisor';
const TICK=+(process.env.TACHES_TICK||15e3),ALLOW=(process.env.TACHES_ALLOW||'172.30.32.2').split(',');
const FILE=path.join(DATA,'taches.json'),WWW=path.join(__dirname,'www');
const log=(...a)=>console.log(new Date().toLocaleString('sv'),...a);

/* ---------- données ---------- */
const DATE=/^\d{4}-\d\d-\d\d$/,HEURE=/^([01]\d|2[0-3]):[0-5]\d$/,ID=/^[a-z0-9]{1,40}$/;
const str=(v,n)=>String(v??'').trim().slice(0,n);
const date=v=>DATE.test(v)&&!isNaN(L.P(v))&&L.K(L.P(v))===v?v:null;
// ne garde que des champs connus et valides
function clean(v){
 const name=str(v.name,80),due=date(v.due);if(!name||!due)return null;
 const unit=['once','day','week','month','year'].includes(v.unit)?v.unit:'once',next=date(v.next)||due;
 return{name,due,next,unit,room:str(v.room,30),note:str(v.note,500),every:Math.min(99,Math.max(1,parseInt(v.every)||1)),
  mode:v.mode==='done'?'done':'date',days:Array.isArray(v.days)?[...new Set(v.days.filter(d=>Number.isInteger(d)&&d>=0&&d<7))].sort():[],
  dom:Math.min(31,Math.max(1,parseInt(v.dom)||L.P(next).getDate())),heure:HEURE.test(v.heure)?v.heure:'',
  history:Array.isArray(v.history)?v.history.filter(date).slice(0,24):[],paused:!!v.paused,done:!!v.done,
  created:date(v.created)||L.K(new Date()),snooze:Number(v.snooze)||0}}
let T=new Map();
function save(){const o=JSON.stringify({version:1,tasks:Object.fromEntries(T)},null,1),tmp=FILE+'.tmp';
 fs.writeFileSync(tmp,o);fs.renameSync(tmp,FILE)}
function load(){
 if(!fs.existsSync(FILE)){save();return log('Premier démarrage, liste vide')}
 // un fichier illisible arrête le démarrage : mieux vaut ça qu'écraser les tâches
 const o=JSON.parse(fs.readFileSync(FILE,'utf8'));
 for(const[id,v]of Object.entries(o.tasks)){const c=ID.test(id)&&clean(v);if(c)T.set(id,{...c,rev:v.rev||1,rappel:v.rappel||'',attente:!!v.attente,relance:v.relance||0})}
 log(T.size+' tâche(s) chargée(s)')}

/* ---------- rappels ---------- */
// date du dernier rappel qui aurait dû partir pour cette tâche
function slot(t,now){const d=new Date(now),k=L.K(d),h=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');return h>=t.heure?k:L.addD(k,-1)}
const vivante=(t,now)=>!t.done&&!t.paused&&t.due<=L.K(new Date(now));
// après un changement de date ou d'heure : plus rien en attente, prochain rappel à la prochaine heure prévue
function rearme(t,now){t.attente=false;t.relance=0;t.rappel=slot({heure:t.heure||'00:00'},now)}
function change(id,patch){const t=T.get(id),now=Date.now();Object.assign(t,patch);t.rev++;rearme(t,now);save();emit('zugzug_traitee',{id,nom:t.name});return t}
function rappel(id,t){const d=L.K(new Date()),r=Math.max(0,L.diff(d,t.due));
 return emit('zugzug_rappel',{id,nom:t.name,piece:t.room,note:t.note,echeance:t.due,retard:r,lien:lien})}
let essai=0;
function tick(){const now=Date.now();let sale=false;
 // une tâche en attente n'a pas encore été notifiée (plage silencieuse, absence, HA arrêté) : on la repropose
 const repropose=now-essai>36e5;if(repropose)essai=now;
 for(const[id,t]of T){if(!vivante(t,now)){continue}
  let go=false;
  if(t.snooze){if(t.snooze>now)continue;t.snooze=0;t.rev++;go=true}
  if(t.heure){const s=slot(t,now);if(s>=t.due&&t.rappel<s){t.rappel=s;go=true}}
  if(t.relance&&t.relance<=now){t.relance=0;go=true}
  if(go){t.attente=true;sale=true;log('Rappel :',t.name)}
  if(go||(t.attente&&repropose))rappel(id,t)}
 if(sale)save()}
const relancerAttente=()=>{for(const[id,t]of T)if(t.attente&&vivante(t,Date.now())&&!(t.snooze>Date.now()))rappel(id,t)};

function commande(e){const now=Date.now(),t=T.get(e.id);
 if(e.commande==='rappeler')return relancerAttente();
 if(!t)return;
 if(e.commande==='notifiee'){if(!t.attente)return;t.attente=false;const m=Number(e.relance_minutes)||0;t.relance=m>0?now+m*6e4:0;save();return}
 if(['fait','demain','1h'].includes(e.commande)){
  // un vieux bouton, ou deux automatisations qui répondent : la tâche est déjà traitée
  if(!vivante(t,now))return log('Ignoré, déjà traitée :',t.name);
  change(e.id,L.act(t,e.commande,now));log(e.commande+' (notification) :',t.name)}}

/* ---------- Home Assistant ---------- */
let ws=null,ok=false,n=0,lien='',zone='';
function send(o){if(ws&&ws.readyState===1){ws.send(JSON.stringify({id:++n,...o}));return n}return 0}
function emit(type,data){if(!ok)return false;return!!send({type:'fire_event',event_type:type,event_data:data})}
async function adresse(version){const[y,m]=version.split('.').map(Number);
 try{const r=await fetch(SUP+'/addons/self/info',{headers:{Authorization:'Bearer '+TOKEN}}),s=(await r.json()).data.slug;
  lien=(y>2026||(y===2026&&m>=2)?'/app/':'/hassio/ingress/')+s}catch(e){lien='';log('Adresse de l\'add-on introuvable, la notification ouvrira HA :',e.message)}}
let delai=2e3;
function connect(){let mort=false,vu=Date.now(),idConf=0;const w=ws=new WebSocket(WS);
 const fin=()=>{if(mort)return;mort=true;clearInterval(ping);if(ok)log('Connexion à Home Assistant perdue');ok=false;setTimeout(connect,delai);delai=Math.min(delai*2,6e4);try{w.close()}catch{}};
 const ping=setInterval(()=>{if(Date.now()-vu>9e4)return fin();if(ok)send({type:'ping'})},3e4);
 w.onclose=w.onerror=fin;
 w.onmessage=async m=>{vu=Date.now();let d;try{d=JSON.parse(m.data)}catch{return}
  if(d.type==='auth_required')w.send(JSON.stringify({type:'auth',access_token:TOKEN}));
  else if(d.type==='auth_invalid'){log('Jeton refusé par Home Assistant');fin()}
  else if(d.type==='auth_ok'){idConf=send({type:'get_config'});send({type:'subscribe_events',event_type:'zugzug_commande'})}
  else if(d.type==='result'&&d.id===idConf&&d.success){
   if(d.result.time_zone!==zone){zone=d.result.time_zone;process.env.TZ=zone;log('Fuseau horaire :',zone)}
   await adresse(d.result.version);if(mort)return;ok=true;delai=2e3;log('Connecté à Home Assistant',d.result.version,lien);
   setTimeout(relancerAttente,+(process.env.TACHES_REPRISE||6e4))} // laisse aux automatisations le temps de démarrer
  else if(d.type==='result'&&!d.success)log('Refusé par Home Assistant :',d.error&&d.error.message);
  else if(d.type==='event')try{commande(d.event.data||{})}catch(e){log('Commande en erreur :',e.message)}}}

/* ---------- page et API ---------- */
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
const publique=([id,{attente,relance,rappel,...t}])=>({id,...t});
const body=(q,max=2e4)=>new Promise((y,x)=>{let s='';q.on('data',c=>{s+=c;if(s.length>max){x(new Error('trop long'));q.destroy()}});q.on('end',()=>{try{y(JSON.parse(s||'{}'))}catch(e){x(e)}});q.on('error',x)});
const srv=http.createServer(async(q,r)=>{
 const ip=(q.socket.remoteAddress||'').replace('::ffff:','');if(!ALLOW.includes(ip)){r.writeHead(403);return r.end()}
 const j=(c,o)=>{r.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});r.end(JSON.stringify(o))};
 try{const p=new URL(q.url,'http://x').pathname.replace(/^\/+/,'/');
  if(p==='/api/taches'&&q.method==='GET')return j(200,{connecte:ok,tasks:[...T].map(publique)});
  if(p==='/api/export'&&q.method==='GET'){r.writeHead(200,{'content-type':'application/json; charset=utf-8','content-disposition':'attachment; filename="zugzug-taches.json"','cache-control':'no-store'});
   return r.end(JSON.stringify({version:1,tasks:Object.fromEntries([...T].map(([id,{attente,relance,rappel,rev,...t}])=>[id,t]))},null,1))}
  // ajoute les tâches du fichier ; une tâche de même identifiant est remplacée, aucune n'est supprimée
  if(p==='/api/import'&&q.method==='POST'){const v=await body(q,5e6),l=Object.entries((v&&v.tasks)||{}).map(([id,t])=>[id,ID.test(id)&&t&&clean(t)]);
   if(!l.length||l.some(x=>!x[1]))return j(400,{erreur:'fichier invalide'});
   for(const[id,c]of l){const old=T.get(id),t={...c,rappel:'',attente:false,relance:0,rev:(old?old.rev:0)+1};rearme(t,Date.now());T.set(id,t)}
   save();log(l.length+' tâche(s) importée(s)');return j(200,{importees:l.length})}
  const m=p.match(/^\/api\/taches\/([a-z0-9]{1,40})$/);
  if(m){const id=m[1],old=T.get(id);
   if(q.method==='PUT'){const v=await body(q);
    // rev : évite d'écraser un changement fait entre-temps depuis la notification
    if((old?old.rev:0)!==(Number(v.rev)||0))return j(409,{erreur:'modifiée ailleurs'});
    const c=clean(v);if(!c)return j(400,{erreur:'nom ou date invalide'});
    const now=Date.now(),t={rappel:'',attente:false,relance:0,...old,...c,rev:(old?old.rev:0)+1};
    if(!old||['due','heure','paused','done','snooze'].some(k=>old[k]!==c[k])){rearme(t,now);if(old)emit('zugzug_traitee',{id,nom:t.name})}
    T.set(id,t);save();return j(200,publique([id,t]))}
   if(q.method==='DELETE'){if(old){T.delete(id);save();emit('zugzug_traitee',{id,nom:old.name})}return j(200,{})}}
  if(q.method==='GET'){const f=path.join(WWW,p==='/'?'index.html':path.basename(p));
   if(fs.existsSync(f)&&fs.statSync(f).isFile()){r.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});return r.end(fs.readFileSync(f))}}
  j(404,{erreur:'introuvable'})}catch(e){log('Erreur :',e.message);if(!r.headersSent)j(500,{erreur:'non enregistré'})}});

load();srv.listen(PORT,()=>log('Page prête sur le port',PORT));connect();
// les rappels attendent la première connexion, pour connaître le fuseau horaire
setInterval(()=>{if(ok)try{tick()}catch(e){log('Rappels en erreur :',e.message)}},TICK);
for(const s of['SIGTERM','SIGINT'])process.on(s,()=>process.exit(0));
