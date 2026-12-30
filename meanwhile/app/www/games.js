// The games. Each one has draw() for its screen, and may have key(k) for a physical keyboard.
// Unfinished crosswords and sudokus stay on this device; results go through c.act().
const makeGames=c=>{
const {esc,ls}=c,P=()=>c.V().play,num=g=>P()[g].n,up=c.render;let st={},typed='',sel=[],mix=null,last='',sure=false;
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const prog=(g,init)=>{const k=c.key('p:'+g+':'+num(g));return st[k]||(st[k]=ls.get(k,null)||init())};
const keep=g=>{const k=c.key('p:'+g+':'+num(g));ls.set(k,st[k])};
const btn=(d,k,t,cl='',x='')=>`<button data-do="${d}" data-k="${k}" class="${cl}" ${x}>${t}</button>`;
const board=(best={},enter=true)=>`<div class="keys">${['qwertyuiop','asdfghjkl','zxcvbnm'].map((r,i)=>`<div>${i===2&&enter?btn('enter','','Enter','w go'):''}${[...r].map(x=>btn('key',x,x,x in best?'m'+best[x]:'')).join('')}${i===2?btn('del','','Delete','w'):''}</div>`).join('')}</div>`;
const checks=o=>o.h?`, with ${o.h} ${o.h===1?'check':'checks'}`:'',slips=x=>x?x+(x===1?' mistake':' mistakes'):'no mistake';
// a result in a few words
const cap=t=>t[0].toUpperCase()+t.slice(1);
const res={draw:o=>o.x?`“${o.x}”`:'finished',half:o=>`${o.x} placed, ${slips(o.miss)}`,dig:o=>`${o.x} m`,word:o=>o.won?`${o.x} of 6`:'missed',groups:o=>o.won?slips(o.x):'missed',mini:o=>clock(o.s)+checks(o),sudoku:o=>clock(o.s)+checks(o),letters:o=>`${o.x} points`};
// "Help me": the progress in words, ready for WhatsApp. It never holds the solution.
const mono=l=>'```'+l.join('\n')+'```';
const progress={
 half:v=>[`*${v.world}*`,...v.places.map((p,x)=>`${p}: ${v.rows.map(l=>l[x]?l[x].t:'?').join(', ')}`),v.turn?'I still have to think about my clues.':'My clues give me nothing more for now.'],
 dig(v){const q=v.digs[v.count];return [q?`I need a rare answer for: *${q.q}*`:'',v.count?`So far: ${v.digs.slice(0,v.count).map(d=>d.mine.d+' m').join(', ')}`:'']},
 word:v=>[...v.rows.map(r=>r.m.map(m=>['\u2B1C','\u{1F7E8}','\u{1F7E9}'][m]).join('')+' '+r.g.toUpperCase()),v.rows.length?'\u{1F7E9} right place, \u{1F7E8} elsewhere in the word':'I have not tried anything yet.',`${v.tries-v.rows.length} of ${v.tries} tries left.`],
 groups:v=>[...v.solved.map(x=>`\u2705 ${x.t}: ${x.w.map(w=>w.toLowerCase()).join(', ')}`),`Still to sort: ${v.left.map(x=>x.w.toLowerCase()).join(', ')}`,`${v.max-v.miss} ${v.max-v.miss===1?'mistake':'mistakes'} left.`],
 mini(v){const p=mini.state(),S=slots(),cur=mini.slot(S,p),pat=s=>s.cells.map(x=>p.v[x]?p.v[x].toUpperCase():'\u00B7').join(' '),say=s=>`${s.n} ${s.d?'down':'across'}: ${s.t.replace(/_+/g,'\u2026')} (${pat(s)})`,open=S.L.filter(s=>s.cells.some(x=>!p.v[x])).sort((a,b)=>a.d-b.d||a.n-b.n);
  return [mono([0,1,2,3,4].map(r=>[0,1,2,3,4].map(k=>v.grid[r*5+k]==='#'?'#':p.v[r*5+k].toUpperCase()||'\u00B7').join(' '))),`I am on ${say(cur)}`,...(open.some(s=>s!==cur)?['Also missing:',...open.filter(s=>s!==cur).map(say)]:[])]},
 letters:v=>[`Letters: *${v.l[0].toUpperCase()}* ${[...v.l.slice(1)].map(x=>x.toUpperCase()).join(' ')} (every word needs ${v.l[0].toUpperCase()})`,v.found.length?`${v.score} points, ${v.found.length} of about ${v.count} words: ${v.found.join(', ')}`:'No word found yet.'],
 sudoku(){const v=sudoku.state().v,L=[];for(let r=0;r<9;r++){if(r&&r%3===0)L.push('------+-------+------');L.push([0,1,2].map(b=>[0,1,2].map(k=>v[r*9+b*3+k]||'.').join(' ')).join(' | '))}return [mono(L),`${v.filter(x=>!x).length} cells left.`]}};
function help(g){const v=P()[g];if(v.done)return'';const y=c.you();
 return `<div class="sos">${c.share([`\u{1F6DF} Help me with ${all[g].name} (${g==='dig'?'round':'puzzle'} ${v.n+1})`,...progress[g](v),'A hint please, not the answer!'].filter(Boolean).join('\n'),true)}<p class="by">${g==='half'?`Sends the board on WhatsApp, without your clues.`:v.theirsDone?`Sends your progress on WhatsApp, so ${esc(y)} can give you a hint.`:`Sends your progress on WhatsApp. ${esc(y)} has not finished this one, so it also shows them part of it.`}</p></div>`}
// the other person, what happens next, and the puzzle before this one
const together=g=>g==='draw'||g==='half';
function foot(g,extra=''){const v=P()[g],y=c.you(),L=v.last;
 const t=g==='draw'||g==='half'&&!v.theirs?'':v.theirs?`${y}: ${res[g](v.theirs)}.`:v.theirsDone?`${y} has finished and is waiting for you.`:v.theirsOn?`${y} is in the middle of it.`:`${y} has not finished yet.`;
 const n=!v.done?'':v.theirsDone?`The next one arrives in ${c.left()}.`:`This one stays until ${y} has finished too. The next one follows on the new day.`;
 const more=!L?'':g==='half'?L.table.map(([p,l])=>`<b>${esc(p)}</b>: ${l.map(esc).join(', ')}`).join('<br>'):g==='word'?`The word was “${esc(L.word)}”.`:g==='groups'?L.groups.map(x=>`<b>${esc(x.t)}</b>: ${x.w.map(w=>esc(w.toLowerCase())).join(', ')}`).join('<br>'):g==='dig'?L.digs.map(d=>`<b>${esc(d.q)}</b>: ${[c.V().me,1-c.V().me].map(i=>`${esc(c.V().names[i])} ${esc(cap(d.a[i].t))}, ${d.a[i].d} m`).join('. ')}`).join('<br>'):g==='letters'?L.words.map(w=>L.found.includes(w)?`<b>${esc(w)}</b>`:esc(w)).join(', ')+'<br>In bold: found by one of you.':'';
 return (g==='mini'||g==='draw'?'':help(g))+`<div class="them">${t?`<b>${esc(t)}</b>`:''}${extra}${n?`<p class="by">${esc(n)}</p>`:''}${L&&g!=='draw'?`<details><summary>${g==='dig'?'Round':'Puzzle'} ${L.n+1}: you ${esc(res[g](L.mine))}, ${esc(y)} ${esc(res[g](L.theirs))}</summary>${more?`<p class="by">${more}</p>`:''}</details>`:''}</div>`}
const finished=(v,title)=>`<h2 class="q">${title} in ${clock(v.mine.s)}${checks(v.mine)}.</h2>`;

/* ---------- dig ---------- */
// a cut through the ground: one shaft per question, as deep as the answer is rare
const ground=v=>{const s=(a,cl)=>a?`<i class="${cl}" style="height:${Math.max(a.d,1)}%"><b>${a.d}</b></i>`:'';
 return `<div class="ground" role="img" aria-label="${esc(v.digs.map((d,i)=>d.mine?`Question ${i+1}: you ${d.mine.d} metres${d.theirs?`, ${c.you()} ${d.theirs.d} metres`:''}`:'').filter(Boolean).join('. ')||'Nothing dug yet')}">${v.digs.map((d,i)=>`<div class="${!v.done&&i===v.count?'now':''}"><span>${i+1}</span><div>${s(d.mine,'me')}${s(d.theirs,'them_')}</div></div>`).join('')}</div>`};
const said=d=>d<=10?'Barely a scratch.':d<35?'A small hole.':d<60?'Getting deep.':d<85?'Deep underground.':'Treasure depth!';
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const tag=a=>a.no?' <em class="no">refused</em>':a.un?' <em>not on the list</em>':'';
const dig={name:'Dig',line:'Five questions. Give the answer nobody thinks of.',
 state:()=>prog('dig',()=>({see:0,pend:'',v:''})),
 text(){const v=P().dig;return v.count?`${v.count} of 5 answered.`:v.theirsDone?`${c.you()} has finished. Your turn.`:dig.line},
 draw(){const v=P().dig,p=dig.state(),y=c.you(),i=v.count,see=Math.min(p.see,i);
  if(see<i){const d=v.digs[see],m=d.mine;
   return `<p class="by">Question ${see+1} of 5. ${esc(d.q)}</p><h2 class="q" style="margin-bottom:0">${esc(cap(m.t))}</h2><div class="big deep">${m.d} m</div><p><b>${said(m.d)}</b> ${m.un?`It was not on the list, so ${esc(y)} can refuse it.`:`${nth(d.rank+1)} most popular out of ${d.of}.`}</p><p class="by">Everybody says: ${esc(cap(d.top))}. Hardly anybody says: ${esc(cap(d.low))}.</p><div class="row"><button class="go" data-do="nextdig">${see===4?'See the result':'Next question'}</button></div>${ground(v)}`}
  if(!v.done){const q=v.digs[i].q;
   return `<p class="by">Question ${i+1} of 5. The fewer people think of your answer, the deeper you dig.</p><h2 class="q">${esc(q)}</h2>${p.pend?`<div class="an pend"><p>“${esc(p.pend)}” is not on my list. If it is a real answer, it counts for 75 m, but ${esc(y)} can refuse it later.</p><div class="row"><button class="go" data-do="suredig">It is real, count it</button><button data-do="otherdig">Try another</button></div></div>`:`<form id="digf" autocomplete="off"><input type="text" id="digin" maxlength="60" autocapitalize="none" aria-label="Your answer" placeholder="Not the obvious one" value="${esc(p.v)}"><button class="go">Dig</button></form>`}${ground(v)}${foot('dig')}`}
  const both=v.theirsDone,a=v.mine.x,b=both?v.theirs.x:0;
  return `<h2 class="q">${both?(a===b?`A draw at ${a} m.`:a>b?`You dug ${a-b} m deeper than ${esc(y)}.`:`${esc(y)} dug ${b-a} m deeper than you.`):`You dug ${a} m in total.`}</h2>${both?`<div class="score"><div><span class="big">${a} m</span><span class="kme">You</span></div><div><span class="big">${b} m</span><span class="kth">${esc(y)}</span></div></div>`:''}${ground(v)}
  ${v.digs.map((d,k)=>`<div class="res"><b>${esc(d.q)}</b><span>You: ${esc(cap(d.mine.t))}, ${d.mine.d} m${tag(d.mine)}</span>${d.theirs?`<span>${esc(y)}: ${esc(cap(d.theirs.t))}, ${d.theirs.d} m${tag(d.theirs)}</span>`:''}<span>Everybody says: ${esc(cap(d.top))}. Hardly anybody: ${esc(cap(d.low))}.</span>${d.theirs&&d.theirs.un?`<button data-do="nodig" data-k="${k}">${d.theirs.no?'Accept it after all':'Refuse this answer'}</button>`:''}${d.theirs?c.share(c.pair('Dig: '+d.q,`${cap(d.mine.t)} (${d.mine.d} m)`,`${cap(d.theirs.t)} (${d.theirs.d} m)`)):''}</div>`).join('')}${foot('dig')}`},
 async send(t,sure){const p=dig.state(),i=P().dig.count;p.v=t;if(!t.trim())return c.toast('Write an answer first.');
  if(await c.act('dig',{n:num('dig'),i,t,sure})){p.v='';p.pend=''}else if(c.act.err&&c.act.err.code==='unlisted')p.pend=t.trim();else return;keep('dig');up()},
 key(){}};

/* ---------- drawing for two ---------- */
// lines arrive as {c,w,d} from the server; the ones being drawn here are {c,w,p}, points on a square of 1000
const dOf=x=>x.d||'M'+x.p[0]+' '+x.p[1]+'L'+(x.p.length>2?x.p.slice(2).join(' '):x.p.join(' '));
const line=(x,o)=>{const k=o.inks[x.c];return `<path d="${dOf(x)}${x.w===3?'z':''}" fill="${x.w===3?k:'none'}" stroke="${k}" stroke-width="${o.pens[x.w]||o.pens[0]}" stroke-linecap="round" stroke-linejoin="round"/>`};
const sheet=(o,ls_,label,x='')=>`<svg class="sheet" viewBox="0 0 1000 1000" ${x} role="img" aria-label="${esc(label)}"><rect width="1000" height="1000" fill="${o.paper}"/>${ls_.filter(Boolean).flat().map(l=>line(l,o)).join('')}</svg>`;
const long=l=>l.reduce((n,x)=>{for(let i=2;i<x.p.length;i+=2)n+=Math.hypot(x.p[i]-x.p[i-2],x.p[i+1]-x.p[i-1]);return n},0);
const INKN=['Plum','Red','Peach','Yellow','Green','Blue','Violet','Brown','White'],PENN=['Thin','Medium','Thick','Filled shape'];
let pen=null; // the line under the finger
const draw={name:'Drawing for two',line:'You each start a drawing. The other one finishes it.',
 state(){const p=prog('draw',()=>({l:[],c:0,w:1,t:'',s:0})),s=P().draw.step;if(p.s!==s){p.s=s;p.l=[];keep('draw')}return p},
 text(){const v=P().draw,y=c.you();return v.step===2?`Waiting for ${y} to finish yours.`:v.step===1?(v.turn?`${y} has started one for you to finish.`:`Your start is with ${y}. Theirs is on its way.`):v.theirsIn?`${y} has started one. Start yours to see it.`:draw.line},
 ended(){return `Both drawings are ready. Next one in ${c.left()}.`},
 pad(v,under){const p=draw.state(),max=v.ink[v.step],used=long(p.l),o=v;
  return `<div class="studio"><div><svg class="sheet pad_" id="pad" viewBox="0 0 1000 1000" role="img" aria-label="Your drawing. Draw with a finger or the mouse."><rect width="1000" height="1000" fill="${v.paper}"/>${under.map(l=>line(l,o)).join('')}<g id="mine">${p.l.map(l=>line(l,o)).join('')}</g></svg>
  <div class="gauge" role="img" aria-label="Ink left"><i id="inkbar" style="width:${Math.max(0,100-used/max*100).toFixed(1)}%"></i></div><p class="by" id="inkt">${draw.left(used,max)}</p></div>
  <div class="tools"><div class="inks" role="group" aria-label="Colours">${v.inks.map((k,i)=>`<button data-do="ink" data-k="${i}" aria-pressed="${p.c===i}" aria-label="${INKN[i]}" style="--k:${k}"></button>`).join('')}</div>
  <div class="pens" role="group" aria-label="Pens">${PENN.map((t,i)=>`<button data-do="pen" data-k="${i}" aria-pressed="${p.w===i}" aria-label="${t}"><svg viewBox="0 0 40 40" aria-hidden="true">${i===3?'<path d="M8 27 15 9l17 7-4 16z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>':`<path d="M8 28q7-22 12-8t12-8" fill="none" stroke="currentColor" stroke-width="${[3,6,12][i]}" stroke-linecap="round"/>`}</svg></button>`).join('')}</div>
  <div class="row"><button data-do="unline" ${p.l.length?'':'disabled'}>Undo</button><button data-do="wipe" ${p.l.length?'':'disabled'}>Clear</button></div></div></div>`},
 left:(u,m)=>u>=m*.995?'No ink left. Undo a line to get some back.':u>m*.75?'Not much ink left.':'',
 draw(){const v=P().draw,p=draw.state(),y=c.you(),A=c.V().art||[],my=c.V().me;let h='';
  if(v.step===0)h=`<p class="by">Drawing ${v.n+1}. Start it, and ${esc(y)} will finish it without knowing what it was meant to be.</p><h2 class="q">Draw ${esc(v.q)}</h2>${draw.pad(v,[])}<div class="row"><button class="go" data-do="sendstart">Send it to ${esc(y)}</button></div>${v.theirsIn?c.seal(`${y} has started one for you`,'Send yours to open it.'):''}`;
  else if(v.step===1&&!v.theirStart)h=`<h2 class="q">Your start is on its way</h2><p class="by">You drew ${esc(v.q)}. ${esc(y)} finishes it, and you finish theirs.</p>${sheet(v,[v.start],'The start you drew','style="max-width:320px"')}${c.seal(`${y} has not sent a start yet`,'It opens here as soon as it arrives.')}`;
  else if(v.step===1)h=`<p class="by">${esc(y)} started this. What was it meant to be? You decide.</p><h2 class="q">Finish ${esc(c.pos(y))} drawing</h2>${draw.pad(v,v.theirStart)}<label class="cm" for="dtitle" style="margin-top:18px">Give it a title</label><input type="text" id="dtitle" maxlength="60" placeholder="Anything you like" value="${esc(p.t)}"><div class="row"><button class="go" data-do="sendend">It is finished</button></div>`;
  else{const fig=(i,ls_,t,by)=>`<figure class="art"><div>${sheet(v,ls_,t||'Drawing without a title')}</div><figcaption><span><b>${esc(t||'No title')}</b><span>${by}</span></span></figcaption>${v.theirs?draw.send(v.n,i):''}</figure>`;
   h=`<h2 class="q">${v.theirs?'Two drawings, four hands':`Finished. Now it is ${esc(c.pos(y))} turn`}</h2><div class="two">${v.theirs?fig(my,[v.start,v.theirFinish],v.theirTitle,`You started with ${esc(v.q)}. ${esc(y)} finished it.`):''}${fig(1-my,[v.theirStart,v.finish],v.title,`${esc(y)} started with ${esc(v.theirQ)}. You finished it.`)}${v.theirs?'':c.seal('Your own drawing is still sealed',`It opens when ${y} has finished it.`)}</div>`}
  const old=A.filter(a=>a.n!==v.n);
  return h+foot('draw')+(old.length?`<section style="margin-top:44px"><h2 class="st">Your drawings</h2><div class="wall">${old.map(a=>draw.pair(a)).join('')}</div></section>`:'')},
 // the two drawings of one round, as pictures. t[i] is the title of the one that person i started
 pair:a=>[0,1].map(i=>`<figure><img loading="lazy" src="${esc(c.art(a.n,i))}" alt="${esc(a.t[i]||'Drawing without a title')}"><figcaption><span><b>${esc(a.t[i]||'No title')}</b><span>${esc(c.V().names[i])} started, ${esc(c.V().names[1-i])} finished</span></span></figcaption></figure>`).join(''),
 send:(n,i)=>navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.png',{type:'image/png'})]})?`<button data-do="sendart" data-n="${n}" data-k="${i}">Send the picture</button>`:'',
 // drawing itself: one finger, points at least a few units apart, and never more ink than allowed
 at(e){const b=document.getElementById('pad').getBoundingClientRect(),f=(v,a,s)=>Math.max(0,Math.min(1000,Math.round((v-a)/s*1000)));return[f(e.clientX,b.left,b.width),f(e.clientY,b.top,b.height)]},
 down(e){const v=P().draw,p=draw.state();if(pen||e.button)return;if(long(p.l)>=v.ink[v.step]*.995)return c.toast('No ink left. Undo a line to get some back.');if(p.l.length>=600)return c.toast('That is a lot of lines. Undo one first.');
  e.preventDefault();sure=false;const x={c:p.c,w:p.w,p:draw.at(e)};pen={id:e.pointerId,x,left:v.ink[v.step]-long(p.l),v};try{e.target.setPointerCapture(e.pointerId)}catch{}
  const m=document.getElementById('mine');m.insertAdjacentHTML('beforeend',line(x,v));pen.e=m.lastElementChild},
 move(e){if(!pen||e.pointerId!==pen.id)return;const q=pen.x.p;for(const k of e.getCoalescedEvents&&e.getCoalescedEvents().length?e.getCoalescedEvents():[e]){const a=draw.at(k),d=Math.hypot(a[0]-q[q.length-2],a[1]-q[q.length-1]);if(d<7||d>pen.left)continue;pen.left-=d;q.push(...a)}
  pen.e.setAttribute('d',dOf(pen.x)+(pen.x.w===3?'z':''));const m=pen.v.ink[pen.v.step],u=m-pen.left;document.getElementById('inkbar').style.width=Math.max(0,100-u/m*100)+'%';document.getElementById('inkt').textContent=draw.left(u,m)},
 up(e){if(!pen||e&&e.pointerId!==pen.id)return;const p=draw.state();p.l.push(pen.x);pen=null;keep('draw');up()},
 async done(k){const p=draw.state();if(!p.l.length)return c.toast('Draw something first.');if(k==='finish'&&!sure){sure=true;return c.toast('Tap once more to seal it.')}
  sure=false;const t=p.t;if(await c.act('draw',{n:num('draw'),k,d:p.l.map(({c,w,p})=>({c,w,p})),t},k==='start'?'Sent':'Sealed')){draw.state();p.t='';keep('draw');up();c.top()}},
 key(){}};

/* ---------- two halves ---------- */
const half={name:'Two halves',line:'One puzzle, and each of you holds half the clues.',
 state:()=>prog('half',()=>({i:null,off:[]})),
 text(){const v=P().half,y=c.you();return !v.put&&v.turn?half.line:v.turn?`${v.put} of 12 placed. Your clues can go further.`:`${v.put} of 12 placed. ${y} has the next clue.`},
 draw(){const v=P().half,p=half.state(),y=c.you(),pick=v.left.flat().find(x=>x.i===p.i),kind=pick?pick.i>>2:-1,bad=(i,x)=>v.bad.some(b=>b[0]===i&&b[1]===x);
  const table=`<div class="plan" role="table" aria-label="${esc(v.world)}">${v.places.map((n,x)=>`<div class="col"><b>${esc(n)}</b>${v.rows.map((r,k)=>{const o=r[x];return o?`<span class="l${k} in_">${esc(o.t)}${v.done?`<small>${o.me?'you':esc(y)}</small>`:''}</span>`:`<button data-do="put" data-k="${x}" data-c="${k}" class="${kind===k&&!bad(pick.i,x)?'can':''}" ${kind===k&&!bad(pick.i,x)?'':'disabled'} aria-label="${esc(v.kinds[k])}, ${esc(n)}">${kind===k?(bad(pick.i,x)?'no':'here'):`<i>${esc(v.kinds[k])}</i>`}</button>`}).join('')}</div>`).join('')}</div>`;
  if(v.done)return `<p class="by">${esc(v.world)}</p><h2 class="q">${v.miss[0]+v.miss[1]?`Solved together, with ${slips(v.miss[0]+v.miss[1])}.`:'Solved together, not one mistake.'}</h2>${table}<div class="two" style="margin-top:26px"><div><h3 class="cl">Your clues</h3><ul class="clues_">${v.clues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><div><h3 class="cl">${esc(c.pos(y))} clues</h3><ul class="clues_">${v.theirClues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>${foot('half')}`;
  return `<p class="by">Puzzle ${v.n+1}. You see the same board, but not the same clues. Neither half is enough.</p><h2 class="q">${esc(v.world)}</h2>
  <p class="state ${v.turn?'on':''}">${v.turn?'Your clues can place something now.':`Nothing more to find with your clues for now. ${v.theirTurn?`It is ${esc(c.pos(y))} turn.`:''}`}</p>
  <div class="clues_">${v.clues.map((x,i)=>btn('cross',i,esc(x),p.off.includes(i)?'off':'',`aria-pressed="${p.off.includes(i)}"`)).join('')}</div><p class="by" style="margin:8px 0 18px;font-size:15px">Tap a clue to cross it out. ${esc(y)} has ${v.theirCount} others.</p>
  ${table}<p class="by hint">${pick?`Now tap the place for “${esc(pick.t)}”.`:'Choose something below, then its place on the board.'}</p>
  <div class="bits">${v.left.map((l,k)=>l.length?`<div role="group" aria-label="${esc(v.kinds[k])}"><b>${esc(v.kinds[k])}</b><div>${l.map(x=>btn('bit',x.i,esc(x.t),'l'+k,`aria-pressed="${p.i===x.i}"`)).join('')}</div></div>`:'').join('')}</div>
  ${v.miss[0]||v.miss[1]?`<p class="by" style="margin-top:14px">Mistakes so far: you ${v.miss[0]}, ${esc(y)} ${v.miss[1]}.</p>`:''}${foot('half')}`},
 async put(x){const v=P().half,p=half.state(),i=p.i,t=v.left.flat().find(o=>o.i===i);if(!t)return;const n=v.put;
  if(await c.act('half',{n:num('half'),i,at:x})){const w=P().half;if(w.put>n){p.i=null;c.toast(w.done?'Solved together':w.put-n>1?'Right, and the last one follows':'Right')}else c.toast('Not there. That counts as a mistake.');keep('half');up();if(w.done)c.top()}},
 key(){}};

/* ---------- word of the day ---------- */
const rows=(r,n,cur='')=>Array.from({length:n},(_,i)=>{const x=r[i],t=!x&&i===r.length?cur:'';return `<div>${[0,1,2,3,4].map(k=>`<i class="${x?'m'+x.m[k]:''}">${esc(x?x.g[k]:t[k]||'')}</i>`).join('')}</div>`}).join('');
const word={name:'Secret word',line:'Five letters, six tries.',
 draw(){const w=P().word,best={};w.rows.forEach(r=>[...r.g].forEach((x,i)=>best[x]=Math.max(best[x]??0,r.m[i])));
  return `<h2 class="q">${w.done?(w.mine.won?`Found in ${w.mine.x}.`:`It was “${esc(w.secret)}”.`):'Five letters, six tries'}</h2><div class="word"><div class="grid">${rows(w.rows,w.done?w.rows.length:w.tries,typed)}</div>${w.done?'':board(best)}
  <div>${w.done?'':'<p class="by">Filled: right place. Dotted: elsewhere in the word.</p>'}${foot('word',w.theirRows?`<div class="grid s">${rows(w.theirRows,w.theirRows.length)}</div>`:'')}</div></div>`},
 async key(k){if(P().word.done)return;if(k==='Enter'){if(typed.length<5)return c.toast('Five letters, please.');if(await c.act('word',{n:num('word'),g:typed}))typed=''}
  else if(k==='Backspace')typed=typed.slice(0,-1);else if(typed.length<5)typed+=k;up()}};

/* ---------- four groups ---------- */
const groups={name:'Four groups',line:'Sixteen words, four hidden links.',
 draw(){const g=P().groups,left=[...g.left];if(mix)left.sort((a,b)=>mix.indexOf(a.p)-mix.indexOf(b.p));sel=sel.filter(p=>left.some(x=>x.p===p));
  const band=(x,cl='')=>`<div class="bandg l${x.lv} ${cl}"><b>${esc(x.t)}</b><span>${x.w.map(w=>esc(w.toLowerCase())).join(', ')}</span></div>`;
  return `<h2 class="q">${g.done?(g.won?(g.miss?'All four, well done.':'All four, not one mistake.'):'So close. Here they are.'):'Find four groups of four'}</h2><div class="four">${g.solved.map(x=>band(x)).join('')}${g.rest.map(x=>band(x,'missed')).join('')}
  ${left.length?`<div class="tiles">${left.map(x=>btn('tile',x.p,esc(x.w.toLowerCase()),x.w.length>8?'long':'',`aria-pressed="${sel.includes(x.p)}"`)).join('')}</div>`:''}</div>
  ${g.done?'':`<p class="by" style="margin-top:14px">${g.max-g.miss===1?'Last chance: one mistake left.':`${g.max-g.miss} mistakes left.`}</p><div class="row"><button class="go" data-do="enter" ${sel.length===4?'':'disabled'}>Submit</button><button data-do="mix">Shuffle</button><button data-do="none" ${sel.length?'':'disabled'}>Clear</button></div>`}
  ${foot('groups')}`},
 async key(k){if(k!=='Enter'||sel.length!==4)return;if(await c.act('groups',{n:num('groups'),g:sel})){const g=P().groups;if(g.near&&!g.done)c.toast('One away.');else{if(!g.near&&!g.done&&g.left.length===16-4*g.solved.length&&sel.every(p=>g.left.some(x=>x.p===p)))c.toast('Not a group.');sel=[]}}up()}};

/* ---------- mini crossword ---------- */
function slots(){const m=P().mini,g=m.grid,L=[];for(let d=0;d<2;d++)for(let i=0;i<5;i++)L.push({d,cells:[0,1,2,3,4].map(j=>d?j*5+i:i*5+j).filter(x=>g[x]!=='#'),t:m.clues[d*5+i]});
 let n=0;const num={};for(let x=0;x<25;x++){const s=L.filter(s=>s.cells[0]===x);if(s.length){num[x]=++n;s.forEach(s=>s.n=n)}}return{L,num}}
const mini={name:'Mini crossword',line:'Ten little clues.',timed:true,
 state:()=>prog('mini',()=>({v:Array(25).fill(''),i:P().mini.grid.search(/[a-z]/),dir:0,s:0,h:0,bad:[]})),
 slot(S,p){return S.L.find(s=>s.d===p.dir&&s.cells.includes(p.i))},
 draw(){const m=P().mini,p=mini.state(),S=slots(),cur=mini.slot(S,p),done=!!m.mine;
  const list=d=>`<div><h3>${d?'Down':'Across'}</h3>${S.L.filter(s=>s.d===d).sort((a,b)=>a.n-b.n).map(s=>btn('clue',S.L.indexOf(s),`<b>${s.n}</b> ${esc(s.t)}`,(!done&&s===cur?'on ':'')+(s.cells.every(x=>p.v[x])?'full':''),done?'disabled':'')).join('')}</div>`;
  return `${done?finished(m,'Solved'):`<div class="hd"><h2 class="q">Mini crossword</h2><span id="clock">${clock(p.s)}</span></div>`}<div class="cross"><div><div class="mini">${[...m.grid].map((x,i)=>x==='#'?'<i></i>':btn('cell',i,`${S.num[i]?`<small>${S.num[i]}</small>`:''}${esc(done?x:p.v[i])}`,(done?'':i===p.i?'sel ':cur.cells.includes(i)?'in ':'')+(p.bad.includes(i)&&!done?'bad':''),`aria-label="Row ${(i/5|0)+1}, column ${i%5+1}${p.v[i]?', '+p.v[i]:''}" ${done?'disabled':''}`)).join('')}</div>
  ${done?'':`<div class="cur"><button data-do="step" data-k="-1" aria-label="Previous clue">‹</button><p><b>${cur.n} ${cur.d?'down':'across'}</b> ${esc(cur.t)}</p><button data-do="step" data-k="1" aria-label="Next clue">›</button></div>${board({},false)}<div class="row"><button data-do="check">Check letters</button></div>${help('mini')}`}</div><div class="clues">${list(0)}${list(1)}</div></div>${foot('mini')}`},
 step(n){const p=mini.state(),S=slots();S.L.sort((a,b)=>a.d-b.d||a.n-b.n);const i=S.L.indexOf(mini.slot(S,p)),s=S.L[(i+n+10)%10];p.dir=s.d;p.i=s.cells.find(x=>!p.v[x])??s.cells[0]},
 async key(k){const m=P().mini;if(m.mine)return;const p=mini.state(),S=slots(),s=mini.slot(S,p),at=s.cells.indexOf(p.i),A={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,-5],ArrowDown:[1,5]}[k];
  if(A){if(p.dir!==A[0])p.dir=A[0];else{const n=p.i+A[1];if(n>=0&&n<25&&m.grid[n]!=='#'&&(A[0]||(n/5|0)===(p.i/5|0)))p.i=n}}
  else if(k==='Enter'||k==='Tab')mini.step(1);
  else if(k==='Backspace'){if(!p.v[p.i]&&at>0)p.i=s.cells[at-1];p.v[p.i]='';p.bad=p.bad.filter(x=>x!==p.i)}
  else if(k.length===1){p.v[p.i]=k;p.bad=p.bad.filter(x=>x!==p.i);if(at<s.cells.length-1)p.i=s.cells[at+1];else if([...m.grid].some((x,i)=>x!=='#'&&!p.v[i]))do mini.step(1);while(p.v[p.i]);
   if([...m.grid].every((x,i)=>x==='#'||p.v[i])){if([...m.grid].every((x,i)=>x==='#'||p.v[i]===x)){keep('mini');if(await c.act('mini',{n:num('mini'),s:p.s,h:p.h}))c.toast('Solved')}else c.toast('Full, but something is not right yet.')}}
  keep('mini');up()},
 check(){const p=mini.state(),g=P().mini.grid;p.bad=[...g].map((x,i)=>p.v[i]&&p.v[i]!==x?i:-1).filter(i=>i>=0);p.h++;c.toast(p.bad.length?p.bad.length+(p.bad.length===1?' letter is':' letters are')+' wrong':'All good so far')}};

/* ---------- sudoku ---------- */
const sudoku={name:'Sudoku',line:'One grid, the same for you both.',timed:true,
 state:()=>prog('sudoku',()=>({v:P().sudoku.puz.split('').map(Number),n:Array(81).fill(0),i:P().sudoku.puz.indexOf('0'),note:false,s:0,h:0,bad:[],u:[]})),
 draw(){const m=P().sudoku,p=sudoku.state(),done=!!m.mine,v=done?m.sol.split('').map(Number):p.v,r=p.i/9|0,k=p.i%9,b=(r/3|0)*3+(k/3|0),x=v[p.i];
  return `${done?finished(m,'Solved'):`<div class="hd"><h2 class="q">Sudoku</h2><span id="clock">${clock(p.s)}</span></div>`}<div class="sud"><div class="s9">${v.map((n,i)=>{const R=i/9|0,K=i%9,near=R===r||K===k||(R/3|0)*3+(K/3|0)===b;return btn('cell',i,n||(p.n[i]?`<small>${[1,2,3,4,5,6,7,8,9].map(q=>`<u>${p.n[i]>>q&1?q:''}</u>`).join('')}</small>`:''),(m.puz[i]!=='0'?'giv ':'')+(done?'':i===p.i?'sel ':x&&n===x?'same ':near?'in ':'')+(p.bad.includes(i)&&!done?'bad ':'')+(K%3===2&&K<8?'br ':'')+(R%3===2&&R<8?'bb':''),`aria-label="Row ${R+1}, column ${K+1}, ${n||'empty'}" ${done?'disabled':''}`)}).join('')}</div>
  ${done?'':`<div><div class="pad">${[1,2,3,4,5,6,7,8,9].map(n=>btn('key',n,n,v.filter(y=>y===n).length>8?'m0':'')).join('')}</div><div class="row"><button data-do="note" aria-pressed="${p.note}" class="${p.note?'go':''}">Notes</button><button data-do="del">Erase</button><button data-do="back1" ${p.u.length?'':'disabled'}>Undo</button><button data-do="check">Check</button></div></div>`}</div>${foot('sudoku')}`},
 save(p){p.u.push([p.i,p.v[p.i],p.n[p.i]]);if(p.u.length>200)p.u.shift()},
 async key(k){const m=P().sudoku;if(m.mine)return;const p=sudoku.state(),mv={ArrowLeft:-1,ArrowRight:1,ArrowUp:-9,ArrowDown:9}[k],free=m.puz[p.i]==='0';
  if(mv){const n=p.i+mv;if(n>=0&&n<81&&(Math.abs(mv)===9||(n/9|0)===(p.i/9|0)))p.i=n}
  else if(k==='n')p.note=!p.note;
  else if(!free){if(/^[1-9]$/.test(k))c.toast('This number is part of the puzzle.')}
  else if(k==='Backspace'||k==='0'){if(p.v[p.i]||p.n[p.i]){sudoku.save(p);p.v[p.i]=0;p.n[p.i]=0;p.bad=p.bad.filter(x=>x!==p.i)}}
  else if(/^[1-9]$/.test(k)){sudoku.save(p);p.bad=p.bad.filter(x=>x!==p.i);if(p.note){p.v[p.i]=0;p.n[p.i]^=1<<k}else p.v[p.i]=p.v[p.i]===+k?0:+k;
   if(p.v.every(Boolean)){if(p.v.join('')===m.sol){keep('sudoku');if(await c.act('sudoku',{n:num('sudoku'),s:p.s,h:p.h}))c.toast('Solved')}else c.toast('Full, but something is not right yet.')}}
  keep('sudoku');up()},
 check(){const p=sudoku.state(),s=P().sudoku.sol;p.bad=p.v.map((n,i)=>n&&n!==+s[i]?i:-1).filter(i=>i>=0);p.h++;c.toast(p.bad.length?p.bad.length+(p.bad.length===1?' number is':' numbers are')+' wrong':'All good so far')}};

/* ---------- seven letters ---------- */
const letters={name:'Seven letters',line:'How many words can you make?',
 draw(){const l=P().letters,o=(mix&&mix.length===6&&typeof mix[0]==='string'?mix:[...l.l.slice(1)]),at=[[50,17],[79,33.5],[79,66.5],[50,83],[21,66.5],[21,33.5]];
  return `<h2 class="q">${l.done?`${l.score} points, ${l.found.length} ${l.found.length===1?'word':'words'}.`:'Make words of four letters or more'}</h2><div class="seven">${l.done?'':`<div><p class="typed" aria-live="polite">${typed?[...typed].map(x=>x===l.l[0]?`<b>${x}</b>`:esc(x)).join(''):`<span>${last?esc(last):'Always use the '+l.l[0].toUpperCase()}</span>`}</p><div class="hive">${btn('key',l.l[0],l.l[0],'go','style="left:50%;top:50%"')}${o.map((x,i)=>btn('key',x,x,'',`style="left:${at[i][0]}%;top:${at[i][1]}%"`)).join('')}</div><div class="row" style="justify-content:center"><button data-do="del">Delete</button><button data-do="mix">Shuffle</button><button class="go" data-do="enter">Enter</button></div></div>`}
  <div>${l.done?'':`<div class="big" style="font-size:54px">${l.score}</div>`}<b>${esc(l.rank)}</b><p class="by">${l.found.length?`${l.found.length} ${l.found.length===1?'word':'words'} found, out of about ${l.count}.`:'Four letters give 1 point, longer words 1 per letter, all seven letters 7 more.'}</p><p class="found">${[...l.found].reverse().map(w=>new Set(w).size===7?`<b>${esc(w)}</b>`:esc(w)).join(', ')}</p>
  ${l.done||!l.found.length?'':`<div class="row"><button data-do="end" class="${sure?'go':''}">${sure?'Yes, no more words':'I am finished'}</button>${sure?'<button data-do="more">Keep looking</button>':''}</div>`}${foot('letters')}</div></div>`},
 async key(k){const l=P().letters;if(l.done)return;sure=false;if(k==='Enter'){if(!typed)return;const w=typed,s=l.score;typed='';if(await c.act('letters',{n:num('letters'),w}))last=`${w}: +${P().letters.score-s}`+(new Set(w).size===7?', all seven letters!':'')}
  else if(k==='Backspace')typed=typed.slice(0,-1);else if(l.l.includes(k)&&k.length===1&&typed.length<18){typed+=k}else if(/^[a-z]$/.test(k))return c.toast('Only the seven letters.');up()}};

const all={draw,half,dig,word,groups,mini,letters,sudoku},turn=g=>together(g)?P()[g].turn:!P()[g].done,ready=g=>together(g)?P()[g].turn&&P()[g].theirsOn:!P()[g].done&&P()[g].theirsDone,busy=g=>P()[g].on||(all[g].timed&&!P()[g].done&&all[g].state().s>5);
setInterval(()=>{const g=c.active(),G=all[g];if(!G||!G.timed||document.hidden||P()[g].mine)return;const p=G.state();p.s++;const e=document.getElementById('clock');if(e)e.textContent=clock(p.s);if(p.s%5===0)keep(g)},1000);
document.addEventListener('pointerdown',e=>{if(e.target.closest('#pad'))draw.down(e)});document.addEventListener('pointermove',e=>draw.move(e));for(const k of['pointerup','pointercancel'])document.addEventListener(k,e=>draw.up(e));
document.addEventListener('input',e=>{if(e.target.id==='dtitle'){draw.state().t=e.target.value;keep('draw')}});
return{all,reset(){st={};typed='';sel=[];mix=null;last='';sure=false;try{Object.keys(localStorage).forEach(k=>{const m=k.match(/^mw3:.*p:(\w+):(\d+)$/);if(m&&P()[m[1]]&&+m[2]<num(m[1]))localStorage.removeItem(k)})}catch{}},
 leave(){pen=null;typed='';sel=[];mix=null;last='';sure=false},
 done:who=>Object.keys(all).filter(g=>P()[g][who==='me'?'done':'theirsDone']).length,
 total:Object.keys(all).length,
 waiting:()=>Object.keys(all).filter(ready).length,hold:()=>!!pen,pair:a=>draw.pair(a),
 list(){const row=k=>{const g=all[k],v=P()[k],y=c.you(),t=v.done?(k==='draw'?(v.theirs?draw.ended():draw.text()):k==='half'?`${res.half(v.mine).replace(/^/,'You: ')}. ${y}: ${res.half(v.theirs)}. Next one in ${c.left()}.`:`You: ${res[k](v.mine)}. `+(v.theirs?`${y}: ${res[k](v.theirs)}. Next one in ${c.left()}.`:`Waiting for ${y}.`)):g.text?g.text():v.theirsDone?`${y} has finished. Your turn.`:busy(k)?'You have started.':g.line,off=v.done||!turn(k);
   return `<div class="li"><div><b>${g.name}</b><span>${k==='dig'?'Round':k==='draw'?'Drawing':'Puzzle'} ${v.n+1}. ${esc(t)}</span></div><button data-do="open" data-g="${k}" class="${off?'':'go'}">${off?'Open':busy(k)?'Continue':'Play'}</button></div>`},L=Object.keys(all);
  return `<section><h2 class="st">Together</h2>${L.filter(together).map(row).join('')}</section><section><h2 class="st">Side by side</h2><p class="by">The same puzzle for you both, each on your own.</p>${L.filter(k=>!together(k)).map(row).join('')}</section>`},
 do:{ink(b){draw.state().c=+b.dataset.k;keep('draw');up()},pen(b){draw.state().w=+b.dataset.k;keep('draw');up()},unline(){draw.state().l.pop();keep('draw');up()},
  wipe(){const p=draw.state();if(p.l.length>3&&!sure){sure=true;return c.toast('Tap once more to clear your lines.')}sure=false;p.l=[];keep('draw');up()},
  sendstart:()=>draw.done('start'),sendend:()=>draw.done('finish'),
  async sendart(b){try{const i=new Image();i.src=c.art(+b.dataset.n,+b.dataset.k);await i.decode();const k=document.createElement('canvas');k.width=k.height=1000;k.getContext('2d').drawImage(i,0,0,1000,1000);
   const f=await new Promise(o=>k.toBlob(o,'image/png'));await navigator.share({files:[new File([f],'drawing-for-two.png',{type:'image/png'})]})}catch(e){if(!e||e.name!=='AbortError')c.toast('This phone did not let the picture out.')}},
  bit(b){const p=half.state(),i=+b.dataset.k;p.i=p.i===i?null:i;keep('half');up()},put:b=>half.put(+b.dataset.k),
  cross(b){const p=half.state(),i=+b.dataset.k;p.off=p.off.includes(i)?p.off.filter(x=>x!==i):[...p.off,i];keep('half');up()},
  dig:()=>dig.send(document.getElementById('digin').value),suredig:()=>dig.send(dig.state().pend,true),
  otherdig(){const p=dig.state();p.pend='';p.v='';keep('dig');up();document.getElementById('digin').focus()},
  nextdig(){const p=dig.state();p.see++;keep('dig');up();const e=document.getElementById('digin');if(e)e.focus({preventScroll:true})},
  async nodig(b){if(await c.act('dig',{n:num('dig'),no:+b.dataset.k}))up()},
  async end(){if(!sure){sure=true;return up()}if(await c.act('letters',{n:num('letters'),end:true}))sure=false;up()},more(){sure=false;up()},key:b=>all[c.active()].key(b.dataset.k),enter:()=>all[c.active()].key('Enter'),del:()=>all[c.active()].key('Backspace'),
  tile(b){const p=+b.dataset.k;if(sel.includes(p))sel=sel.filter(x=>x!==p);else if(sel.length<4)sel.push(p);up()},none(){sel=[];up()},
  mix(){const a=c.active()==='groups'?P().groups.left.map(x=>x.p):[...P().letters.l.slice(1)];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}mix=a;up()},
  cell(b){const g=c.active(),p=all[g].state(),i=+b.dataset.k;if(g==='mini'){const S=slots();if(p.i===i)p.dir=1-p.dir;p.i=i;if(!mini.slot(S,p))p.dir=1-p.dir}else p.i=i;keep(g);up()},
  clue(b){const p=mini.state(),s=slots().L[+b.dataset.k];p.dir=s.d;p.i=s.cells.find(x=>!p.v[x])??s.cells[0];keep('mini');up()},
  step(b){mini.step(+b.dataset.k);keep('mini');up()},check(){const g=c.active();all[g].check();keep(g);up()},
  note(){sudoku.state().note=!sudoku.state().note;keep('sudoku');up()},
  back1(){const p=sudoku.state(),u=p.u.pop();if(u){[p.i,p.v[u[0]],p.n[u[0]]]=u;p.bad=[];keep('sudoku');up()}}},
 press(e){const g=c.active();if(!g)return;const k=e.key.length===1?e.key.toLowerCase():e.key;if(k==='Enter'&&e.target.closest('button,a,summary')&&!e.target.closest('[data-do=key],[data-do=cell],[data-do=del]'))return;
  if(/^([a-z0-9]|Enter|Backspace|Arrow\w+)$/.test(k)&&(/^[a-z]$/.test(k)||!/^[a-z0-9]$/.test(k)||g==='sudoku')){if(/Arrow/.test(k)&&!all[g].timed)return;e.preventDefault();all[g].key(k)}}}};
