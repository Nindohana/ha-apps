// The rules of Meanwhile. The same file runs in the preview and, later, on the server.
// view() only ever returns what one person is allowed to see: a sealed answer never leaves this file.
(function(root,make){if(typeof module==='object')module.exports=make(require('./bank.js'),require('./puzzles.js'));else root.Core=make(root.Bank,root.Puz)})(this,(Bank,Puz)=>{
const DAY=864e5,TRIES=6,MISS=4,GAMES=['dig','word','groups','mini','letters','sudoku'],DIGS=5,UNLISTED=75,DECKS=Object.values(Bank.decks);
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

// a puzzle stays until both have finished it; the next one then comes with the next day
const EMPTY={dig:()=>[[],[]],word:()=>[[],[]],groups:()=>[[],[]],mini:()=>[null,null],sudoku:()=>[null,null],letters:()=>[{w:[],end:false},{w:[],end:false}]};
const game=(S,g)=>S.games[g]||(S.games[g]={n:0,p:EMPTY[g](),day:null,last:null});
const ended={dig:(n,p)=>p.length>=DIGS,word:(n,p)=>over(p,secret(n)),groups:(n,p)=>groupState(n,p).done,mini:(n,p)=>!!p,sudoku:(n,p)=>!!p,letters:(n,p)=>p.end};
const isDone=(G,g,i)=>ended[g](G.n,G.p[i]);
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
const outcome={dig:(n,p)=>({won:true,x:p.reduce((s,a)=>s+depth(a),0)}),word:(n,p)=>p.includes(secret(n))?{won:true,x:p.length}:{won:false},groups:(n,p)=>{const s=groupState(n,p);return{won:s.won,x:s.miss}},mini:(n,p)=>({won:true,...p}),sudoku:(n,p)=>({won:true,...p}),
 letters:(n,p)=>{const t=sum(setOf(n).words),x=sum(p.w);return{won:true,x,words:p.w.length,rank:rank(x,t)}}};
const answer={dig:(n,p)=>({digs:digsOf(n).map((q,i)=>({q:q.q,a:p.map(x=>shown(x[i]))}))}),word:n=>({word:secret(n)}),groups:n=>({groups:board(n).G.map((g,lv)=>({t:g[0],w:g[1],lv}))}),mini:()=>({}),sudoku:()=>({}),letters:(n,p)=>({words:setOf(n).words,found:[...new Set([...p[0].w,...p[1].w])]})};
function playView(S,me){const you=1-me,o={};
 for(const g of GAMES){const G=game(S,g),n=G.n,p=G.p[me],q=G.p[you],done=isDone(G,g,me),theirs=isDone(G,g,you),L=G.last;
  const v=o[g]={n,done,theirsDone:theirs,mine:done?outcome[g](n,p):null,theirs:done&&theirs?outcome[g](n,q):null,on:g==='letters'?p.w.length>0:!!(p&&p.length),theirsOn:g==='letters'?q.w.length>0:!!(q&&q.length),
   last:L&&{n:L.n,mine:outcome[g](L.n,L.p[me]),theirs:outcome[g](L.n,L.p[you]),...answer[g](L.n,L.p)}};
  if(g==='dig')Object.assign(v,{digs:digsOf(n).map((d,i)=>i<=p.length||done?{q:d.q,mine:shown(p[i])||null,theirs:done&&theirs?shown(q[i]):null,...(i<p.length?{top:d.a[0].t,low:d.a[d.a.length-1].t,rank:p[i].r,of:d.a.length}:{})}:{}),count:p.length,theirCount:q.length});
  if(g==='word'){const s=secret(n),r=l=>l.map(x=>({g:x,m:mark(x,s)}));Object.assign(v,{tries:TRIES,rows:r(p),secret:done?s:null,theirRows:done&&theirs?r(q):null})}
  if(g==='groups')Object.assign(v,groupState(n,p),{max:MISS});
  if(g==='mini'){const M=pick(Puz.minis,n);Object.assign(v,{grid:M[0],clues:M.slice(1)})}
  if(g==='sudoku')Object.assign(v,sudoku(n));
  if(g==='letters'){const s=setOf(n);Object.assign(v,{l:s.l,count:s.words.length,found:p.w,score:sum(p.w),rank:rank(sum(p.w),sum(s.words))})}}
 return o}

/* ---------- quizzes ---------- */
const packs={};Bank.themes.forEach(([k,t,Q])=>Q.forEach((q,i)=>packs[k+'-'+i]={kind:q[0],title:q[1],items:q[2]}));
const runs=(S,id)=>S.quiz[id]||[];
// a quiz can be played again once both have finished it. Answers stay sealed until then; comments (notes) do not
function quizView(S,me){const o={};for(const id in S.quiz){const R=S.quiz[id],r=R[R.length-1],op=both(r.a);
 o[id]={runs:R.length,mine:r.a[me],theirsIn:!!r.a[1-me],open:op,at:r.a[1-me]&&r.a[1-me].t,theirs:op?r.a[1-me]:null,items:r.items,notes:!op&&r.a[1-me]&&r.a[1-me].c||null}}return o}

/* ---------- what one person sees ---------- */
function view(S,me,now,shift){
 const today=dayOf(now,shift),strip=[];roll(S,today);
 for(let d=today-8;d<=today;d++)strip.push({d,at:startOf(d,shift)+DAY/2,n:count(S.days[d]),before:d<S.start});
 const journal=[];for(let d=today-1;d>=S.start;d--)if(S.days[d])journal.push(dayView(S,me,d,shift));
 return{rev:S.rev,me,names:S.names,ends:startOf(today+1,shift),streak:streak(S,today,shift),strip,today:dayView(S,me,today,shift),journal,
  asked:Object.entries(S.own).filter(([d,o])=>+d>today&&o.by===me).map(([d,o])=>({at:startOf(+d,shift)+DAY/2,t:o.t})),
  quiz:quizView(S,me),
  play:playView(S,me)}}
/* ---------- what one person can do ---------- */
const picks=(a,n,max)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isInteger(x)&&x>=0&&x<max);
function open(S,d,now,shift){if(!Number.isInteger(d)||d>dayOf(now,shift)||d<S.start)err('That day is not open.');return d}
// finds the puzzle being played, lets the move through, then notes the day when both have finished
function turn(g,move){return(S,me,v,now,shift)=>{const d=dayOf(now,shift);roll(S,d);const G=game(S,g);
 if(v.n!==G.n)err('A new puzzle has arrived.');if(isDone(G,g,me))err('You have finished this one.');
 move(G,me,v);if(G.day===null&&isDone(G,g,0)&&isDone(G,g,1))G.day=d}}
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
 names(S,me,v){const n=[text(v.names&&v.names[0],20),text(v.names&&v.names[1],20)];if(!n[0]||!n[1])err('Both names are needed.');S.names=n}
};
function act(S,me,type,v,now,shift){if(!Object.hasOwn(acts,type))err('Unknown action.');acts[type](S,me,v||{},now,shift);S.rev++}
return{DAY,dayOf,startOf,fresh,view,act,mark,secret,board,setOf,sudoku,solutions,points,packs,digsOf,find,setWords:l=>{words=new Set(l)}}});
