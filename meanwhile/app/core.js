// The rules of Meanwhile. The same file runs in the preview and, later, on the server.
// view() only ever returns what one person is allowed to see: a sealed answer never leaves this file.
(function(root,make){if(typeof module==='object')module.exports=make(require('./bank.js'),require('./puzzles.js'));else root.Core=make(root.Bank,root.Puz)})(this,(Bank,Puz)=>{
const DAY=864e5,NOTE=80,TRIES=6,MISS=4,GAMES=['draw','half','dig','word','groups','mini','letters','sudoku'],DIGS=5,UNLISTED=75,DECKS=Object.values(Bank.decks);
let words=null; // Set of accepted guesses for the daily word; null accepts any five letters
const err=m=>{const e=new Error(m);e.user=true;throw e};
const mod=(a,n)=>((a%n)+n)%n,pick=(l,i)=>l[mod(i,l.length)];
const text=(v,n)=>String(v??'').replace(/\r/g,'').trim().slice(0,n);
function rng(a){return()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

// A shared day starts at the same instant for both people, whatever their time zones.
const dayOf=(now,shift)=>Math.floor((now-shift)/DAY);
const startOf=(d,shift)=>d*DAY+shift;
const fresh=(names,day)=>({v:3,rev:1,names,start:day,own:{},days:{},quiz:{},games:{}});

/* ---------- five questions and a photo ---------- */
// one question from each deck; a question written by one of you takes the last place
function questions(S,d){const r=S.days[d];if(r)return r;
 const q=DECKS.map(D=>pick(D,d-S.start)),o=S.own[d];if(o)q[4]=o.t;return{q,own:o?o.by:null}}
const record=(S,d)=>S.days[d]||(S.days[d]={...questions(S,d),five:[null,null],photo:[null,null]});
const PARTS=['five','photo'],both=p=>!!(p[0]&&p[1]);
const count=r=>r?PARTS.reduce((n,k)=>n+r[k].filter(Boolean).length,0):0;
const kept=(S,d,shift)=>{const r=S.days[d];return count(r)===4&&PARTS.every(k=>r[k].every(x=>x.t<startOf(d+1,shift)))};
function streak(S,today,shift){let d=kept(S,today,shift)?today:today-1,n=0;while(kept(S,d,shift)){n++;d--}return n}
function dayView(S,me,d,shift){const r=S.days[d],q=questions(S,d),v={d,at:startOf(d,shift)+DAY/2,q:q.q,own:q.own,kept:kept(S,d,shift),n:count(r)};
 for(const k of PARTS){const m=r?r[k][me]:null,t=r?r[k][1-me]:null;v[k]={mine:m,theirs:m&&t?t:null,theirsIn:!!t,open:!!(m&&t)}}return v}

/* ---------- puzzles, the same for both; n is the number of the puzzle, counted for each game ---------- */
const secret=n=>pick(Bank.words,n*37+11);
// 2 right place, 1 elsewhere, 0 absent; repeated letters are counted once each
function mark(g,s){const m=[0,0,0,0,0],left={};
 for(let i=0;i<5;i++)if(g[i]===s[i])m[i]=2;else left[s[i]]=(left[s[i]]||0)+1;
 for(let i=0;i<5;i++)if(!m[i]&&left[g[i]]>0){m[i]=1;left[g[i]]--}
 return m}
const over=(gs,s)=>gs.length>=TRIES||gs.includes(s);

// groups: positions on the board are shuffled, so a position says nothing about its group
function board(n){return{G:pick(Puz.groups,n),at:shuffle(Array.from({length:16},(_,i)=>i),rng(n*7+3))}}
function groupState(n,gs){const{G,at}=board(n),solved=[];let miss=0,near=false;
 for(const g of gs){const c=[0,0,0,0];g.forEach(p=>c[at[p]>>2]++);const k=c.indexOf(4);if(k>=0)solved.push(k);else miss++;near=k<0&&c.includes(3)}
 const won=solved.length===4,done=won||miss>=MISS;
 return{solved:solved.map(k=>({t:G[k][0],w:G[k][1],lv:k})),miss,won,done,near,
  left:done?[]:at.map((x,p)=>[x,p]).filter(([x])=>!solved.includes(x>>2)).map(([x,p])=>({p,w:G[x>>2][1][x&3]})),
  rest:done&&!won?G.map((g,k)=>({t:g[0],w:g[1],lv:k})).filter(g=>!solved.includes(g.lv)):[]}}

const sudokus=new Map();
function solutions(b,max,out){let bi=-1,bc=null; // counts solutions, stops at max
 for(let i=0;i<81;i++)if(!b[i]){const u=new Set(),r=i/9|0,c=i%9;for(let k=0;k<9;k++){u.add(b[r*9+k]);u.add(b[k*9+c]);u.add(b[(r/3|0)*27+(k/3|0)*9+(c/3|0)*3+k%3])}
  const l=[];for(let n=1;n<10;n++)if(!u.has(n))l.push(n);if(!l.length)return 0;if(!bc||l.length<bc.length){bi=i;bc=l;if(l.length===1)break}}
 if(bi<0)return 1;let n=0;for(const x of bc){b[bi]=x;n+=solutions(b,max-n);b[bi]=0;if(n>=max)break}return n}
function sudoku(d){if(sudokus.has(d))return sudokus.get(d);
 const r=rng(d*13+5),band=()=>shuffle([0,1,2],r).flatMap(b=>shuffle([0,1,2],r).map(x=>b*3+x)),R=band(),C=band(),N=shuffle([1,2,3,4,5,6,7,8,9],r);
 const sol=R.flatMap(a=>C.map(c=>N[(a*3+(a/3|0)+c)%9])),b=[...sol];let left=81;
 for(const i of shuffle(sol.map((_,i)=>i),r)){if(left<=36)break;const x=b[i];b[i]=0;if(solutions(b,2)===1)left--;else b[i]=x}
 const o={puz:b.join(''),sol:sol.join('')};if(sudokus.size>20)sudokus.clear();sudokus.set(d,o);return o}

const setOf=n=>{const s=pick(Puz.sets,n);return{l:s[0],words:s[1].split(' '),bonus:s[2].split(' ')}};
const all7=w=>new Set(w).size===7,points=w=>(w.length===4?1:w.length)+(all7(w)?7:0),sum=l=>l.reduce((n,w)=>n+points(w),0);
const RANKS=[[0,'Warming up'],[.08,'Nice'],[.2,'Lovely'],[.35,'Brilliant'],[.55,'Dazzling'],[1,'Every last word']];
const rank=(s,t)=>RANKS.filter(r=>s>=r[0]*t).pop()[1];

// what else happened on a day, for the journal: the notes, and who finished which game
function diary(S,shift){if(S.diary)return S.diary;S.diary={}; // the first time, from what older versions still know
 (S.notes||[]).forEach((n,by)=>{if(n)on(S,dayOf(n.t,shift)).notes.push({by,t:n.t,text:n.text})});(S.art||[]).forEach(a=>on(S,a.d).games.draw=[true,true]);
 for(const g of GAMES){const G=S.games[g];if(G&&G.day!=null)on(S,G.day).games[g]=[true,true]}return S.diary}
const on=(S,d)=>S.diary[d]||(S.diary[d]={notes:[],games:{}});
// a puzzle stays until both have finished it; the next one then comes with the next day
const EMPTY={draw:()=>[{},{}],half:()=>[{put:[],bad:[]},{put:[],bad:[]}],dig:()=>[[],[]],word:()=>[[],[]],groups:()=>[[],[]],mini:()=>[null,null],sudoku:()=>[null,null],letters:()=>[{w:[],end:false},{w:[],end:false}]};
const game=(S,g)=>S.games[g]||(S.games[g]={n:0,p:EMPTY[g](),day:null,last:null});
const ended={draw:(n,p)=>!!p.f,half:(n,p,all)=>all[0].put.length+all[1].put.length>=12,dig:(n,p)=>p.length>=DIGS,word:(n,p)=>over(p,secret(n)),groups:(n,p)=>groupState(n,p).done,mini:(n,p)=>!!p,sudoku:(n,p)=>!!p,letters:(n,p)=>p.end};
const isDone=(G,g,i)=>ended[g](G.n,G.p[i],G.p);
function roll(S,today){for(const g of GAMES){const G=game(S,g);if(G.day!==null&&today>G.day){G.last={n:G.n,p:G.p};G.n++;G.p=EMPTY[g]();G.day=null;S.rev++}}}
// what a finished puzzle comes down to
// dig: name one thing nobody thinks of. Lists go from the most popular answer to the rarest, and the rank gives the depth in metres.
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/^(the|an?|some|my|your) /,'');
const one=w=>w.length>3?w.replace(/ies$/,'y').replace(/(ch|sh|x|ss)es$/,'$1').replace(/([^s])s$/,'$1'):w,bare=s=>plain(s).split(' ').map(one);
function apart(a,b,max){if(Math.abs(a.length-b.length)>max)return 99;let p=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=r}return p[b.length]}
const parsed=new Map();
function digList(i){if(!parsed.has(i)){const[q,l]=pick(Puz.digs,i);parsed.set(i,{q,a:l.split(',').map((x,r)=>({r,t:x.split('/')[0],k:x.split('/').map(bare)}))})}return parsed.get(i)}
const digsOf=n=>Array.from({length:DIGS},(_,i)=>digList(mod(n*DIGS+i,Puz.digs.length)));
// the same word first, then a list answer inside a longer one ("pizza margherita"), then a spelling mistake
function find(list,t){const w=bare(t),k=w.join('');if(!k)return null;
 for(const x of list)if(x.k.some(y=>y.join('')===k))return x;
 let best=null,n=0;for(const x of list)for(const y of x.k){const s=y.join('').length;if(s>3&&s>n&&y.every(z=>w.includes(z))){best=x;n=s}}if(best)return best;
 const max=k.length<5?0:k.length<8?1:2;if(!max)return null;let d=max+1;for(const x of list)for(const y of x.k){const z=y.join('');if(z.length<5)continue;const e=apart(k,z,max);if(e<d){d=e;best=x}}return best}
const deep=(r,n)=>Math.max(2,Math.round(100*(r/(n-1))**.75));
const depth=a=>a.no?0:a.d,shown=a=>a&&{t:a.t,d:depth(a),un:!!a.un,no:!!a.no};
const outcome={draw:(n,p)=>({won:true,x:p.t||''}),half:(n,p)=>({won:true,x:p.put.length,miss:p.bad.length}),dig:(n,p)=>({won:true,x:p.reduce((s,a)=>s+depth(a),0)}),word:(n,p)=>p.includes(secret(n))?{won:true,x:p.length}:{won:false},groups:(n,p)=>{const s=groupState(n,p);return{won:s.won,x:s.miss}},mini:(n,p)=>({won:true,...p}),sudoku:(n,p)=>({won:true,...p}),
 letters:(n,p)=>{const t=sum(setOf(n).words),x=sum(p.w);return{won:true,x,words:p.w.length,rank:rank(x,t)}}};
const answer={draw:()=>({}),half:n=>({table:halfTable(n)}),dig:(n,p)=>({digs:digsOf(n).map((q,i)=>({q:q.q,a:p.map(x=>shown(x[i]))}))}),word:n=>({word:secret(n)}),groups:n=>({groups:board(n).G.map((g,lv)=>({t:g[0],w:g[1],lv}))}),mini:()=>({}),sudoku:()=>({}),letters:(n,p)=>({words:setOf(n).words,found:[...new Set([...p[0].w,...p[1].w])]})};
const begun={letters:p=>p.w.length>0,draw:p=>!!p.s,half:p=>p.put.length+p.bad.length>0};
function playView(S,me){const you=1-me,o={};
 for(const g of GAMES){const G=game(S,g),n=G.n,p=G.p[me],q=G.p[you],done=isDone(G,g,me),theirs=isDone(G,g,you),L=G.last;
  const v=o[g]={n,done,theirsDone:theirs,mine:done?outcome[g](n,p):null,theirs:done&&theirs?outcome[g](n,q):null,on:begun[g]?begun[g](p):!!(p&&p.length),theirsOn:begun[g]?begun[g](q):!!(q&&q.length),
   last:L&&{n:L.n,mine:outcome[g](L.n,L.p[me]),theirs:outcome[g](L.n,L.p[you]),...answer[g](L.n,L.p)}};
  if(g==='dig')Object.assign(v,{digs:digsOf(n).map((d,i)=>i<=p.length||done?{q:d.q,mine:shown(p[i])||null,theirs:done&&theirs?shown(q[i]):null,...(i<p.length?{top:d.a[0].t,low:d.a[d.a.length-1].t,rank:p[i].r,of:d.a.length}:{})}:{}),count:p.length,theirCount:q.length});
  if(g==='draw')Object.assign(v,drawView(n,p,q,me,done&&theirs));
  if(g==='half')Object.assign(v,halfView(n,G.p,me,done));
  if(g==='word'){const s=secret(n),r=l=>l.map(x=>({g:x,m:mark(x,s)}));Object.assign(v,{tries:TRIES,rows:r(p),secret:done?s:null,theirRows:done&&theirs?r(q):null})}
  if(g==='groups')Object.assign(v,groupState(n,p),{max:MISS});
  if(g==='mini'){const M=pick(Puz.minis,n);Object.assign(v,{grid:M[0],clues:M.slice(1)})}
  if(g==='sudoku')Object.assign(v,sudoku(n));
  if(g==='letters'){const s=setOf(n);Object.assign(v,{l:s.l,count:s.words.length,found:p.w,score:sum(p.w),rank:rank(sum(p.w),sum(s.words))})}}
 return o}

/* ---------- drawing for two: each person starts one drawing, then finishes the other person's ---------- */
// on a square of 1000. w: three pens, then 3 for a filled shape. ink: how far the pen may travel, short for a start
const INKS=['#3a0a26','#c9104c','#ff8a73','#f4c542','#2f9468','#2f6fd0','#7a52c7','#8a5a3c','#ffffff'],PENS=[9,24,56],INK=[5000,24000],PAPER='#fff8f0';
const start=(n,i)=>pick(Puz.starts,n*2+i);
function strokes(l,max){if(!Array.isArray(l)||!l.length)err('Draw something first.');if(l.length>600)err('This drawing has too many lines.');let ink=0,pts=0;
 return l.map(x=>{const p=x&&x.p;if(!x||!Number.isInteger(x.c)||!INKS[x.c]||![0,1,2,3].includes(x.w)||!Array.isArray(p)||p.length<2||p.length%2||!p.every(v=>Number.isInteger(v)&&v>=0&&v<=1000))err('This drawing cannot be read.');
  if((pts+=p.length/2)>9000)err('This drawing has too many lines.');let d='M'+p[0]+' '+p[1]+'l';for(let i=2;i<p.length;i+=2){const a=p[i]-p[i-2],b=p[i+1]-p[i-1];ink+=Math.hypot(a,b);d+=(i>2?' ':'')+a+' '+b}
  if(ink>max*1.01)err('Your pen has run out.');return{c:x.c,w:x.w,d:p.length>2?d:d+'0 0'}})}
const paths=l=>l.map(x=>`<path d="${x.d}${x.w===3?'z':''}" fill="${x.w===3?INKS[x.c]:'none'}" stroke="${INKS[x.c]}" stroke-width="${PENS[x.w]||PENS[0]}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
// a finished drawing as a picture; i: who started it. Only drawings that both have finished are kept in S.art
function art(S,n,i){const a=(S.art||[]).find(a=>a.n===n);return a&&(i===0||i===1)?`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${PAPER}"/>${paths(a.p[i].s)}${paths(a.p[1-i].f)}</svg>`:null}
// the other person's start opens once yours is sent; what they made of yours opens once you have finished theirs
function drawView(n,p,q,me,open){const v={q:start(n,me),inks:INKS,pens:PENS,ink:INK,paper:PAPER,step:p.f?2:p.s?1:0,turn:!p.f&&(!p.s||!!q.s),start:p.s||null,theirsIn:!!q.s,theirStart:p.s&&q.s||null,finish:p.f||null,title:p.t||'',ready:!!q.f};
 if(p.f)v.theirQ=start(n,1-me);if(open)Object.assign(v,{theirFinish:q.f,theirTitle:q.t||''});return v}

/* ---------- two halves: one board, and each person holds half of the clues ---------- */
// twelve things, four of each kind; each kind has one thing in each of the four places
const PERMS=[];for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)if(a!==b&&b!==c&&a!==c)PERMS.push([a,b,c,6-a-b-c]);
const RULE={s:(x,y)=>x===y,d:(x,y)=>x!==y,n:(x,y)=>x+1===y,b:(x,y)=>x<y,j:(x,y)=>Math.abs(x-y)===1,w:(x,y)=>Math.abs(x-y)===2,x:(x,y)=>x!==y,e:x=>x%3===0,m:x=>x%3!==0};
// for each thing, the places still possible (one bit each) once these clues and the board are taken together
function possible(clues,fix){const L=clues.map(k=>({f:RULE[k[0]],a:parseInt(k[1],16),b:k[0]==='x'?null:k[2]?parseInt(k[2],16):-1,p:k[0]==='x'?+k[2]:0})),kind=[[],[],[]],two=[];
 for(const l of L)(l.b===null||l.b<0||l.a>>2===l.b>>2?kind[l.a>>2]:two).push(l);
 const ok=[0,1,2].map(c=>PERMS.filter(P=>P.every((x,k)=>fix[c*4+k]==null||fix[c*4+k]===x)&&kind[c].every(l=>l.f(P[l.a&3],l.b===null?l.p:l.b<0?0:P[l.b&3]))));
 const t01=two.filter(l=>l.a<8&&l.b<8),rest=two.filter(l=>!(l.a<8&&l.b<8)),out=Array(12).fill(0),W=[];
 for(W[0]of ok[0])for(W[1]of ok[1]){if(!t01.every(l=>l.f(W[l.a>>2][l.a&3],W[l.b>>2][l.b&3])))continue;
  for(W[2]of ok[2])if(rest.every(l=>l.f(W[l.a>>2][l.a&3],W[l.b>>2][l.b&3])))for(let i=0;i<12;i++)out[i]|=1<<W[i>>2][i&3]}
 return out}
const single=m=>m&&!(m&(m-1));
const half=n=>{const h=pick(Puz.halves,n),w=Puz.worlds[h[0]];return{w,name:i=>w.i[i>>2][+h[1][i>>2][i&3]],sol:[...h[2]].map(Number),clues:n%2?[h[4],h[3]]:[h[3],h[4]]}};
const the=s=>s.replace(/^the /,''),big=s=>s[0].toUpperCase()+s.slice(1);
const say=(H,k)=>big(H.w.c[k[0]].replace('{a}',H.name(parseInt(k[1],16))).replace('{b}',k[2]&&k[0]!=='x'?H.name(parseInt(k[2],16)):'').replace('{p}',k[0]==='x'?H.w.p[+k[2]]:''))+'.';
const boardOf=all=>{const f=Array(12).fill(null);for(const p of all)for(const i of p.put)f[i[0]]=i[1];return f};
const halfTable=n=>{const H=half(n);return H.w.p.map((p,x)=>[p,[0,1,2].map(c=>the(H.name(c*4+[0,1,2,3].find(k=>H.sol[c*4+k]===x))))])};
const memo=new Map();
// can this person place something for certain, with the board and their own clues?
function more(n,clues,fix){const k=n+'|'+clues+'|'+fix.join();if(!memo.has(k)){if(memo.size>400)memo.clear();memo.set(k,possible(clues,fix).some((m,i)=>fix[i]==null&&single(m)))}return memo.get(k)}
function halfView(n,all,me,done){const H=half(n),f=boardOf(all),mine=new Set(all[me].put.map(x=>x[0]));
 return{world:H.w.t,places:H.w.p,kinds:H.w.k,rows:[0,1,2].map(c=>H.w.p.map((p,x)=>{const k=[0,1,2,3].find(k=>f[c*4+k]===x);return k===undefined?null:{t:the(H.name(c*4+k)),me:mine.has(c*4+k)}})),
  left:[0,1,2].map(c=>[0,1,2,3].filter(k=>f[c*4+k]==null).map(k=>({i:c*4+k,t:the(H.name(c*4+k))}))),clues:H.clues[me].map(k=>say(H,k)),theirCount:H.clues[1-me].length,theirClues:done?H.clues[1-me].map(k=>say(H,k)):null,
  bad:all[me].bad,miss:[all[me].bad.length,all[1-me].bad.length],put:f.filter(x=>x!=null).length,turn:!done&&more(n,H.clues[me],f),theirTurn:!done&&more(n,H.clues[1-me],f)}}

/* ---------- quizzes ---------- */
const packs={};Bank.themes.forEach(([k,t,Q])=>Q.forEach((q,i)=>packs[k+'-'+i]={kind:q[0],title:q[1],items:q[2]}));
const runs=(S,id)=>S.quiz[id]||[];
// a quiz can be played again once both have finished it. Answers stay sealed until then; comments (notes) do not
function quizView(S,me){const o={};for(const id in S.quiz){const R=S.quiz[id],r=R[R.length-1],op=both(r.a);
 o[id]={runs:R.length,mine:r.a[me],theirsIn:!!r.a[1-me],open:op,at:r.a[1-me]&&r.a[1-me].t,theirs:op?r.a[1-me]:null,items:r.items,notes:!op&&r.a[1-me]&&r.a[1-me].c||null}}return o}

// a note lives until the next shared day
const noteOf=(S,i,today,shift)=>{const n=S.notes&&S.notes[i];return n&&dayOf(n.t,shift)===today?n.text:''};
/* ---------- what one person sees ---------- */
function view(S,me,now,shift){
 const today=dayOf(now,shift),strip=[],log=diary(S,shift),played={};roll(S,today);
 for(const id in S.quiz)S.quiz[id].forEach(r=>r.a.forEach((a,i)=>{if(a){const l=played[dayOf(a.t,shift)]||(played[dayOf(a.t,shift)]=[]);let q=l.find(x=>x.id===id&&x.r===r);if(!q)l.push(q={id,r,who:[false,false]});q.who[i]=true}}));
 const more=d=>({notes:((log[d]||{}).notes||[]).map(n=>({by:n.by,text:n.text})),games:(log[d]||{}).games||{},quizzes:(played[d]||[]).map(q=>({id:q.id,who:q.who}))}),any=d=>{const m=more(d);return m.notes.length||Object.keys(m.games).length||m.quizzes.length};
 for(let d=today-8;d<=today;d++)strip.push({d,at:startOf(d,shift)+DAY/2,n:count(S.days[d]),before:d<S.start});
 // today joins the journal as soon as both have finished everything
 const journal=[];for(let d=count(S.days[today])===4?today:today-1;d>=S.start;d--)if(S.days[d]||any(d))journal.push({...dayView(S,me,d,shift),...more(d)});
 return{rev:S.rev,me,names:S.names,ends:startOf(today+1,shift),streak:streak(S,today,shift),strip,today:dayView(S,me,today,shift),journal,
  asked:Object.entries(S.own).filter(([d,o])=>+d>today&&o.by===me).map(([d,o])=>({at:startOf(+d,shift)+DAY/2,t:o.t})),
  quiz:quizView(S,me),note:{mine:noteOf(S,me,today,shift),theirs:noteOf(S,1-me,today,shift)},
  play:playView(S,me),art:(S.art||[]).map(a=>({n:a.n,d:a.d,at:startOf(a.d,shift)+DAY/2,q:[start(a.n,0),start(a.n,1)],t:[a.p[1].t,a.p[0].t]})).reverse()}}
/* ---------- what one person can do ---------- */
const picks=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<max);
function open(S,d,now,shift){if(!Number.isInteger(d)||d>dayOf(now,shift)||d<S.start)err('That day is not open.');return d}
// finds the puzzle being played, lets the move through, then notes the day when both have finished
function turn(g,move){return(S,me,v,now,shift)=>{const d=dayOf(now,shift);diary(S,shift);roll(S,d);const G=game(S,g),was=[0,1].map(i=>isDone(G,g,i));
 if(v.n!==G.n)err('A new puzzle has arrived.');if(isDone(G,g,me))err('You have finished this one.');
 move(G,me,v);for(const i of[0,1])if(!was[i]&&isDone(G,g,i)){const o=on(S,d).games;(o[g]||(o[g]=[false,false]))[i]=true}
 if(G.day===null&&isDone(G,g,0)&&isDone(G,g,1)){G.day=d;if(g==='draw')(S.art||(S.art=[])).push({n:G.n,d,p:G.p})}}}
const answerDig=turn('dig',(G,me,v)=>{const t=text(v.t,60),p=G.p[me],l=digsOf(G.n)[p.length];if(!plain(t))err('Write an answer first.');
 if(v.i!==p.length)err('This question is already answered.');const x=find(l.a,t);
 if(x)p.push({t:x.t,d:deep(x.r,l.a.length),r:x.r});
 else if(v.sure)p.push({t,d:UNLISTED,un:true});
 else{const e=new Error('Not on the list.');e.user=true;e.code='unlisted';throw e}});
const race=(G,me,v)=>{const s=Math.round(Number(v.s)),h=Math.round(Number(v.h));if(!(s>=0&&s<=1e6&&h>=0&&h<1000))err('This time is not valid.');G.p[me]={s,h}};
const acts={
 // the five answers of a day go together, today or late
 five(S,me,v,now,shift){const d=open(S,v.d,now,shift),a=Array.isArray(v.a)?v.a.slice(0,5).map(x=>text(x,1500)):[];
  if(a.length!==5||a.some(x=>!x))err('Answer all five first.');const r=record(S,d);if(r.five[me])err('Your answers are already sealed.');r.five[me]={t:now,a,h:[]}},
 photo(S,me,v,now,shift){const d=open(S,v.d,now,shift),ok=x=>typeof x==='string'&&x;
  if(!ok(v.selfie)||!ok(v.front))err('Two pictures are needed: you, and what is in front of you.');
  const r=record(S,d);if(r.photo[me])err('Your photo is already sealed.');r.photo[me]={t:now,selfie:v.selfie,front:v.front,text:text(v.text,300),h:[]}},
 // one heart on something the other person shared: an answer (0 to 4) or the photo ('p')
 heart(S,me,v){const r=S.days[v.d],k=v.k==='p'?'photo':'five';if(!r||!both(r[k]))err('Not open yet.');if(k==='five'&&![0,1,2,3,4].includes(v.k))err('Unknown answer.');
  const h=r[k][1-me].h,i=h.indexOf(v.k);if(i<0)h.push(v.k);else h.splice(i,1)},
 // your own question takes the next day nobody has claimed
 ask(S,me,v,now,shift){const t=text(v.text,200);if(!t)err('Write your question first.');const n=dayOf(now,shift);let d=n+1;while(S.own[d])d++;
  if(d>n+14)err('Two weeks of questions are already waiting.');S.own[d]={by:me,t}},
 // a: your answers. g: your guesses about the other person, only for "know" quizzes. c: comments, one per question or empty
 quiz(S,me,v,now){const P=Object.hasOwn(packs,v.id)&&packs[v.id];if(!P)err('Unknown quiz.');const n=P.items.length,m=P.kind==='know'?4:2;
  if(!picks(v.a,n,m)||(P.kind==='know'&&!picks(v.g,n,m)))err('Answer every question first.');
  const R=S.quiz[v.id]||(S.quiz[v.id]=[]);let r=R[R.length-1];if(!r||both(r.a)){r={items:P.items,a:[null,null]};R.push(r)}
  if(r.a[me])err('You have already played this one.');const c=P.items.map((x,i)=>text(v.c&&v.c[i],500));
  r.a[me]={t:now,a:v.a,g:P.kind==='know'?v.g:null,...(c.some(Boolean)?{c}:{})}},
 // no: refuse, or accept again, an answer of the other person that was not on the list
 dig(S,me,v,now,shift){roll(S,dayOf(now,shift));const G=game(S,'dig');
  if(v.no===undefined)return answerDig(S,me,v,now,shift);
  const p=v.n===G.n&&isDone(G,'dig',0)&&isDone(G,'dig',1)?G.p:G.last&&v.n===G.last.n?G.last.p:null,a=p&&p[1-me][v.no];
  if(!a||!a.un)err('This answer cannot be changed.');a.no=!a.no},
 // k: 'start' or 'finish'. d: the lines, each with its colour, its pen and its points
 draw:turn('draw',(G,me,v)=>{const p=G.p[me],q=G.p[1-me];
  if(v.k==='start'){if(p.s)err('Your start is already sent.');p.s=strokes(v.d,INK[0]);return}
  if(v.k!=='finish'||!p.s||!q.s)err('This drawing is not ready yet.');const f=strokes(v.d,INK[1]);p.f=f;p.t=text(v.t,60)}),
 // i: the thing, at: its place. A wrong place is kept as a mistake; the last thing of a kind places itself
 half:turn('half',(G,me,v)=>{const H=half(G.n),f=boardOf(G.p),p=G.p[me],i=v.i,at=v.at;if(!Number.isInteger(i)||i<0||i>11||![0,1,2,3].includes(at))err('Choose a place.');
  const c=i>>2;if(f[i]!=null||[0,1,2,3].some(k=>f[c*4+k]===at))err('This place is taken.');if(p.bad.some(x=>x[0]===i&&x[1]===at))err('You already tried that.');
  if(H.sol[i]!==at){p.bad.push([i,at]);return}
  p.put.push([i,at]);f[i]=at;const l=[0,1,2,3].filter(k=>f[c*4+k]==null);if(l.length===1)p.put.push([c*4+l[0],H.sol[c*4+l[0]]])}),
 word:turn('word',(G,me,v)=>{const g=String(v.g||'').toLowerCase();if(!/^[a-z]{5}$/.test(g))err('Five letters, please.');
  if(words&&!words.has(g)&&!Bank.words.includes(g))err('That word is not in the list.');G.p[me].push(g)}),
 groups:turn('groups',(G,me,v)=>{const l=G.p[me],st=groupState(G.n,l);
  if(!picks(v.g,4,16)||new Set(v.g).size!==4||v.g.some(p=>!st.left.some(x=>x.p===p)))err('Choose four words.');
  const g=[...v.g].sort((a,b)=>a-b);if(l.some(x=>x.join()===g.join()))err('You already tried those four.');l.push(g)}),
 mini:turn('mini',race),sudoku:turn('sudoku',race),
 letters:turn('letters',(G,me,v)=>{const L=setOf(G.n),w=String(v.w||'').toLowerCase(),l=G.p[me];
  if(v.end){if(!l.w.length)err('Find at least one word first.');l.end=true;return}
  if(w.length<4)err('Four letters or more.');if([...w].some(c=>!L.l.includes(c)))err('Only the seven letters.');if(!w.includes(L.l[0]))err(`Every word needs the ${L.l[0].toUpperCase()}.`);
  if(l.w.includes(w))err('Already found.');if(!L.words.includes(w)&&!L.bonus.includes(w))err('That word is not in the list.');l.w.push(w)}),
 // a few words on the first screen and the widget of both, until changed, removed, or the next day
 note(S,me,v,now,shift){const t=text([...String(v.text??'').replace(/\s+/g,' ').trim()].slice(0,NOTE).join(''),200),d=dayOf(now,shift);diary(S,shift);
  // the journal keeps every note of the day, except one that is removed, or corrected within five minutes
  const N=S.notes||(S.notes=[null,null]),old=N[me],l=on(S,d).notes;if(old&&(!t||now-old.t<3e5)){const i=l.findIndex(x=>x.by===me&&x.t===old.t);if(i>=0)l.splice(i,1)}
  N[me]=t?{t:now,text:t}:null;if(t)l.push({by:me,t:now,text:t})},
 names(S,me,v){const n=[text(v.names&&v.names[0],20),text(v.names&&v.names[1],20)];if(!n[0]||!n[1])err('Both names are needed.');S.names=n}
};
function act(S,me,type,v,now,shift){if(!Object.hasOwn(acts,type))err('Unknown action.');acts[type](S,me,v||{},now,shift);S.rev++}
return{DAY,dayOf,startOf,fresh,view,act,mark,secret,board,setOf,sudoku,solutions,points,packs,digsOf,find,art,possible,single,more,half,say,RULE,setWords:l=>{words=new Set(l)}}});
