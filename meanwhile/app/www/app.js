// Screens of Meanwhile. Everything it knows comes from api.load() and api.act().
{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const ls={get(k,d){try{return JSON.parse(localStorage.getItem('mw3:'+k))??d}catch{return d}},set(k,v){try{v==null?localStorage.removeItem('mw3:'+k):localStorage.setItem('mw3:'+k,JSON.stringify(v))}catch{}}};
let V=null,G=null,shots={},busy=false,late=null;
const me=()=>V.names[V.me],you=()=>V.names[1-V.me],pos=n=>/s$/i.test(n)?n+'’':n+'’s';
const key=k=>V.me+':'+k;
const day=(at,o={weekday:'long',day:'numeric',month:'long'})=>new Date(at).toLocaleDateString('en-GB',o);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const left=()=>{const m=Math.max(1,Math.round((V.ends-api.now())/6e4)),h=Math.floor(m/60);return h?h+'\u00a0h'+(h<6&&m%60?' '+m%60+'\u00a0min':''):m+'\u00a0min'};
const tab=()=>({'#games':'games','#journal':'journal','#quizzes':'quizzes'})[location.hash]||'today';
const heart='<svg viewBox="0 0 24 24" fill="FILL" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.4 2.5 5.500 4.700 3.500 7.300 3.500c2 0 3.700 1.100 4.700 3 1-1.900 2.700-3 4.700-3 2.600 0 4.800 2 4.800 4.900 0 3.600-2.500 7.100-9.500 12.100z"/></svg>';
const envelope='<svg viewBox="0 0 92 66" aria-hidden="true"><rect x="1" y="1" width="90" height="64" rx="9" fill="var(--sky2)"/><path d="M1 60 36 32h20l35 28a9 9 0 0 1-8 5H9a9 9 0 0 1-8-5z" fill="var(--sky1)"/><path d="M2 7a9 9 0 0 1 8-6h72a9 9 0 0 1 8 6L51 39a8 8 0 0 1-10 0z" fill="var(--h1)"/><circle cx="46" cy="37" r="13" fill="var(--act)"/><path d="M46 44c-5-3.600-7-6-7-8.600 0-4 5-5.400 7-1.900 2-3.500 7-2.100 7 1.900 0 2.600-2 5-7 8.600z" fill="var(--onact)"/></svg>';
const seal=(b,s)=>`<div class="seal">${envelope}<div><b>${esc(b)}</b><span>${esc(s)}</span></div></div>`;

/* ---------- the first screen: two places, their time and their weather ---------- */
const clock=()=>(api.clock||api.now)();
const WX={clear:['Clear','<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M19 5l-1.700 1.700M6.700 17.300 5 19"/>'],clouds:['Clouds','<path d="M7 18h9.500a3.800 3.800 0 0 0 .3-7.600A5.500 5.500 0 0 0 6.300 11 3.500 3.500 0 0 0 7 18z"/><path d="M15 5.500A4 4 0 0 1 20.500 9"/>'],overcast:['Overcast','<path d="M7 18h9.500a3.800 3.800 0 0 0 .3-7.600A5.500 5.500 0 0 0 6.300 11 3.500 3.500 0 0 0 7 18z"/>'],fog:['Fog','<path d="M4 8h13M7 12h13M4 16h12M9 20h8"/>'],rain:['Rain','<path d="M7 14h9.500a3.800 3.800 0 0 0 .3-7.600A5.500 5.500 0 0 0 6.300 7 3.500 3.500 0 0 0 7 14zM8 17.500l-1 3M12.500 17.500l-1 3M17 17.500l-1 3"/>'],snow:['Snow','<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M12 6l-2-2M12 6l2-2M12 18l-2 2M12 18l2 2"/>'],storm:['Storm','<path d="M7 14h9.500a3.800 3.800 0 0 0 .3-7.600A5.500 5.500 0 0 0 6.300 7 3.500 3.500 0 0 0 7 14zM13 13l-3 4.500h3.500L11 22"/>']};
const moonIcon='<path d="M20 14.500A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10.500z"/>';
const local=(tz,o)=>{try{return new Intl.DateTimeFormat('en-GB',{timeZone:tz,...o}).format(new Date(clock()))}catch{return''}};
// what one side looks like now: from the real sunrise and sunset when the weather is known, else from the hour
function moment(p){const now=clock(),near=t=>t+Math.round((now-t)/864e5)*864e5,m=6e4,w=p.w;let s;
 if(w&&w.rise&&w.set){const a=near(w.rise),b=near(w.set);s=Math.abs(now-a)<40*m?'dawn':now>b-45*m&&now<b+40*m?'dusk':(a<b?now>a&&now<b:now>a||now<b)?'day':'night'}
 else{const [h,i]=(local(p.tz,{hour:'2-digit',minute:'2-digit'})||'12:00').split(':'),x=+h+i/60;s=x<5?'night':x<6.5?'dawn':x<17.5?'day':x<19?'dusk':'night'}
 const month=new Date(now).getMonth(),north=p.south==null?!/^(Pacific\/(Noumea|Auckland|Fiji|Tahiti)|Australia|Antarctica|Indian|Africa\/(Johannesburg|Maputo|Harare)|America\/(Argentina|Sao_Paulo|Santiago|Montevideo|Lima))/.test(p.tz||''):!p.south;
 return{m:s,wx:w?w.c:'',summer:(month>3&&month<10)===north}}
const QUEST='<path d="M12 3.2c5.300 0 9.400 3.400 9.400 7.900s-4.100 7.900-9.400 7.900c-1 0-2-.1-2.900-.4L4.600 21.200l.9-4.400C3.700 15.400 2.600 13.400 2.600 11.100c0-4.500 4.100-7.900 9.400-7.900z"/><path d="M9.700 9.200c.1-1.300 1.100-2.100 2.400-2.100 1.400 0 2.400.9 2.400 2.100 0 1.700-2.300 1.800-2.300 3.400"/><circle cx="12.200" cy="15.200" r=".6" fill="currentColor"/>',CAM='<path d="M4.600 7.200h3.100l1.500-2.400h5.600l1.500 2.400h3.100c1.100 0 2 .9 2 2v8.600c0 1.100-.9 2-2 2H4.600c-1.100 0-2-.9-2-2V9.200c0-1.100.9-2 2-2z"/><circle cx="12" cy="13.200" r="3.300"/>';
const ico=(d,t)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${t?`role="img" aria-label="${t}"`:'aria-hidden="true"'}>${d}</svg>`;
// what is left to do today, the same way as on the widget
function todo(i){const T=V.today,l=[['five',QUEST,'Questions'],['photo',CAM,'Photo']].filter(([k])=>!(i===V.me?T[k].mine:T[k].theirsIn));
 return l.length?l.map(([,d,t])=>ico(d,t)).join('')+'To do':'All done'}
// both notes, each after the first letter of the name, or the whole name when the letters are the same
const letters=()=>{const I=V.names.map(n=>[...n][0].toUpperCase());return I[0]===I[1]?V.names:I};
function notesOf(){const W=letters();return[0,1].map(i=>[W[i],i===V.me?V.note.mine:V.note.theirs]).filter(x=>x[1])}
let drawn='';
function home(){
 if(!V)return;const P=V.where||[{},{}],S=P.map(moment),key=api.scene?api.scene(V.today.d):Scenes.key(V.today.d);
 // the whole picture on Today, a strip of the same one on the other tabs, always across the full width
 const h=$('#home'),big=tab()==='today',w=h.clientWidth||390,H=Math.round(big?(w<=480?w*372/390:Math.max(458,w/2.200)):$('#ttl').hidden?Math.max(w<=480?132:150,w/6):Math.max(232,w/6)),uh=big?372:Math.min(372,Math.max(128,H*390/Math.max(w,480))),uw=w/H*uh;
 const look=JSON.stringify([key,S,w,H]);if(look!==drawn||!h.firstElementChild){drawn=look;h.innerHTML=`<svg height="${H}" viewBox="${(195-uw/2).toFixed(1)} ${big?0:Math.min(Scenes.MINI[key],372-uh).toFixed(1)} ${uw.toFixed(1)} ${uh}" preserveAspectRatio="xMidYMid slice" ${big?`role="img" aria-label="${esc(Scenes.NAME[key])}"`:'aria-hidden="true"'}>${Scenes.draw(key,S)}</svg>${big?'<div class="who"></div><div class="who r"></div><button id="streak" data-do="leaveNote"></button>':''}`}
 h.querySelectorAll('.who').forEach((e,i)=>{const p=P[i],w=p.w;e.style.color=Scenes.dark(key,S[i])?'#3a0a26':'#ffe9e6';
  e.innerHTML=`<b>${esc(V.names[i])}</b><time>${p.tz?esc(local(p.tz,{hour:'2-digit',minute:'2-digit'}).replace(/^0/,'')):''}</time>${w?`<span class="wx">${ico(w.c==='clear'&&S[i].m==='night'?moonIcon:WX[w.c][1])}${Math.round(w.t)}° ${WX[w.c][0]}</span>`:''}<span class="wx">${todo(i)}</span>`});
 // the streak, always in the middle, and the notes you left each other. Tap it to write yours
 const b=$('#streak');if(!b)return;const N=notesOf(),d=plural(V.streak,'day'),t=`<b>${d}</b>${N.length?`<span>${N.map(([w,x])=>`<i><strong>${esc(w)}:</strong> ${esc(x)}</i>`).join('')}</span>`:''}`;
 if(b.dataset.t!==t){b.dataset.t=t;b.innerHTML=t;b.setAttribute('aria-label',`${d} in a row. ${N.map(([w,x])=>`${w}: ${x}. `).join('')}Write a note for ${you()}`)}}
setInterval(home,15e3);
const wide=new ResizeObserver(()=>home());wide.observe($('#home'));

/* ---------- sharing one question on WhatsApp ---------- */
const BUBBLE='<path d="M4 5h16v11h-9l-5 4v-4H4z"/>',BUOY='<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.500"/><path d="M5.600 5.600l3.900 3.900M14.500 14.500l3.900 3.900M18.400 5.600l-3.900 3.900M9.500 14.500l-3.900 3.900"/>';
// a plain link: WhatsApp opens with the text ready, and nothing is sent before the person chooses the chat
const share=(t,help)=>`<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${help?BUOY:BUBBLE}</svg>${help?'Help me':'Discuss on WhatsApp'}</a>`;
const both=(q,a,b)=>`*${q}*\n${me()}: ${a}\n${you()}: ${b}`;

/* ---------- five questions ---------- */
const love=(v,k,on)=>`<button class="ht" data-do="heart" data-d="${v.d}" data-k="${k}" aria-pressed="${on}" aria-label="${on?'Loved':'Love this'}">${heart.replace('FILL',on?'currentColor':'none')}</button>`;
const loved=on=>on?`<em class="lv" title="${esc(you())} loved this">${heart.replace('FILL','currentColor')}</em>`:'';
const draft=d=>{const a=ls.get(key('a'+d),null);return Array.isArray(a)&&a.length===5?a:['','','','','']};
const qa=(v,i)=>`<div class="qa"><h3>${esc(v.q[i])}</h3>${v.own!=null&&i===4?`<p class="by">${v.own===V.me?'You asked this one':esc(you())+' asked this one'}</p>`:''}${v.five.theirs?`<div class="an you"><b>${esc(you())}</b><p>${esc(v.five.theirs.a[i])}</p>${love(v,i,v.five.theirs.h.includes(i))}</div>`:''}<div class="an"><b>${esc(me())}</b><p>${esc(v.five.mine.a[i])}</p>${loved(v.five.mine.h.includes(i))}</div>${v.five.theirs?share(both(v.q[i],v.five.mine.a[i],v.five.theirs.a[i])):''}</div>`;
function five(v){
 const f=v.five;if(f.open)return [0,1,2,3,4].map(i=>qa(v,i)).join('');
 if(f.mine)return `${seal('Your five answers are sealed',`Both sides open the moment ${you()} has answered.`)}<details><summary>Read mine again</summary>${[0,1,2,3,4].map(i=>qa(v,i)).join('')}</details>`;
 const a=draft(v.d),i=Math.min(4,ls.get(key('s'+v.d),0)),last=i===4;
 return `<div class="bar" aria-hidden="true">${a.map((x,k)=>`<i class="${x.trim()?'on':k===i?'now':''}"></i>`).join('')}</div><p class="by">Question ${i+1} of 5${v.own!=null&&last?', asked by '+(v.own===V.me?'you':esc(you())):''}</p><h2 class="q">${esc(v.q[i])}</h2>
 <textarea id="t${v.d}" data-d="${v.d}" data-i="${i}" maxlength="1500" aria-label="Your answer" placeholder="Sealed until you have both answered">${esc(a[i])}</textarea>
 <div class="row">${last?`<button class="go" data-do="five" data-d="${v.d}">Seal my five answers</button>`:`<button class="go" data-do="move" data-d="${v.d}" data-k="1">Next question</button>`}${i?`<button data-do="move" data-d="${v.d}" data-k="-1">Previous</button>`:''}</div>
 ${f.theirsIn?seal(`${pos(you())} five answers are in here`,'Seal yours to open them.'):''}`}

/* ---------- the double photo ---------- */
const face='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="18"/><path d="M16 28q8 8 16 0M18 19v1M30 19v1"/></svg>',view='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="9" width="38" height="30" rx="5"/><path d="M6 35l11-12 8 8 6-6 11 11"/><circle cx="33" cy="17" r="3"/></svg>';
const shot=d=>shots[key(d)]||(shots[key(d)]=ls.get(key('ph'+d),{}));
const dual=(p,mine,v)=>`<figure class="dual ${mine?'':'you'}"><button class="flip" data-do="swap2" aria-label="Swap the two pictures"><img loading="lazy" src="${esc(p.front)}" alt="What was in front of ${esc(mine?me():you())}"><img loading="lazy" src="${esc(p.selfie)}" alt="Selfie of ${esc(mine?me():you())}"></button><figcaption><span><b>${esc(mine?me():you())}</b>${p.text?`<span>${esc(p.text)}</span>`:''}</span>${mine?loved(p.h.includes('p')):love(v,'p',p.h.includes('p'))}</figcaption></figure>`;
function photo(v){
 const f=v.photo;if(f.open)return `<div class="two">${dual(f.theirs,false,v)}${dual(f.mine,true,v)}</div>`;
 if(f.mine)return `<div class="two">${dual(f.mine,true,v)}${seal('Your photo is sealed',`It opens when ${you()} has taken one too.`)}</div>`;
 const s=shot(v.d),slot=(k,t,ic,cam)=>`<label class="slot ${s[k]?'has':''}">${s[k]?`<img src="${esc(s[k])}" alt="${t}, not sent yet"><span>Retake</span>`:`${ic}<b>${t}</b>`}<input type="file" accept="image/*" capture="${cam}" id="${k}${v.d}" data-d="${v.d}" data-k="${k}" aria-label="${t}"></label>`;
 return `<div class="slots">${slot('selfie','You, right now',face,'user')}${slot('front','What is in front of you',view,'environment')}</div>
 ${s.selfie&&s.front?`<input type="text" id="cap${v.d}" data-d="${v.d}" class="cap" maxlength="300" aria-label="Caption" placeholder="Add a caption, if you like" value="${esc(s.text)}"><div class="row"><button class="go" data-do="photo" data-d="${v.d}">Seal my photo</button></div>`:''}
 ${f.theirsIn?seal(`${pos(you())} photo is in here`,'Take yours to open it.'):''}`}

/* ---------- today and journal ---------- */
function today(){
 const v=V.today,w=waiting(),n=games.total-games.done('me'),gw=games.waiting(),fresh_=Object.keys(packs).filter(id=>!quizOf(id).runs).length;
 const st=api.push?api.push.state():'none',bell=st==='ask'||st==='install'?`<section class="bell"><p>${st==='ask'?`Know when ${esc(you())} has answered.`:TELL.install}</p>${st==='ask'?'<button class="go" data-do="notify">Turn on notifications</button>':''}</section>`:'';
 const main=v.n===4?`<section class="fin"><h2>All done</h2><p class="by">You have both answered the five questions and shared your photos.</p><a class="bt go" href="#journal">View in journal</a></section>`:`<section><h2 class="st">Five questions</h2>${five(v)}</section><section><h2 class="st">Today’s photo</h2><p class="by">Two pictures at the same moment: your face, and what you are looking at.</p>${photo(v)}</section>`;
 return `${bell}${main}
 <section><h2 class="st">Also today</h2>${w.slice(0,3).map(id=>qli(id,1)).join('')}${w.length>3?`<p class="by">And ${plural(w.length-3,'more quiz').replace('quizs','quizzes')} waiting for you.</p>`:''}<div class="li"><div><b>Start a quiz</b><span>${fresh_?`${fresh_} you have not opened yet.`:'Play one of your favourites again.'}</span></div><a class="bt" href="#quizzes">Quizzes</a></div><div class="li"><div><b>${n?plural(n,'game')+' to finish':'All your games are done'}</b><span>${gw?`${esc(you())} is waiting for you in ${plural(gw,'game')}.`:`${esc(you())} has finished ${games.done('you')} of ${games.total}.`}</span></div><a class="bt" href="#games">Games</a></div></section>
 <section><h2 class="st">Ask ${esc(you())} something</h2><p class="by">Your question becomes the fifth one on the next free day. It stays a surprise until then.</p>
 <input type="text" id="own" maxlength="200" aria-label="Your question" placeholder="What have you always wanted to ask?" value="${esc(ls.get(key('own'),''))}">
 <div class="row"><button data-do="ask">Ask it</button></div>
 ${V.asked.map(a=>`<p class="by" style="margin-top:12px">${esc(day(a.at,{weekday:'long'}))}: ${esc(a.t)}</p>`).join('')}</section>`}
const who=(w,did)=>w[0]&&w[1]?`You both ${did} it.`:`${w[V.me]?'You':you()} ${did} it.`;
function playedOn(v){const l=[...Object.keys(games.all).filter(g=>v.games[g]).map(g=>[games.all[g].name,who(v.games[g],'finished')]),...v.quizzes.filter(q=>packs[q.id]).map(q=>['Quiz: '+packs[q.id].title,who(q.who,'played')])];
 return l.length?`<h3 class="jp">Games and quizzes</h3>${l.map(([a,b])=>`<div class="res"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}`:''}
function journal(){
 if(!V.journal.length)return `<section><h2 class="q">Your first page is being written today.</h2><p class="by">Every day lands here, with both sets of answers and both photos.</p></section>`;
 return V.journal.map((v,n)=>{
  const part=(k,draw,name)=>{const p=v[k];if(p.open||late===k+v.d)return draw(v);if(p.mine)return seal(`${you()} has not sent ${name}`,'Yours stays sealed until then.');
   return `${p.theirsIn?seal(`${you()} sent ${name}, you did not`,'It is never too late to open it.'):''}<div class="row"><button data-do="late" data-d="${v.d}" data-k="${k}">${k==='five'?'Answer the five questions':'Add my photo'}</button></div>`};
  const p=part('photo',photo,'a photo'),q=part('five',five,'five answers');
  return `<article><h2>${esc(day(v.at))}</h2><p class="by">${v.kept?'A full day':v.n===4?'Completed late':v.n+' of 4 pieces'}</p>${v.notes.length?`<div class="jn"><h3>Notes</h3>${v.notes.map(n=>`<p><b>${esc(letters()[n.by])}:</b> ${esc(n.text)}</p>`).join('')}</div>`:''}${p}${v.five.open?`<details ${n?'':'open'}><summary>Five questions</summary>${q}</details>`:`<div style="margin-top:22px">${q}</div>`}${(V.art||[]).filter(a=>a.d===v.d).map(a=>`<h3 style="margin-top:26px">Drawn together</h3><div class="wall">${games.pair(a)}</div>`).join('')}${playedOn(v)}</article>`}).join('')}

/* ---------- quizzes ---------- */
const packs={};Bank.themes.forEach(([k,t,Q])=>Q.forEach((q,i)=>packs[k+'-'+i]={id:k+'-'+i,k,theme:t,kind:q[0],title:q[1],items:q[2]}));
const KIND={know:n=>`Answer for yourself, then guess. ${n} questions`,pair:n=>`This or that. ${n} choices`,who:n=>`Who is more likely to? ${n} questions`};
const ICON={love:'M12 20C5 15 3 12 3 8.500a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1C21 12 19 15 12 20z',distance:'M4 18a3 3 0 1 0 0-.1M20 6a3 3 0 1 0 0 .1M7 16c4-1 2-6 6-7l3-1',food:'M6 3v6a2.500 2.500 0 0 0 5 0V3M8.500 11v10M17 21V3c-3 1-4 5-3 10h3',travel:'M3 13l18-8-6 16-4-6zM11 15l10-10',childhood:'M12 3c4 0 6 3 6 6s-3 7-6 7-6-4-6-7 2-6 6-6zM12 16c-2 2 2 3 0 6',home:'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',future:'M12 3l2.500 6 6.500.500-5 4 1.500 6.500L12 16.500 6.500 20 8 13.500l-5-4L9.500 9z',money:'M4 7h16v11H4zM4 11h16M15 15h2',work:'M4 8h16v11H4zM9 8V5h6v3M4 13h16',talk:'M4 5h16v11h-9l-5 4v-4H4zM8 9h8M8 12h5',silly:'M12 3a9 9 0 1 0 .1 0M8 9v1M15 8l2 2-2 1M7 14q5 6 10 0',culture:'M4 6h16v12H4zM10 9l5 3-5 3z',people:'M8 11a3 3 0 1 0-.1 0M17 11a2.500 2.500 0 1 0-.1 0M3 20c0-8 10-8 10 0M15 14c4-1 6 2 6 6',values:'M12 3v18M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5zM8 21h8',dates:'M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v7M8 21h8',habits:'M12 3a9 9 0 1 0 .1 0M12 7v5l4 2'};
const cap=t=>t[0].toUpperCase()+t.slice(1),ask=(t,who)=>cap(t.replace('{P}',who));
const seen=()=>ls.get(key('seen'),{}),quizOf=id=>V.quiz[id]||{runs:0};
const waiting=()=>Object.keys(V.quiz).filter(id=>packs[id]&&V.quiz[id].theirsIn&&!V.quiz[id].mine).sort((a,b)=>V.quiz[b].at-V.quiz[a].at);
const fresh=()=>Object.keys(V.quiz).filter(id=>packs[id]&&V.quiz[id].open&&seen()[id]!==V.quiz[id].runs);
const qli=(id,home)=>{const p=packs[id],q=quizOf(id),n=q.open&&seen()[id]!==q.runs,turn=!q.mine,t=q.open?tally(p,q):q.mine?`Waiting for ${you()}.`:q.theirsIn?`${you()} has played. Your turn.`:KIND[p.kind](p.items.length)+'.';
 return `<div class="li"><div><b>${esc(p.title)}</b><span>${home?esc(p.theme)+'. ':''}${n?`${esc(you())} has answered. `:''}${esc(n?'See how you match.':t)}</span></div><button data-do="quiz" data-id="${id}" class="${turn||n?'go':''}">${turn?'Play':q.open?'Results':'Open'}</button></div>`};
const hits=(g,a)=>g.filter((x,i)=>x===a[i]).length;
const tally=(p,q)=>p.kind==='know'?`You guessed ${hits(q.mine.g,q.theirs.a)} of ${q.items.length}, ${you()} ${hits(q.theirs.g,q.mine.a)}.`:`${hits(q.mine.a,q.theirs.a)} of ${q.items.length} in common.`;
const back=t=>`<button class="back" data-do="back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11.500 5.500 5 12l6.500 6.500"/></svg>Back to ${esc(t)}</button>`;
const bar=(i,n)=>`<div class="bar" aria-hidden="true">${Array.from({length:n},(_,k)=>`<i class="${k<i?'on':k===i?'now':''}"></i>`).join('')}</div>`;
function quizzes(){
 if(G&&G.g==='play'&&packs[G.id])return back(packs[G.id].theme)+playQuiz();
 if(G&&G.g==='cat'){const c=Bank.themes.find(c=>c[0]===G.k);if(c)return back('all themes')+`<h2 class="q">${esc(c[1])}</h2>${c[2].map((q,i)=>qli(c[0]+'-'+i)).join('')}`}
 const w=waiting(),f=fresh();
 return `${w.length?`<section><h2 class="st">${esc(you())} is waiting for you</h2>${w.map(id=>qli(id,1)).join('')}</section>`:''}${f.length?`<section><h2 class="st">New results</h2>${f.map(id=>qli(id,1)).join('')}</section>`:''}
 <section><div class="hd"><h2 class="st">Pick a theme</h2><button data-do="surprise">Surprise me</button></div><div class="themes">${Bank.themes.map(([k,t,Q],i)=>{const n=Q.filter((q,j)=>quizOf(k+'-'+j).runs>1||quizOf(k+'-'+j).open).length;return `<button data-do="cat" data-k="${k}" class="l${(i+(i>>2))%4}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg><b>${esc(t)}</b><span>${n?`${n} of ${Q.length} played`:`${Q.length} quizzes`}</span></button>`}).join('')}</div></section>`}
const said=(w,x)=>`<p class="say"><b>${esc(w)}</b>${esc(x)}</p>`;
function playQuiz(){
 const p=packs[G.id],q=quizOf(G.id),n=p.items.length,know=p.kind==='know';
 if(q.open&&!G.again)return result(p,q);
 if(q.mine&&!q.open)return `<h2 class="q">${esc(p.title)}</h2>${seal('Your answers are sealed',`The result appears when ${you()} has played too.`)}${q.mine.c?`<h3 class="cm" style="margin-top:26px">Your comments</h3><p class="by">${esc(you())} sees each one on its question.</p>${p.items.map((it,k)=>q.mine.c[k]?said(know?ask(it[0],'your'):p.kind==='pair'?it.join(' or '):cap(it),q.mine.c[k]):'').join('')}`:''}<div class="row"><button data-do="surprise">Another quiz</button></div>`;
 const i=know?G.h.length:G.a.length,guess=know&&G.a.length>G.h.length;
 if(i>=n)return `${bar(n,n)}<h2 class="q">${q.theirsIn?`Done. Ready to compare with ${esc(you())}?`:'Done. Seal your answers?'}</h2><div class="row"><button class="go" data-do="send">${q.theirsIn?'Show the result':'Seal and send'}</button><button data-do="undo">Previous</button></div>`;
 // a comment belongs to the question, so in "know" quizzes both halves of a question share it
 const it=p.items[i],c=G.c&&G.c[i]||'',open=c||G.co===i,note=q.notes&&q.notes[i]?said(you(),q.notes[i]):'';
 const undo=`${open?`<label class="cm" for="cm">Your comment for ${esc(you())}</label><textarea id="cm" data-c="${i}" maxlength="500" placeholder="${esc(you())} sees it on this question">${esc(c)}</textarea>`:''}${G.a.length||!open?`<div class="row">${G.a.length?'<button data-do="undo">Previous</button>':''}${open?'':`<button data-do="comment" data-k="${i}"><svg viewBox="0 0 24 24" width="20" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${BUBBLE}<path d="M12 7.800v5.400M9.300 10.500h5.400"/></svg>Comment</button>`}</div>`:''}`;
 if(know)return `${bar(i,n)}<p class="by">Question ${i+1} of ${n}. ${guess?`<b class="gs">Now guess ${esc(you())}</b>`:'About you'}</p><h2 class="q">${esc(ask(it[0],guess?pos(you()):'your'))}</h2>${note}<div class="opts ${guess?'guess':''}">${it[1].map((o,k)=>`<button data-do="pick" data-k="${k}">${esc(o)}</button>`).join('')}</div>${undo}`;
 if(p.kind==='pair')return `${bar(i,n)}<p class="by">${esc(p.title)}. Do not think, just choose.</p>${note}<div class="opts pair">${it.map((o,k)=>`<button data-do="pick" data-k="${k}">${esc(o)}</button>`).join('')}</div>${undo}`;
 return `${bar(i,n)}<p class="by">Who is more likely to…</p><h2 class="q">${esc(it)}?</h2>${note}<div class="opts pair">${[V.me,1-V.me].map(k=>`<button data-do="pick" data-k="${k}">${k===V.me?'Me':esc(you())}</button>`).join('')}</div>${undo}`}
// "Sam's comfort food", the real answer, and what the other one thought
const line=(it,who,a,by,g)=>`*${ask(it[0],pos(who))}*\n${it[1][a]} (${g===a?by+' knew':by+' guessed: '+it[1][g]})`;
function result(p,q){
 const n=q.items.length,m=q.mine,t=q.theirs,s=seen();
 // the comments under one question, on the page and in the WhatsApp message
 const notes=i=>[[you(),t],[me(),m]].filter(([,x])=>x.c&&x.c[i]).map(([w,x])=>[w,x.c[i]]),say=i=>notes(i).map(([w,x])=>said(w,x)).join(''),sent=i=>notes(i).map(([w,x])=>`\n\u{1F4AC} ${w}: ${x}`).join('');if(s[p.id]!==q.runs){s[p.id]=q.runs;ls.set(key('seen'),s)}
 const again='<div class="row" style="margin-top:26px"><button data-do="again">Play it again</button><button data-do="surprise">Another quiz</button></div>';
 if(p.kind==='know'){const a=hits(m.g,t.a),b=hits(t.g,m.a),x=(a+b)/(2*n);
  return `<h2 class="q">${x>.8?'You know each other by heart.':x>.5?'You two pay attention.':x>.25?'Good, with room for surprises.':'So much left to discover.'}</h2><div class="score"><div><span class="big">${a}/${n}</span><span>You guessed ${esc(you())}</span></div><div><span class="big">${b}/${n}</span><span>${esc(you())} guessed you</span></div></div>
  ${q.items.map((it,i)=>{const o=k=>esc(it[1][k]);return `<div class="res"><b>${esc(ask(it[0],'your'))}</b><span>${o(m.a[i])}. ${t.g[i]===m.a[i]?`<em class="ok">${esc(you())} knew.</em>`:`${esc(you())} guessed: ${o(t.g[i])}.`}</span><b class="sub">${esc(ask(it[0],pos(you())))}</b><span>${o(t.a[i])}. ${m.g[i]===t.a[i]?'<em class="ok">You knew.</em>':`You guessed: ${o(m.g[i])}.`}</span>${say(i)}${share(line(it,me(),m.a[i],you(),t.g[i])+'\n\n'+line(it,you(),t.a[i],me(),m.g[i])+sent(i))}</div>`}).join('')}${again}`}
 const a=hits(m.a,t.a),who=k=>k===V.me?'you':you();
 return `<div class="big">${a}/${n}</div><h2 class="q" style="margin-top:10px">${a===n?'The same answer every time.':a>=n*.6?'Very much in tune.':a>=n*.35?'A little of both.':'Opposites, clearly.'}</h2>
 ${q.items.map((it,i)=>{const same=m.a[i]===t.a[i];return p.kind==='pair'?`<div class="res">${same?`<span class="ok">Both: ${esc(it[m.a[i]])}</span>`:`<b>${esc(it[0])} or ${esc(it[1][0].toLowerCase()+it[1].slice(1))}</b><span>You: ${esc(it[m.a[i]])}. ${esc(you())}: ${esc(it[t.a[i]])}.</span>`}${say(i)}${share(both(it[0]+' or '+it[1][0].toLowerCase()+it[1].slice(1)+'?',it[m.a[i]],it[t.a[i]])+sent(i))}</div>`:`<div class="res"><b>${esc(cap(it))}</b><span class="${same?'ok':''}">${same?`You agree: ${esc(who(m.a[i]))}.`:(m.a[i]===V.me?'You both said “me”.':'You each named the other.')}</span>${say(i)}${share(both('Who is more likely to '+it+'?',V.names[m.a[i]],V.names[t.a[i]])+sent(i))}</div>`}).join('')}${again}`}

/* ---------- games, drawn by games.js ---------- */
const games=makeGames({V:()=>V,you,esc,ls,key,left,render,toast,act,share,pair:both,seal,pos,art:(n,i)=>api.art(n,i),top:()=>scrollTo(0,below()),active:()=>tab()==='games'&&G&&games.all[G.g]?G.g:null});
const play=()=>G&&games.all[G.g]?back('games')+games.all[G.g].draw():games.list();

/* ---------- drawing the page ---------- */
function render(){
 if(!V)return;const t=tab(),e=document.activeElement,f=e&&$('#main').contains(e)?(e.id?'#'+CSS.escape(e.id):e.dataset.do?`[data-do="${e.dataset.do}"]${e.dataset.k!=null?`[data-k="${e.dataset.k}"]`:''}`:''):'';
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#ttl').hidden=t==='today'||t!=='journal'&&!!G&&(t==='games'?!!games.all[G.g]:!games.all[G.g]);
 $('#head').textContent=t==='games'?'Eight games for two':t==='quizzes'?'How well do you two match?':t==='journal'?'Every day you both kept':'Today';
 const st=V.streak?plural(V.streak,'day')+' in a row':'Start a streak together';
 $('#sub').textContent=t==='games'?`A new round opens once you and ${you()} have both finished.`:t==='quizzes'?`${Object.keys(packs).length} quizzes in ${Bank.themes.length} themes. Play whenever you are awake.`:t==='journal'?st+'.':'';
 $('#main').innerHTML=({today,quizzes,games:play,journal})[t]();home();
 if(f){const n=$('#main').querySelector(f);if(n)n.focus({preventScroll:true})}}
let tt;function toast(m){const e=$('#toast');if(!e)return;e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2600)}
async function load(){try{V=await api.load();render()}catch(e){toast('No connection. Trying again soon.')}}
async function act(type,v,ok){if(busy)return false;busy=true;act.err=null;try{V=await api.act(type,v);if(ok)toast(ok);return true}catch(e){act.err=e;if(!e.code)toast(e.user?e.message:'Not saved. Check your connection and try again.');return false}finally{busy=false}}
const below=()=>$('#top').offsetHeight+$('#top').offsetTop,keep=()=>ls.set(key('g'),G);
const go=g=>{G=g;games.leave();keep();render();if(g||scrollY>below())scrollTo(0,below())};
const DO={
 move(b){const d=+b.dataset.d,i=ls.get(key('s'+d),0),n=+b.dataset.k;if(n>0&&!draft(d)[i].trim())return toast('Write something first, even one word.');ls.set(key('s'+d),i+n);render();$('#t'+d).focus({preventScroll:true})},
 async five(b){const d=+b.dataset.d,a=draft(d),i=a.findIndex(x=>!x.trim());if(i>=0){ls.set(key('s'+d),i);render();return toast('This one is still empty.')}if(await act('five',{d,a},'Sealed')){ls.set(key('a'+d));ls.set(key('s'+d));late=null;render()}},
 async photo(b){const d=+b.dataset.d,s=shot(d);if(await act('photo',{d,...s},'Sealed')){ls.set(key('ph'+d));delete shots[key(d)];late=null;render()}},
 async heart(b){const k=b.dataset.k;if(await act('heart',{d:+b.dataset.d,k:k==='p'?k:+k}))render()},
 swap2(b){b.append(b.firstElementChild)},
 async ask(){if(await act('ask',{text:$('#own').value},'Your question is in line')){ls.set(key('own'));render()}},
 late(b){late=b.dataset.k+b.dataset.d;render()},
 open(b){if(tab()!=='games')location.hash='games';go({g:b.dataset.g})},
 cat(b){go({g:'cat',k:b.dataset.k})},
 quiz(b){if(tab()!=='quizzes')location.hash='quizzes';go({g:'play',id:b.dataset.id,a:[],h:[]})},
 again(){go({g:'play',id:G.id,a:[],h:[],again:true})},
 surprise(){const l=Object.keys(packs).filter(id=>!quizOf(id).runs&&id!==(G&&G.id));if(!l.length)return toast('You have opened every quiz. Pick one to play again.');go({g:'play',id:l[Math.floor(Math.random()*l.length)],a:[],h:[]})},
 back(){go(G&&G.g==='play'?{g:'cat',k:packs[G.id].k}:null)},
 pick(b){(packs[G.id].kind==='know'&&G.a.length>G.h.length?G.h:G.a).push(+b.dataset.k);keep();render()},
 comment(b){G.co=+b.dataset.k;keep();render();$('#cm').focus()},
 undo(){(packs[G.id].kind==='know'&&G.a.length===G.h.length?G.h:G.a).pop();keep();render()},
 async send(){const p=packs[G.id];if(await act('quiz',{id:G.id,a:G.a,g:p.kind==='know'?G.h:null,c:p.items.map((x,i)=>G.c&&G.c[i]||'')},quizOf(G.id).theirsIn?'':'Sealed'))go({g:'play',id:G.id,a:[],h:[]})},notify:togglePush,leaveNote:noteBox,...games.do};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)DO[b.dataset.do](b)});
document.addEventListener('submit',e=>{if(e.target.id==='digf'){e.preventDefault();DO.dig()}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset.d;if(t.id==='own')ls.set(key('own'),t.value);else if(t.id==='cm'){(G.c=G.c||{})[t.dataset.c]=t.value;G.co=+t.dataset.c;keep()}else if(t.tagName==='TEXTAREA'){const a=draft(d);a[t.dataset.i]=t.value;ls.set(key('a'+d),a)}else if(t.classList.contains('cap')){shot(d).text=t.value;ls.set(key('ph'+d),shot(d))}});
document.addEventListener('change',async e=>{const t=e.target;if(t.type!=='file'||!t.files[0])return;const d=t.dataset.d,s=shot(d);
 try{s[t.dataset.k]=await shrink(t.files[0]);ls.set(key('ph'+d),s);render()}catch{toast('This picture cannot be read. Try a JPEG or PNG.')}});
document.addEventListener('keydown',e=>{if(!V||e.ctrlKey||e.metaKey||e.altKey||$('#dlg').open||$('#notes').open||e.target.matches('input,textarea'))return;games.press(e)});
// smaller photo, upright, without its location data
async function shrink(f){const u=URL.createObjectURL(f),i=new Image();try{i.src=u;await i.decode();const m=api.photo||1600,k=Math.min(1,m/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);let q=.84,o;do o=c.toDataURL('image/jpeg',q);while(o.length*.75>(api.maxBytes||9e5)&&(q-=.1)>.3);return o}finally{URL.revokeObjectURL(u)}}
// notifications exist only in the real app, where the server can send them
const TELL={on:'Notifications are on for this device.',ask:'Get a notification when it is your turn.',blocked:'Notifications are blocked. Allow them for this app in your phone settings.',install:'On iPhone, first tap Share, then “Add to Home Screen”, and open Meanwhile from there.'};
function pushBox(){const s=api.push?api.push.state():'none',b=$('#push');$('#tell').hidden=s==='none';if(s==='none')return;$('#tell p').textContent=TELL[s];b.hidden=s!=='on'&&s!=='ask';b.textContent=s==='on'?'Turn off':'Turn on'}
async function togglePush(){try{const s=await api.push[api.push.state()==='on'?'off':'on']();if(s==='blocked')toast('Notifications are blocked in your phone settings.')}catch{toast('Notifications could not be turned on. Try again.')}pushBox();render()}
$('#push').onclick=togglePush;document.addEventListener('mw-push',()=>{pushBox();if(!document.activeElement.matches('textarea,input'))render()});
// position: rounded to about ten kilometres before it leaves the phone; the other person only sees the weather
function spotBox(m){const w=(V.where||[])[V.me]||{};$('#spot p').textContent=m||(w.on?'Your weather is shown on the first screen. Only your approximate area is kept, and '+you()+' never sees it.':'Show your weather on the first screen. Your phone will ask for your position, and only the approximate area is kept.');$('#spoton').textContent=w.on?'Update my position':'Use my position';$('#spotoff').hidden=!w.on}
async function setSpot(p){V=await api.place(p);render();spotBox()}
$('#spoton').onclick=async()=>{const b=$('#spoton');b.disabled=true;spotBox('Looking for your position…');try{const c=await api.locate();await setSpot({lat:Math.round(c.lat*10)/10,lon:Math.round(c.lon*10)/10})}catch(e){spotBox(e&&e.code===1?'Your position is blocked. Allow it for this app in your phone settings, then try again.':'Your position could not be found. Try again in a moment.')}b.disabled=false};
$('#spotoff').onclick=()=>setSpot(null).catch(()=>spotBox('Not saved. Try again.'));
// the iPhone widget: the script is fetched before the tap, because an iPhone only copies straight after one
let code='';
async function widBox(){const g=api.widget&&api.widget(),b=$('#widcopy');$('#wid').hidden=!g;$('#widtext').hidden=true;if(!g)return;b.disabled=!code;try{code=await g;b.disabled=false}catch{$('#wid').hidden=!code}}
$('#widcopy').onclick=async()=>{const t=$('#widtext');try{await navigator.clipboard.writeText(code);$('#widcopy').textContent='Copied. Now open Scriptable'}catch{t.hidden=false;t.value=code;t.focus();t.select();$('#widcopy').textContent='Copy the text below'}};
$('#names').onclick=()=>{if(!V)return;pushBox();spotBox();$('#widcopy').textContent='Copy the script';widBox();$('#n0').value=V.names[0];$('#n1').value=V.names[1];$('#dlg').showModal()};
// a note for the other person: one at a time, kept until it is changed, removed, or the day ends
const count=()=>{$('#notec').textContent=`${80-[...$('#note').value].length} characters left`};
function noteBox(){$('#noteh').textContent=`A note for ${you()}`;$('#notep').textContent=`You both see it on this page and on the widget until the new day, in ${left()}.`;$('#note').value=V.note.mine;$('#noteoff').hidden=!V.note.mine;count();$('#notes').showModal()}
$('#note').oninput=count;$('#note').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#notego').click()}};
$('#notes').addEventListener('close',async()=>{const r=$('#notes').returnValue,t=r==='off'?'':$('#note').value.trim();$('#notes').returnValue='';if(r!=='ok'&&r!=='off'||t===V.note.mine)return;
 if(await act('note',{text:t},t?`Note left for ${you()}`:'Note removed'))render();else if(t){$('#note').value=t;$('#notes').showModal()}});
$('#dlg').addEventListener('close',async()=>{if($('#dlg').returnValue==='ok'&&await act('names',{names:[$('#n0').value,$('#n1').value]}))render();$('#dlg').returnValue=''});
addEventListener('hashchange',()=>{late=null;games.leave();render();if(scrollY>below())scrollTo(0,below())});
// other person's news, and the change of day, without disturbing what is being typed
async function refresh(){if(document.hidden||busy||!V||games.hold()||document.activeElement.matches('textarea,input'))return;const old=V.tag||V.rev,d=V.today.d;try{const n=await api.load();if(busy)return;V=n;if(n.today.d!==d)games.reset();if((n.tag||n.rev)!==old||n.today.d!==d)render()}catch{}}
setInterval(refresh,2e4);document.addEventListener('visibilitychange',refresh);document.addEventListener('mw-refresh',refresh);
api.start(async()=>{G=null;late=null;shots={};try{V=await api.load()}catch{return toast('No connection. Try again in a moment.')}games.reset();G=ls.get(key('g'),null);render();if(api.follow)api.follow(V).then(v=>{if(v){V=v;render()}}).catch(()=>{})});
}
