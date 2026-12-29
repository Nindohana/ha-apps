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

/* ---------- the two houses and their lanterns ---------- */
function scene(){
 const s=$('#scene'),w=s.clientWidth,H=236;if(!w||!V)return;
 const n=w<560?7:9,st=V.strip.slice(-n),xl=Math.max(46,w*.12),xr=w-xl,yl=88,yr=62,sag=Math.min(70,26+w*.04),T=V.today;
 const at=t=>[(1-t)**2*xl+2*t*(1-t)*w/2+t*t*xr,(1-t)**2*yl+2*t*(1-t)*((yl+yr)/2+sag)+t*t*yr];
 const win=(x,y,on,a=13,b=15)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="2" fill="${on?'var(--lamp)':'#00000040'}"/>`;
 let o=`<circle cx="${w/2}" cy="150" r="${Math.min(78,w*.17)}" fill="var(--sun)"/>
 <path d="M0 176Q${w*.16} 128 ${w*.34} 168T${w*.68} 164T${w} 150V${H}H0z" fill="var(--h1)"/>
 <path d="M0 196Q${w*.24} 158 ${w*.46} 196T${w} 184V${H}H0z" fill="var(--h2)"/>`;
 // left house, always the person looking: one window for the questions, one for the photo
 o+=`<path d="M${xl+12} 92v-26h9v34z" fill="var(--h3)"/><rect x="${xl-27}" y="112" width="54" height="60" fill="var(--h3)"/><path d="M${xl-36} 116 ${xl} 82l36 34z" fill="var(--h2)"/><path d="M${xl} 82l36 34H${xl+12}z" fill="#00000026"/>`+win(xl-18,124,T.five.mine,15,17)+win(xl+5,124,T.photo.mine,15,17);
 // right building, always the other one
 o+=`<rect x="${xr-25}" y="66" width="50" height="112" fill="var(--h3)"/><rect x="${xr+7}" y="66" width="18" height="112" fill="#00000030"/><rect x="${xr-29}" y="60" width="58" height="8" rx="2" fill="var(--h2)"/>`+[0,1,2].map(r=>win(xr-18,78+r*24,T.five.theirsIn&&r<2)+win(xr+4,78+r*24,T.photo.theirsIn&&r>0)).join('');
 o+=`<path d="M0 158Q${w*.2} 150 ${w*.4} 208T${w*.5} ${H}H0z" fill="var(--h3)"/><path d="M${w} 160Q${w*.8} 154 ${w*.62} 206T${w*.46} ${H}H${w}z" fill="var(--h3)"/><rect y="222" width="${w}" height="16" fill="var(--h3)"/>`;
 o+=`<path d="M${xl} ${yl}Q${w/2} ${(yl+yr)/2+sag} ${xr} ${yr}" fill="none" stroke="var(--h3)" stroke-width="2"/>`;
 // each lantern fills with the four pieces of its day
 st.forEach((d,i)=>{const [x,y]=at((i+1.1)/(n+1.2)),r=i===n-1?12:10,cy=y+16,f=d.n/4,top=cy+r+1-2*(r+1)*f;
  o+=`<g>${d.n===4?`<circle cx="${x}" cy="${cy}" r="${r+9}" fill="var(--lamp)" opacity=".38"/>`:''}<path d="M${x} ${y}v5" stroke="var(--h3)" stroke-width="2"/><ellipse cx="${x}" cy="${cy}" rx="${r}" ry="${r+1}" fill="${d.n?'var(--sky1)':'none'}"/>${d.n?`<clipPath id="k${i}"><rect x="${x-r}" y="${top}" width="${2*r}" height="${2*r+4}"/></clipPath><ellipse cx="${x}" cy="${cy}" rx="${r}" ry="${r+1}" fill="var(--lamp)" clip-path="url(#k${i})"/>`:''}<ellipse cx="${x}" cy="${cy}" rx="${r}" ry="${r+1}" fill="none" stroke="var(--h3)" stroke-width="2" ${d.before?'opacity=".35"':''}/><rect x="${x-5}" y="${y+3}" width="10" height="4" rx="1" fill="var(--h3)"/><title>${esc(day(d.at)+': '+(d.before?'before you started':d.n+' of 4 pieces'))}</title></g>`});
 o+=`<text x="${xl}" y="203" text-anchor="middle" fill="#ffe9e6">${esc(me())}</text><text x="${xr}" y="203" text-anchor="middle" fill="#ffe9e6">${esc(you())}</text>`;
 s.setAttribute('viewBox',`0 0 ${w} ${H}`);s.innerHTML=o;
 s.setAttribute('aria-label',`Two houses joined by a string of lanterns. ${st.filter(d=>d.n===4).length} of the last ${n} days are fully lit.`)}

/* ---------- sharing one question on WhatsApp ---------- */
// a plain link: WhatsApp opens with the text ready, and nothing is sent before the person chooses the chat
const share=t=>`<a class="wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-9l-5 4v-4H4z"/></svg>Discuss on WhatsApp</a>`;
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
 const v=V.today,w=waiting(),n=games.total-games.done('me'),gw=games.waiting();
 const st=api.push?api.push.state():'none',bell=st==='ask'||st==='install'?`<section class="bell"><p>${st==='ask'?`Know when ${esc(you())} has answered.`:TELL.install}</p>${st==='ask'?'<button class="go" data-do="notify">Turn on notifications</button>':''}</section>`:'';
 return `${bell}<section><h2 class="st">Five questions</h2>${five(v)}</section><section><h2 class="st">Today’s photo</h2><p class="by">Two pictures at the same moment: your face, and what you are looking at.</p>${photo(v)}</section>
 <section><h2 class="st">Also today</h2>${w.slice(0,3).map(id=>qli(id,1)).join('')}${w.length>3?`<p class="by">And ${plural(w.length-3,'more quiz').replace('quizs','quizzes')} waiting for you.</p>`:''}<div class="li"><div><b>${n?plural(n,'puzzle')+' to finish':'All your puzzles are done'}</b><span>${gw?`${esc(you())} is waiting for you in ${plural(gw,'game')}.`:`${esc(you())} has finished ${games.done('you')} of ${games.total}.`}</span></div><a class="bt" href="#games">Games</a></div></section>
 <section><h2 class="st">Ask ${esc(you())} something</h2><p class="by">Your question becomes the fifth one on the next free day. It stays a surprise until then.</p>
 <input type="text" id="own" maxlength="200" aria-label="Your question" placeholder="What have you always wanted to ask?" value="${esc(ls.get(key('own'),''))}">
 <div class="row"><button data-do="ask">Ask it</button></div>
 ${V.asked.map(a=>`<p class="by" style="margin-top:12px">${esc(day(a.at,{weekday:'long'}))}: ${esc(a.t)}</p>`).join('')}</section>`}
function journal(){
 if(!V.journal.length)return `<section><h2 class="q">Your first page is being written today.</h2><p class="by">Every day lands here, with both sets of answers and both photos.</p></section>`;
 return V.journal.map((v,n)=>{
  const part=(k,draw,name)=>{const p=v[k];if(p.open||late===k+v.d)return draw(v);if(p.mine)return seal(`${you()} has not sent ${name}`,'Yours stays sealed until then.');
   return `${p.theirsIn?seal(`${you()} sent ${name}, you did not`,'It is never too late to open it.'):''}<div class="row"><button data-do="late" data-d="${v.d}" data-k="${k}">${k==='five'?'Answer the five questions':'Add my photo'}</button></div>`};
  const p=part('photo',photo,'a photo'),q=part('five',five,'five answers');
  return `<article><h2>${esc(day(v.at))}</h2><p class="by">${v.kept?'A full lantern':v.n===4?'Completed late':v.n+' of 4 pieces'}</p>${p}${v.five.open?`<details ${n?'':'open'}><summary>Five questions</summary>${q}</details>`:`<div style="margin-top:22px">${q}</div>`}</article>`}).join('')}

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
const back=t=>`<button class="back" data-do="back">Back to ${esc(t)}</button>`;
const bar=(i,n)=>`<div class="bar" aria-hidden="true">${Array.from({length:n},(_,k)=>`<i class="${k<i?'on':k===i?'now':''}"></i>`).join('')}</div>`;
function quizzes(){
 if(G&&G.g==='play'&&packs[G.id])return back(packs[G.id].theme)+playQuiz();
 if(G&&G.g==='cat'){const c=Bank.themes.find(c=>c[0]===G.k);if(c)return back('all themes')+`<h2 class="q">${esc(c[1])}</h2>${c[2].map((q,i)=>qli(c[0]+'-'+i)).join('')}`}
 const w=waiting(),f=fresh();
 return `${w.length?`<section><h2 class="st">${esc(you())} is waiting for you</h2>${w.map(id=>qli(id,1)).join('')}</section>`:''}${f.length?`<section><h2 class="st">New results</h2>${f.map(id=>qli(id,1)).join('')}</section>`:''}
 <section><div class="hd"><h2 class="st">Pick a theme</h2><button data-do="surprise">Surprise me</button></div><div class="themes">${Bank.themes.map(([k,t,Q],i)=>{const n=Q.filter((q,j)=>quizOf(k+'-'+j).runs>1||quizOf(k+'-'+j).open).length;return `<button data-do="cat" data-k="${k}" class="l${(i+(i>>2))%4}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[k]}"/></svg><b>${esc(t)}</b><span>${n?`${n} of ${Q.length} played`:`${Q.length} quizzes`}</span></button>`}).join('')}</div></section>`}
function playQuiz(){
 const p=packs[G.id],q=quizOf(G.id),n=p.items.length,know=p.kind==='know';
 if(q.open&&!G.again)return result(p,q);
 if(q.mine&&!q.open)return `<h2 class="q">${esc(p.title)}</h2>${seal('Your answers are sealed',`The result appears when ${you()} has played too.`)}<div class="row"><button data-do="surprise">Another quiz</button></div>`;
 const i=know?G.h.length:G.a.length,guess=know&&G.a.length>G.h.length;
 if(i>=n)return `${bar(n,n)}<h2 class="q">${q.theirsIn?`Done. Ready to compare with ${esc(you())}?`:'Done. Seal your answers?'}</h2><div class="row"><button class="go" data-do="send">${q.theirsIn?'Show the result':'Seal and send'}</button><button data-do="undo">Previous</button></div>`;
 const it=p.items[i],undo=G.a.length?'<div class="row"><button data-do="undo">Previous</button></div>':'';
 if(know)return `${bar(i,n)}<p class="by">Question ${i+1} of ${n}. ${guess?`<b class="gs">Now guess ${esc(you())}</b>`:'About you'}</p><h2 class="q">${esc(ask(it[0],guess?pos(you()):'your'))}</h2><div class="opts ${guess?'guess':''}">${it[1].map((o,k)=>`<button data-do="pick" data-k="${k}">${esc(o)}</button>`).join('')}</div>${undo}`;
 if(p.kind==='pair')return `${bar(i,n)}<p class="by">${esc(p.title)}. Do not think, just choose.</p><div class="opts pair">${it.map((o,k)=>`<button data-do="pick" data-k="${k}">${esc(o)}</button>`).join('')}</div>${undo}`;
 return `${bar(i,n)}<p class="by">Who is more likely to…</p><h2 class="q">${esc(it)}?</h2><div class="opts pair">${[V.me,1-V.me].map(k=>`<button data-do="pick" data-k="${k}">${k===V.me?'Me':esc(you())}</button>`).join('')}</div>${undo}`}
// "Sam's comfort food", the real answer, and what the other one thought
const line=(it,who,a,by,g)=>`*${ask(it[0],pos(who))}*\n${it[1][a]} (${g===a?by+' knew':by+' guessed: '+it[1][g]})`;
function result(p,q){
 const n=q.items.length,m=q.mine,t=q.theirs,s=seen();if(s[p.id]!==q.runs){s[p.id]=q.runs;ls.set(key('seen'),s)}
 const again='<div class="row" style="margin-top:26px"><button data-do="again">Play it again</button><button data-do="surprise">Another quiz</button></div>';
 if(p.kind==='know'){const a=hits(m.g,t.a),b=hits(t.g,m.a),x=(a+b)/(2*n);
  return `<h2 class="q">${x>.8?'You know each other by heart.':x>.5?'You two pay attention.':x>.25?'Good, with room for surprises.':'So much left to discover.'}</h2><div class="score"><div><span class="big">${a}/${n}</span><span>You guessed ${esc(you())}</span></div><div><span class="big">${b}/${n}</span><span>${esc(you())} guessed you</span></div></div>
  ${q.items.map((it,i)=>{const o=k=>esc(it[1][k]);return `<div class="res"><b>${esc(ask(it[0],'your'))}</b><span>${o(m.a[i])}. ${t.g[i]===m.a[i]?`<em class="ok">${esc(you())} knew.</em>`:`${esc(you())} guessed: ${o(t.g[i])}.`}</span><b class="sub">${esc(ask(it[0],pos(you())))}</b><span>${o(t.a[i])}. ${m.g[i]===t.a[i]?'<em class="ok">You knew.</em>':`You guessed: ${o(m.g[i])}.`}</span>${share(line(it,me(),m.a[i],you(),t.g[i])+'\n\n'+line(it,you(),t.a[i],me(),m.g[i]))}</div>`}).join('')}${again}`}
 const a=hits(m.a,t.a),who=k=>k===V.me?'you':you();
 return `<div class="big">${a}/${n}</div><h2 class="q" style="margin-top:10px">${a===n?'The same answer every time.':a>=n*.6?'Very much in tune.':a>=n*.35?'A little of both.':'Opposites, clearly.'}</h2>
 ${q.items.map((it,i)=>{const same=m.a[i]===t.a[i];return p.kind==='pair'?`<div class="res">${same?`<span class="ok">Both: ${esc(it[m.a[i]])}</span>`:`<b>${esc(it[0])} or ${esc(it[1][0].toLowerCase()+it[1].slice(1))}</b><span>You: ${esc(it[m.a[i]])}. ${esc(you())}: ${esc(it[t.a[i]])}.</span>`}${share(both(it[0]+' or '+it[1][0].toLowerCase()+it[1].slice(1)+'?',it[m.a[i]],it[t.a[i]]))}</div>`:`<div class="res"><b>${esc(cap(it))}</b><span class="${same?'ok':''}">${same?`You agree: ${esc(who(m.a[i]))}.`:(m.a[i]===V.me?'You both said “me”.':'You each named the other.')}</span>${share(both('Who is more likely to '+it+'?',V.names[m.a[i]],V.names[t.a[i]]))}</div>`}).join('')}${again}`}

/* ---------- games, drawn by games.js ---------- */
const games=makeGames({V:()=>V,you,esc,ls,key,left,render,toast,act,share,pair:both,active:()=>tab()==='games'&&G&&games.all[G.g]?G.g:null});
const play=()=>G&&games.all[G.g]?back('games')+games.all[G.g].draw():`<section>${games.list()}</section>`;

/* ---------- drawing the page ---------- */
function headline(){const v=V.today,a=v.five,b=v.photo;
 if(v.n===4)return 'Today’s lantern is lit.';if(a.mine&&b.mine)return `Sealed until ${you()} ${a.theirsIn?'takes a photo':b.theirsIn?'answers':'is done too'}.`;
 if(a.mine)return b.theirsIn?`${pos(you())} photo waits for yours.`:'Now, a photo.';if(b.mine)return a.theirsIn?`${you()} has answered. Your turn.`:'Five questions to go.';
 return a.theirsIn||b.theirsIn?`${you()} was here. Your turn.`:'Five questions and a photo'}
function render(){
 if(!V)return;const t=tab(),e=document.activeElement,f=e&&$('#main').contains(e)?(e.id?'#'+CSS.escape(e.id):e.dataset.do?`[data-do="${e.dataset.do}"]${e.dataset.k!=null?`[data-k="${e.dataset.k}"]`:''}`:''):'';
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('#scene').style.display=t==='today'?'':'none';$('#sky').style.paddingBottom=t==='today'?'':'24px';
 $('#head').textContent=t==='games'?'Six games for two':t==='quizzes'?'How well do you two match?':t==='journal'?'Every day you both kept':headline();
 const st=V.streak?plural(V.streak,'day')+' in a row':'Light a lantern together';
 $('#sub').textContent=t==='games'?`A new puzzle opens once you and ${you()} have both finished.`:t==='quizzes'?`${Object.keys(packs).length} quizzes in ${Bank.themes.length} themes. Play whenever you are awake.`:t==='journal'?st+'.':`${st}. New day in ${left()}.`;
 $('#main').innerHTML=({today,quizzes,games:play,journal})[t]();scene();
 if(f){const n=$('#main').querySelector(f);if(n)n.focus({preventScroll:true})}}
let tt;function toast(m){const e=$('#toast');if(!e)return;e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2600)}
async function load(){try{V=await api.load();render()}catch(e){toast('No connection. Trying again soon.')}}
async function act(type,v,ok){if(busy)return false;busy=true;act.err=null;try{V=await api.act(type,v);if(ok)toast(ok);return true}catch(e){act.err=e;if(!e.code)toast(e.user?e.message:'Not saved. Check your connection and try again.');return false}finally{busy=false}}
const below=()=>$('#sky').offsetHeight+$('#sky').offsetTop,keep=()=>ls.set(key('g'),G);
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
 undo(){(packs[G.id].kind==='know'&&G.a.length===G.h.length?G.h:G.a).pop();keep();render()},
 async send(){const p=packs[G.id];if(await act('quiz',{id:G.id,a:G.a,g:p.kind==='know'?G.h:null},quizOf(G.id).theirsIn?'':'Sealed'))go({g:'play',id:G.id,a:[],h:[]})},notify:togglePush,...games.do};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)DO[b.dataset.do](b)});
document.addEventListener('submit',e=>{if(e.target.id==='digf'){e.preventDefault();DO.dig()}});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset.d;if(t.id==='own')ls.set(key('own'),t.value);else if(t.tagName==='TEXTAREA'){const a=draft(d);a[t.dataset.i]=t.value;ls.set(key('a'+d),a)}else if(t.classList.contains('cap')){shot(d).text=t.value;ls.set(key('ph'+d),shot(d))}});
document.addEventListener('change',async e=>{const t=e.target;if(t.type!=='file'||!t.files[0])return;const d=t.dataset.d,s=shot(d);
 try{s[t.dataset.k]=await shrink(t.files[0]);ls.set(key('ph'+d),s);render()}catch{toast('This picture cannot be read. Try a JPEG or PNG.')}});
document.addEventListener('keydown',e=>{if(!V||e.ctrlKey||e.metaKey||e.altKey||$('#dlg').open||e.target.matches('input,textarea'))return;games.press(e)});
// smaller photo, upright, without its location data
async function shrink(f){const u=URL.createObjectURL(f),i=new Image();try{i.src=u;await i.decode();const m=api.photo||1600,k=Math.min(1,m/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);c.getContext('2d').drawImage(i,0,0,c.width,c.height);let q=.84,o;do o=c.toDataURL('image/jpeg',q);while(o.length*.75>(api.maxBytes||9e5)&&(q-=.1)>.3);return o}finally{URL.revokeObjectURL(u)}}
// notifications exist only in the real app, where the server can send them
const TELL={on:'Notifications are on for this device.',ask:'Get a notification when it is your turn.',blocked:'Notifications are blocked. Allow them for this app in your phone settings.',install:'On iPhone, first tap Share, then “Add to Home Screen”, and open Meanwhile from there.'};
function pushBox(){const s=api.push?api.push.state():'none',b=$('#push');$('#tell').hidden=s==='none';if(s==='none')return;$('#tell p').textContent=TELL[s];b.hidden=s!=='on'&&s!=='ask';b.textContent=s==='on'?'Turn off':'Turn on'}
async function togglePush(){try{const s=await api.push[api.push.state()==='on'?'off':'on']();if(s==='blocked')toast('Notifications are blocked in your phone settings.')}catch{toast('Notifications could not be turned on. Try again.')}pushBox();render()}
$('#push').onclick=togglePush;document.addEventListener('mw-push',()=>{pushBox();if(!document.activeElement.matches('textarea,input'))render()});
$('#names').onclick=()=>{if(!V)return;pushBox();$('#n0').value=V.names[0];$('#n1').value=V.names[1];$('#dlg').showModal()};
$('#dlg').addEventListener('close',async()=>{if($('#dlg').returnValue==='ok'&&await act('names',{names:[$('#n0').value,$('#n1').value]}))render();$('#dlg').returnValue=''});
addEventListener('hashchange',()=>{late=null;games.leave();render();if(scrollY>below())scrollTo(0,below())});
const size=new ResizeObserver(scene);size.observe($('#sky'));
// other person's news, and the change of day, without disturbing what is being typed
async function refresh(){if(document.hidden||busy||!V||document.activeElement.matches('textarea,input'))return;const old=V.rev,d=V.today.d;try{const n=await api.load();if(busy)return;V=n;if(n.today.d!==d)games.reset();if(n.rev!==old||n.today.d!==d)render()}catch{}}
setInterval(refresh,2e4);document.addEventListener('visibilitychange',refresh);document.addEventListener('mw-refresh',refresh);
api.start(async()=>{G=null;late=null;shots={};try{V=await api.load()}catch{return toast('No connection. Try again in a moment.')}games.reset();G=ls.get(key('g'),null);render()});
}
