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
function picture(v,t){const pics=[],text=[],add=(s,x,y,size,c,w='semibold',a='left',wide=0)=>text.push({s,x,y,size,c,w,a,wide});
 const place=i=>(v.where||[])[i]||{};
 for(const i of[0,1]){const own=i===v.me,p=place(i),m=moment(p,t),c=TONE[m][i],x=i?606:48,T=v.today,done=['five','photo'].map(k=>own?!!T[k].mine:T[k].theirsIn);
  pics.push(`${'ab'[i]}-${m}-${+done[0]}${+done[1]}.png`);
  const label=(own?'You':v.names[i])+(p.w?`, ${p.w.t}°`:''),h=p.tz&&hours(p.tz,t);add(label,x,30,label.length>15?28:37,c);if(h)add(h[0]+':'+h[1],x,72,69,c,'bold');
  // en bas, à droite de chaque coche déjà dessinée dans le décor
  ['Questions','Photo'].forEach((s,k)=>add(done[k]?s:s+' to do',x+60,323+k*63,36,done[k]?'#ffe9e6':'#ffd98a',done[k]?'semibold':'bold'))}
 const n=v.streak;add(String(n),427,n>99?252:245,n>99?44:57,'#ffffff','bold','center',151);add(n===1?'day':'days',427,303,27,'#ffffff','semibold','center',151);
 return{v:V,w:1014,h:474,pics,text,every:5}}
const script=(base,link)=>SCRIPT.replace('__BASE__',()=>base).replace('__KEY__',()=>key(link));
module.exports={key,picture,script,pic:f=>PICS.has(f)?fs.readFileSync(path.join(DIR,f)):null,moment};
