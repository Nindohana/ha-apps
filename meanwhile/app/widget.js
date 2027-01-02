'use strict';
// Le widget pour iPhone, affiché par l'appli Scriptable. Le serveur décrit l'image (décors, textes, couleurs) et le script ne fait que la dessiner :
// l'aspect peut donc changer ici sans toucher au téléphone.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const DIR=path.join(__dirname,'widget'),LOOK=JSON.parse(fs.readFileSync(path.join(DIR,'look.json'),'utf8')),SCRIPT=fs.readFileSync(path.join(DIR,'scriptable.js'),'utf8');
const PICS=new Set(fs.readdirSync(DIR).filter(f=>/^[a-z-]+\.png$/.test(f)));
const ver=crypto.createHash('sha1');for(const f of[...PICS].sort())ver.update(fs.readFileSync(path.join(DIR,f)));const V=ver.digest('hex').slice(0,8);
// la clé vient du lien personnel, sans permettre de le retrouver : un nouveau lien coupe aussi le widget
const key=link=>crypto.createHash('sha256').update('widget:'+link).digest('hex').slice(0,40);
const hours=(tz,t)=>{try{const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t).map(x=>[x.type,x.value]));return[+p.hour,p.minute]}catch{return null}};
// même règle que l'écran d'accueil de l'appli : lever et coucher du soleil si la météo est connue, sinon l'heure
function moment(p,t){const w=p.w,m=6e4,near=x=>x+Math.round((t-x)/864e5)*864e5;
 if(w&&w.rise&&w.set){const a=near(w.rise),b=near(w.set);return Math.abs(t-a)<40*m?'dawn':t>b-45*m&&t<b+40*m?'dusk':(a<b?t>a&&t<b:t>a||t<b)?'day':'night'}
 const h=p.tz&&hours(p.tz,t),x=h?h[0]+h[1]/60:12;return x<5?'night':x<6.5?'dawn':x<17.5?'day':x<19?'dusk':'night'}
// largeur d'un texte, estimée d'après une police proche de celle de l'iPhone : elle place l'icône à gauche d'un texte calé à droite
const wide=(t,size,bold)=>{const W=LOOK.widths[bold?'bold':'semibold'];let n=0;for(const{segment:g}of new Intl.Segmenter('en').segment(t)){const c=g.charCodeAt(0);n+=c>31&&c<127&&g.length===1?(W.charCodeAt(c-32)-40)*.02:g.length>1||c>0x2000?1.25:.62}return n*size};
// nombre de lignes et largeur d'un texte une fois replié, avec un peu de marge
const fold=(t,size,room)=>{let n=1,x=0,w=0;for(const k of t.split(' ')){const a=wide(k,size)*1.05,g=wide(' ',size);if(x&&x+g+a>room){n++;x=0}x+=(x?g:0)+a;while(x>room){n++;x-=room;w=room}w=Math.max(w,x)}return{n,w}};
const HEX={ink:'#3a0a26',rose:'#ffe9e6'},WORD={clear:'Clear',clouds:'Clouds',overcast:'Overcast',fog:'Fog',rain:'Rain',snow:'Snow',storm:'Storm'};
// v : ce que la personne voit déjà dans l'appli. On n'en garde que les prénoms, les heures, la météo, ce qui est fait, le nombre de jours et le mot laissé par l'autre
function sky(v,t){const draw=[],add=(text,x,y,w,size,color,align,bold,h)=>draw.push({text,x,y,w,h:h||Math.round(size*1.4),size,color,align,bold});
 const pic=(n,x,y,w,h)=>draw.push({pic:n+'.png',x,y,w,h});
 const P=[0,1].map(i=>{const own=i===v.me,p=(v.where||[])[i]||{},T=v.today,m=moment(p,t),wx=p.w&&WORD[p.w.c]?p.w.c:'clear',k=m+'-'+wx;
  return{own,p,m,k,c:LOOK.tone[k][i],left:[['five','q'],['photo','p']].filter(([k])=>!(own?T[k].mine:T[k].theirsIn)).map(x=>x[1])}});
 P.forEach(({k},i)=>pic('ab'[i]+'-'+k,0,0,1014,474));
 // la personne de gauche est calée à gauche, celle de droite dans le coin droit
 P.forEach(({own,p,m,c,left},i)=>{const x=i?586:48,a=i?'right':'left',name=own?'You':v.names[i],h=p.tz&&hours(p.tz,t);let y=154;
  const line=(icons,text,size,bold)=>{const w=icons.length*52;let at=i?966-wide(text,size,bold)-w:48;for(const k of icons){pic(`i-${k}-${c}`,Math.round(at),y,42,42);at+=52}add(text,i?586:48+w,y,i?380:380-w,size,HEX[c],a,bold);y+=51};
  add(name,x,25,380,wide(name,36)>330?28:36,HEX[c],a,false);if(h)add(h[0]+':'+h[1],x,61,380,74,HEX[c],a,true);
  if(p.w)line([p.w.c==='clear'&&m==='night'?'moon':p.w.c],`${p.w.t}° ${WORD[p.w.c]||''}`,33,false);
  line(left,left.length?'To do':'All done',34,!!left.length)});
 // en bas, le nombre de jours, et à sa droite les mots que chacun a laissés, avec la première lettre du prénom
 const n=v.streak+(v.streak===1?' day':' days'),red=(x,y)=>{draw.push({fill:'#c9104c',round:27,x,y,w:152,h:54});const s=v.streak>99?28:32;add(n,x,Math.round(y+27-s*.6),152,s,'#ffffff','center',true)};
 const I=v.names.map(s=>[...s][0].toUpperCase()),W=I[0]===I[1]?v.names:I,note=v.note||{},N=[0,1].map(i=>[W[i],i===v.me?note.mine:note.theirs]).filter(x=>x[1]).map(x=>x.join(': '));
 if(!N.length)red(431,392);
 else{const room=715;let size,F;for(size of N.length>1?[28,26,24,22,20]:[32,30,28,26,24,22,20]){F=N.map(s=>fold(s,size,room));if(F.every(f=>f.n<3))break}
  const tall=f=>Math.round(f.n*size*1.2),inside=F.reduce((h,f)=>h+tall(f),6*(F.length-1)),w=Math.max(...F.map(f=>f.w)),H=Math.max(62,inside+20),e=H>70?8:0,L=Math.round(w+194+e),x=Math.round(507-L/2),y=454-H;
  draw.push({fill:'#fff6ef',round:31,x,y,w:L,h:H});red(x+4+e,Math.round(y+H/2-27));let at=Math.round(y+(H-inside)/2);
  F.forEach((f,i)=>{add(N[i],x+172+e,at,Math.round(w+18),size,HEX.ink,'left',false,tall(f)+Math.round(size*.15));at+=tall(f)+6})}
 return{w:1014,h:474,draw,every:5}}
// un widget = un nom (case « Parameter » de Scriptable) et les tailles prévues. En ajouter un ici suffit : le script du téléphone ne change pas
const ALL={sky:{medium:sky}};
function picture(v,t,name,size){name=name||'sky';size=size||'medium';const W=Object.hasOwn(ALL,name)&&ALL[name];
 if(!W)return{say:`There is no widget called “${name}”. In Edit Widget, leave Parameter empty for your two skies.`};
 if(!Object.hasOwn(W,size))return{say:`This widget needs the ${Object.keys(W).join(' or ')} size.`};
 return{version:V,...W[size](v,t)}}
const script=(base,link)=>SCRIPT.replace('__BASE__',()=>base).replace('__KEY__',()=>key(link));
module.exports={key,picture,script,pic:f=>PICS.has(f)?fs.readFileSync(path.join(DIR,f)):null,moment};
