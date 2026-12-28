// Calcul des dates, partagé par le serveur et la page.
(function(root){
const P=s=>new Date(s+'T12:00:00'),K=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addD=(s,n)=>{const d=P(s);d.setDate(d.getDate()+n);return K(d)};
const diff=(a,b)=>Math.round((P(a)-P(b))/864e5);
const dow=s=>(P(s).getDay()+6)%7; // 0 = lundi
const addM=(s,n,dom)=>{const d=P(s),x=new Date(d.getFullYear(),d.getMonth()+n,1,12),last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(dom||d.getDate(),last));return K(x)};
// une échéance plus loin que la date s, selon le rythme de t
function step(t,s){const n=Math.max(1,t.every|0);
 if(t.unit==='day')return addD(s,n);
 if(t.unit==='month')return addM(s,n,t.dom);
 if(t.unit==='year')return addM(s,12*n,t.dom);
 if(t.mode==='date'&&t.days&&t.days.length){const m=addD(s,-dow(s));for(let i=1;i<=7*n+7;i++){const d=addD(s,i);if(t.days.includes(dow(d))&&(diff(addD(d,-dow(d)),m)/7)%n===0)return d}}
 return addD(s,7*n)}
// prochaine échéance après avoir fait (ou passé) la tâche
function after(t,today){if(t.unit==='once')return null;
 if(t.mode==='done')return step({...t,dom:0},today);
 let s=step(t,t.next),i=0;while(s<=today&&i++<5000)s=step(t,s);return s}
// toutes les échéances entre aujourd'hui et end
function occ(t,today,end){if(t.paused||t.done)return[];const r=[],s=t.due<today?today:t.due;if(s<=end)r.push(s);
 if(t.unit!=='once'&&t.mode==='date'){let x=t.next;for(let i=0;i<5000;i++){x=step(t,x);if(x>end)break;if(x>s)r.push(x)}}return r}
// changements à enregistrer pour une action ; null si elle ne s'applique pas
function act(t,action,now){const d=K(new Date(now)),h=[d,...(t.history||[])].slice(0,24),n=after(t,d);
 if(action==='fait')return n?{due:n,next:n,history:h,snooze:0}:{done:true,history:h,snooze:0};
 if(action==='demain')return{due:addD(d>t.due?d:t.due,1),snooze:0};
 if(action==='1h')return{snooze:now+36e5};
 if(action==='passer')return n?{due:n,next:n,snooze:0}:null;
 return null}
const L={P,K,addD,addM,diff,dow,step,after,occ,act};
if(typeof module!=='undefined')module.exports=L;else root.L=L;
})(this);
