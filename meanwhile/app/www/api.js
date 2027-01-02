// Talks to the Meanwhile server. The preview on Claude has its own version of this file.
const api=(()=>{
let last=null,skew=0,photo=1600,sw=null,sub=null,state='none';
const lost=()=>{document.body.innerHTML='<main class="in" style="padding-top:18vh"><h1>Your link has changed</h1><p>Ask for your new personal link and open it once on this phone.</p></main>'};
async function call(p,o={}){const r=await fetch(p,{credentials:'same-origin',cache:'no-store',...o,headers:{'x-mw':'1',...o.headers}});if(r.status===401){lost();return new Promise(()=>{})}
 const d=await r.json();if(!r.ok)throw Object.assign(new Error(d.error),{user:d.user,code:d.code});if(d.now)skew=d.now-Date.now();return d}
const post=(p,v)=>call(p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(v)});
const send=async s=>/^data:/.test(s)?(await call('/api/photo',{method:'POST',headers:{'content-type':'image/jpeg'},body:await (b=>new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'image/jpeg'}))(s.split(',')[1])})).src:s;
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const alone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function look(){
 if(ios()&&!alone())return state='install';
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))return state='none';
 sw=await navigator.serviceWorker.register('/sw.js');navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go!=null){if(location.hash!==e.data.go)location.hash=e.data.go;document.dispatchEvent(new Event('mw-refresh'))}});
 if(Notification.permission==='denied')return state='blocked';
 sub=await sw.pushManager.getSubscription();if(sub&&Notification.permission==='granted'){post('/api/push',{sub:sub.toJSON()}).catch(()=>{});return state='on'}
 return state='ask'}
return{now:()=>Date.now()+skew,photo,maxBytes:9e5,
 art:(n,i)=>'d/'+n+'-'+i+'.svg',
 // the script for the iPhone widget, only useful on an iPhone
 widget:()=>ios()?call('/api/widget?base='+encodeURIComponent(location.origin)).then(d=>d.script):null,
 async load(){const d=await call('/api/view'+(last?'?rev='+encodeURIComponent(last.tag):''));if(!d.same)last=d;return last},
 async act(type,v){if(type==='photo')v={...v,selfie:await send(v.selfie),front:await send(v.front)};return last=await post('/api/act',{type,v})},
 // the phone's position, only when asked for in Settings
 locate:()=>new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lon:p.coords.longitude}),no,{enableHighAccuracy:false,timeout:2e4,maximumAge:6e5}):no(new Error('none'))),
 place:async p=>last=await post('/api/place',{at:p}),
 // at each start: the time zone follows the phone, and a shared position is refreshed if it is already allowed
 async follow(v){const w=v.where[v.me],tz=Intl.DateTimeFormat().resolvedOptions().timeZone,o={};if(tz&&tz!==w.tz)o.tz=tz;
  if(w.on&&Date.now()-w.at>108e5&&navigator.permissions){const s=await navigator.permissions.query({name:'geolocation'}).catch(()=>null);if(s&&s.state==='granted'){const c=await api.locate().catch(()=>null);if(c)o.at={lat:Math.round(c.lat*10)/10,lon:Math.round(c.lon*10)/10}}}
  return Object.keys(o).length?last=await post('/api/place',o):null},
 async start(cb){await cb();look().catch(()=>state='none').then(()=>document.dispatchEvent(new Event('mw-push')))},
 push:{state:()=>state,
  async on(){if(await Notification.requestPermission()!=='granted'){state=Notification.permission==='denied'?'blocked':'ask';return state}
   const{key}=await post('/api/push',{key:true}),k=bytes(key);await navigator.serviceWorker.ready;
   sub=await sw.pushManager.getSubscription();if(sub&&sub.options.applicationServerKey&&String(new Uint8Array(sub.options.applicationServerKey))!==String(k)){await sub.unsubscribe();sub=null}
   sub=sub||await sw.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});await post('/api/push',{sub:sub.toJSON(),hello:true});return state='on'},
  async off(){if(sub){await post('/api/push',{off:sub.endpoint});await sub.unsubscribe();sub=null}return state='ask'}}}})();
