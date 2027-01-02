'use strict';
// Le widget pour iPhone, affiché par l'appli Scriptable. Le serveur décrit l'image (décors, textes, couleurs) et le script ne fait que la dessiner :
// l'aspect peut donc changer ici sans toucher au téléphone.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const DIR=path.join(__dirname,'widget'),TONE=JSON.parse(fs.readFileSync(path.join(DIR,'colours.json'),'utf8')),SCRIPT=fs.readFileSync(path.join(DIR,'scriptable.js'),'utf8');
const PICS=new Set(fs.readdirSync(DIR).filter(f=>/^[ab]-\w+-[01]{2}\.png$/.test(f)));
const ver=crypto.createHash('sha1');for(const f of[...PICS].sort())ver.update(fs.readFileSync(path.join(DIR,f)));const V=ver.digest('hex').slice(0,8);
// la clé vient du lien personnel, sans permettre de le retrouver : un nouveau lien coupe aussi le widget
const key=link=>crypto.createHash('sha256').update('widget:'+link).digest('hex').slice(0,40);
const hours=(tz,t)=>{try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t).map(x=>[x.type,x.value]));return[+p.hour,p.minute]}catch{return null}};
// même règle que l'écran d'accueil de l'appli : lever et coucher du soleil si la météo est connue, sinon l'heure
function moment(p,t){const w=p.w,m=6e4,near=x=>x+Math.round((t-x)/864e5)*864e5;
 if(w&&w.rise&&w.set){const a=near(w.rise),b=near(w.set);return Math.abs(t-a)<40*m?'dawn':t>b-45*m&&t<b+40*m?'dusk':(a<b?t>a&&t<b:t>a||t<b)?'day':'night'}
 const h=p.tz&&hours(p.tz,t),x=h?h[0]+h[1]/60:12;return x<5?'night':x<6.5?'dawn':x<17.5?'day':x<19?'dusk':'night'}
// v : ce que la personne voit déjà dans l'appli. On n'en garde que les prénoms, les heures, la température, ce qui est fait et le nombre de jours
function sky(v,t){const draw=[],add=(text,x,y,w,size,color,align,bold)=>draw.push({text,x,y,w,h:Math.round(size*1.4),size,color,align,bold});
 const place=i=>(v.where||[])[i]||{},P=[0,1].map(i=>{const own=i===v.me,p=place(i),T=v.today;return{own,p,m:moment(p,t),done:['five','photo'].map(k=>own?!!T[k].mine:!!T[k].theirsIn)}});
 // le décor porte déjà ce qui reste à faire, ou « All done », et la pastille
 P.forEach(({m,done},i)=>draw.push({pic:`${'ab'[i]}-${m}-${+done[0]}${+done[1]}.png`,x:0,y:0,w:1014,h:474}));
 // la personne de gauche est calée à gauche, celle de droite dans le coin droit
 P.forEach(({own,p,m},i)=>{const c=TONE[m][i],x=i?586:48,a=i?'right':'left',label=(own?'You':v.names[i])+(p.w?`, ${p.w.t}°`:''),h=p.tz&&hours(p.tz,t);
  add(label,x,31,380,label.length>24?22:label.length>17?28:37,c,a,false);if(h)add(h[0]+':'+h[1],x,71,380,74,c,a,true)});
 const n=v.streak;add(n+(n===1?' day':' days'),426,n>99?401:398,156,n>99?28:33,'#ffffff','center',true);
 return{w:1014,h:474,draw,every:5}}
// un widget = un nom (case « Parameter » de Scriptable) et les tailles prévues. En ajouter un ici suffit : le script du téléphone ne change pas
const ALL={sky:{medium:sky}};
function picture(v,t,name,size){name=name||'sky';size=size||'medium';const W=Object.hasOwn(ALL,name)&&ALL[name];
 if(!W)return{say:`There is no widget called “${name}”. In Edit Widget, leave Parameter empty for your two skies.`};
 if(!Object.hasOwn(W,size))return{say:`This widget needs the ${Object.keys(W).join(' or ')} size.`};
 return{version:V,...W[size](v,t)}}
const script=(base,link)=>SCRIPT.replace('__BASE__',()=>base).replace('__KEY__',()=>key(link));
module.exports={key,picture,script,pic:f=>PICS.has(f)?fs.readFileSync(path.join(DIR,f)):null,moment};
