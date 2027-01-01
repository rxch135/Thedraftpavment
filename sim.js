const gradeWords=g=>g.replace('+',' plus').replace('-',' minus');
{
const $=i=>document.getElementById(i),P=DP.players,ORD=DP.order,T=DP.teams,DB=window.DP_DB||{},names=Object.keys(T),LAST=ORD.length;
const BY=Object.fromEntries(P.map(p=>[p.id,p]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// where the computer expects each player to go: sleepers slide back among the deeper names
for(const p of P)p.m=p.r<=100?p.r:p.r<=150?115+(p.r-101)*3.2:101+(p.r-151)*.8;
// Jimmy Johnson trade chart, filled in between these points
const AN=[[1,3000],[2,2600],[3,2200],[4,1800],[5,1700],[6,1600],[7,1500],[8,1400],[10,1300],[12,1200],[16,1000],[20,850],[24,740],[28,660],[32,590],[40,500],[50,400],[64,270],[80,190],[100,100],[112,70],[128,44],[144,34],[160,27],[176,21],[192,15],[208,9],[224,3],[257,1]];
const val=k=>{for(let i=1;i<AN.length;i++)if(k<=AN[i][0]){const[a,x]=AN[i-1],[b,y]=AN[i];return x*Math.pow(y/x,(k-a)/(b-a))}return 1};
const YRS=[2028,2029,2030,2031,2032],FV=[0,420,170,65,24,10,5,2],RN=['','1st','2nd','3rd','4th','5th','6th','7th'];
const NFL=DP.nfl,NP={};for(const t of names)for(const p of NFL[t])NP[p.id]=p;
// an asset is a 2027 pick number, "f:year:team:round" for a future pick, or "p:id" for an NFL player
const isN=a=>typeof a==='number',isP=a=>!isN(a)&&a[0]==='p',pl=a=>NP[a.slice(2)];
const av=a=>{if(isN(a))return val(a);if(isP(a))return pl(a).v;const[,y,,r]=a.split(':');return Math.max(1,FV[r]*Math.pow(.86,y-2028))};
const sum=L=>L.reduce((s,a)=>s+av(a),0),fmt=n=>Math.max(1,Math.round(n)).toLocaleString('en-US'),pts=n=>{const x=fmt(n);return x+(x==='1'?' point':' points')};
const an=(a,own)=>{if(isN(a))return `No. ${a}`;if(isP(a))return pl(a).n;const[,y,t,r]=a.split(':');return own&&t!==own?`the ${poss(t)} ${y} ${RN[r]}`:`a ${y} ${RN[r]}`};
const poss=t=>t+(t.endsWith('s')?"'":"'s");
const say=(L,own)=>{const x=L.map(a=>an(a,own));return x.length<2?x.join(''):x.slice(0,-1).join(', ')+' and '+x[x.length-1]};
const FUT0=Object.fromEntries(names.map(n=>[n,[]]));{const mv=Object.fromEntries(DP.moved.map(([y,r,t,o])=>[`${y}:${t}:${r}`,o]));for(const y of YRS)for(const t of names)for(let r=1;r<8;r++)FUT0[mv[`${y}:${t}:${r}`]||t].push(`f:${y}:${t}:${r}`);for(const t of names)FUT0[t].sort((a,b)=>a.split(':')[1]-b.split(':')[1]||av(b)-av(a))}

let team='',rounds=7,st=null,pos='All',timer=0,hist=[],tr=null,offers=null;
if(DB.url&&DB.key)$('priv').hidden=false;
$('teams').innerHTML=names.map(n=>`<button type="button" data-t="${n}" aria-pressed="false">${n}</button>`).join('');
const press=(box,b)=>{for(const x of box.querySelectorAll('button'))x.setAttribute('aria-pressed',x===b)};
const all=()=>team==='All 32';
$('teams').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;team=b.dataset.t;press($('teams'),b);press($('allbox'),null);ready()});
$('allbox').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;team='All 32';press($('allbox'),b);press($('teams'),null);ready()});
$('rds').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;rounds=+b.dataset.r;press($('rds'),b);ready()});
function ready(){const w=rounds===1?'round 1':'rounds 1 to '+rounds,n=ORD.filter(o=>o.rd<=rounds&&(all()||o.t===team)).length;$('start').disabled=!team;
 $('hint').textContent=!team?'Pick a team to start.':all()?`You make all ${n} picks in ${w}.`:n?`The ${team} have ${n} pick${n>1?'s':''} in ${w}.`:`The ${team} don't have a pick in ${w}. Add a round, or trade your way in.`}
$('start').addEventListener('click',begin);
const uid=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>(Math.random()*16|0).toString(16));
const fresh=()=>({id:uid(),i:0,left:P.slice(),log:[],trades:[],own:[''].concat(ORD.map(o=>o.t)),cold:{},fut:Object.fromEntries(names.map(n=>[n,FUT0[n].slice()])),ros:Object.fromEntries(names.map(n=>[n,NFL[n].map(p=>'p:'+p.id)])),need:Object.fromEntries(names.map(n=>[n,T[n].needs.slice()])),got:Object.fromEntries(names.map(n=>[n,{}]))});
const copy=s=>({...s,left:s.left.slice(),log:s.log.slice(),trades:s.trades.slice(),own:s.own.slice(),cold:{...s.cold},fut:Object.fromEntries(names.map(n=>[n,s.fut[n].slice()])),ros:Object.fromEntries(names.map(n=>[n,s.ros[n].slice()])),need:Object.fromEntries(names.map(n=>[n,s.need[n].slice()])),got:Object.fromEntries(names.map(n=>[n,{...s.got[n]}]))});
function begin(){st=fresh();hist=[];tr=null;offers=null;pos='All';$('q').value='';$('setup').hidden=true;$('done').hidden=true;$('live').hidden=false;closeTrade();press($('pos'),$('pos').firstElementChild);$('live').scrollIntoView();step()}
const last=()=>{const x=st.log.filter(x=>x.me).pop();return x?`<p>Your last pick: ${esc(BY[x.id].n)} ${badge(letter(x.g.x))}</p>`:''};
const cur=()=>ORD[st.i],who=()=>st.own[st.i+1],me=()=>all()?who():team;
const over=()=>!cur()||cur().rd>rounds;
const mine=()=>all()||who()===team;
const picks=t=>{const r=[];for(let k=st.i+1;k<=LAST;k++)if(st.own[k]===t)r.push(k);return r};
const nextMine=()=>picks(team).find(k=>ORD[k-1].rd<=rounds);

function step(){clearTimeout(timer);drawLog();if(over())return finish();
 $('undo').disabled=!hist.length;$('trade').hidden=false;
 if(mine()){$('skip').hidden=true;show();return}
 const n=nextMine();$('clk').innerHTML=`<b>Pick ${st.i+1}: ${who()}</b><p>On the clock. ${n?`You're up at No. ${n}.`:'You have no picks left.'}</p>${last()}`;
 $('skip').hidden=false;$('skip').textContent=n?'Skip to my pick':'Finish the draft';$('av').innerHTML='';$('off').innerHTML='';$('ctl').hidden=true;
 timer=setTimeout(()=>{take(cpu());step()},st.i<32?320:110)}
function cpu(){const k=st.i+1,t=who(),nd=st.need[t],got=st.got[t];let best=null,bs=1e9;const spread=1.2+k*.12;
 for(const p of st.left.slice().sort((a,b)=>a.m-b.m).slice(0,Math.round(45+k*.15))){const j=nd.indexOf(p.p),h=got[p.p]||0;
  let s=p.m-Math.log(-Math.log(Math.random()*.998+.001))*-spread;
  s+=j<0?(p.p==='QB'?(k>100?40:60):Math.min(14+k*.1,2+p.m*1.6)):-(8-j*1.5)*Math.min(1,.3+k/20);
  if(h)s+=p.p==='QB'?400:h*(h>1?45:18);
  if(s<bs){bs=s;best=p}}
 return best}
// grade = value (where he went against where we expect him to go) plus how badly the team needed the position
const LET=[[97,'A+'],[93,'A'],[90,'A-'],[87,'B+'],[83,'B'],[80,'B-'],[77,'C+'],[73,'C'],[70,'C-'],[60,'D']];
const letter=x=>(LET.find(([m])=>x>=m)||[0,'F'])[1];
function grade(p,t,k){const n=st.need[t],j=n.indexOf(p.p),had=st.got[t][p.p]||0,e=p.r<=100?p.r:p.m,d=(k-e)/(4+k*.22);
 let x=86+Math.max(-32,Math.min(10,d*(d<0?7:6))),why;
 if(j>=0){x+=j<2?5:3;why=`Fills a need at ${p.p}`}
 else if(had){x-=p.p==='QB'?18:4*had;why=`Pick No. ${had+1} at ${p.p}`}
 else if(!n.length)why='Every listed need was already filled';
 else{x-=p.p==='QB'&&k<=100?12:4;why=`${p.p} isn't a listed need`}
 return{x:Math.max(50,Math.min(100,x)),why}}
const gc=l=>l[0]==='A'?'ga':l[0]==='B'?'gb':l[0]==='C'?'gc':'gd';
const badge=(l,big)=>`<span class="gr ${gc(l)}${big?' big':''}"><span class="vh">Grade </span>${l}</span>`;
function take(p,m){const t=who();st.log.push({k:st.i+1,t,id:p.id,me:!!m,g:m?grade(p,t,st.i+1):null});st.left.splice(st.left.indexOf(p),1);const n=st.need[t],j=n.indexOf(p.p);if(j>=0)n.splice(j,1);st.got[t][p.p]=(st.got[t][p.p]||0)+1;st.i++;offers=null}
function drawLog(){const ev=st.log.map(x=>({k:x.k,me:x.me,h:`${x.k}. ${x.t}: ${esc(BY[x.id].n)}, ${BY[x.id].p}, ${esc(BY[x.id].s)}${x.g?' '+badge(letter(x.g.x)):''}`})).concat(st.trades.map(x=>({k:x.at-.5,me:1,h:esc(x.txt)})));
 ev.sort((a,b)=>b.k-a.k);$('tk').innerHTML=ev.map(x=>`<li${x.me?' class="me"':''}>${x.h}</li>`).join('')||'<li>No picks yet.</li>'}
function show(){const o=cur(),t=who(),n=st.need[t],via=o.t!==t?o.t:o.via;$('ctl').hidden=false;const rest=picks(t).slice(1,5);
 $('clk').innerHTML=`<b>Pick ${o.k}: ${t}, you're up</b><p>${via?'From the '+via+'. ':''}${n.length?'Needs: '+n.join(', ')+'.':'You filled every listed need.'}${rest.length?` Next: ${rest.join(', ')}.`:''}</p>${last()}`;
 if(!offers)offers=all()?[]:makeOffers();
 $('off').innerHTML=offers.length?`<h3>Trade offers</h3><ul class="ofr">${offers.map((f,i)=>`<li><span><b>${f.t}</b> want No. ${o.k}<small class="m">You get ${esc(say(f.get,f.t))}</small></span><span class="row"><button class="btn ln" type="button" data-o="${i}" aria-label="Accept the ${f.t} offer">Accept</button><button class="btn ln" type="button" data-c="${i}" aria-label="Counter the ${f.t} offer">Counter</button></span></li>`).join('')}</ul>`:'';
 list()}
const size=p=>[p.h,p.w?p.w+' lbs':''].filter(Boolean).join(', ');
function list(){const v=$('q').value.trim().toLowerCase(),n=st.need[who()];
 const L=st.left.filter(p=>(pos==='All'||(pos==='Awards'?p.hon.length:p.p===pos))&&(!v||(p.n+' '+p.s).toLowerCase().includes(v))).slice(0,v||pos!=='All'?70:30);
 $('av').innerHTML=L.map(p=>`<li><i>${p.r}</i><span><b>${esc(p.n)}</b>${n.includes(p.p)?'<span class="need">Need</span>':''}<small class="m">${[p.p,p.s,size(p)].filter(Boolean).map(esc).join(', ')}</small><small class="st">${p.st?esc(p.st):'No 2026 stats listed'}</small>${p.hon.length?`<small class="aw">${p.hon.map(esc).join(', ')}</small>`:''}</span><button class="btn" type="button" data-id="${p.id}" aria-label="Draft ${esc(p.n)}">Draft</button></li>`).join('')||'<li class="none">No one left who matches. Clear the search or pick another position.</li>'}
$('av').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!st||over()||!mine())return;const p=st.left.find(x=>x.id===b.dataset.id);if(!p)return;hist.push(copy(st));$('q').value='';take(p,true);step();if(st&&matchMedia('(max-width:760px)').matches&&!$('live').hidden)$('live').scrollIntoView()});
$('off').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c){const f=offers[+b.dataset.c];return openTrade(f.t,f.give,f.get,true)}const f=offers[+b.dataset.o];deal(me(),f.t,f.give,f.get)});
$('q').addEventListener('input',()=>st&&mine()&&list());
$('pos').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pos=b.dataset.p;press($('pos'),b);list()});
$('skip').addEventListener('click',()=>{clearTimeout(timer);while(!over()&&!mine())take(cpu());step()});
$('undo').addEventListener('click',()=>{if(!hist.length)return;clearTimeout(timer);st=hist.pop();offers=null;closeTrade();step()});
$('quit').addEventListener('click',reset);$('again').addEventListener('click',reset);
function reset(){clearTimeout(timer);st=null;$('live').hidden=true;$('done').hidden=true;$('setup').hidden=false;$('setup').scrollIntoView()}

/* trades */
const assets=t=>picks(t).concat(st.fut[t],st.ros[t]);
function deal(a,b,give,get){hist.push(copy(st));
 const mv=(L,f,t)=>{for(const x of L){if(isN(x)){st.own[x]=t;continue}const k=isP(x)?'ros':'fut';st[k][f].splice(st[k][f].indexOf(x),1);st[k][t].push(x);
  // a good player fills the new team's need and leaves a hole behind
  if(isP(x)){const p=pl(x),j=st.need[t].indexOf(p.p);if(j>=0&&p.v>=250)st.need[t].splice(j,1);if(p.v>=300&&!st.need[f].includes(p.p))st.need[f].unshift(p.p)}}};
 mv(give,a,b);mv(get,b,a);st.trades.push({at:st.i+1,txt:`Trade: ${a} send ${say(give,a)} to the ${b} for ${say(get,b)}`});offers=null;closeTrade();step();$('live').scrollIntoView()}
// how a computer team sees each side. Extra pieces count for less, so ten late picks can't buy a star
const topQB=t=>Math.max(0,...st.ros[t].filter(a=>pl(a).p==='QB').map(av));
const inV=(t,L)=>L.map(a=>{if(!isP(a))return av(a);const p=pl(a);return p.v*(p.p==='QB'&&topQB(t)>=1200&&!st.need[t].includes('QB')?.45:st.need[t].includes(p.p)?1.06:.9)}).sort((a,b)=>b-a).reduce((s,v,i)=>s+v*[1,1,.95,.85,.75,.65,.55,.45][Math.min(i,7)],0);
const outV=(t,L)=>L.reduce((s,a)=>s+av(a)*(isP(a)?(pl(a).p==='QB'&&av(a)===topQB(t)&&av(a)>=1200?1.25:1.1):1),0);
const like=()=>tr.from?.93:.97;
const fair=(t,give,get)=>inV(t,give)>=outV(t,get)*like();
// teams a few spots back that want someone still on the board
function makeOffers(){const k=st.i+1,V=val(k),out=[];const top=st.left.slice(0,8);const c=[];const seen=new Set([team]);
 for(let j=k+2;j<=Math.min(LAST,k+22+k*.12);j++){const t=st.own[j];if(seen.has(t))continue;seen.add(t);const w=top.findIndex(p=>st.need[t].includes(p.p));if(w>=0)c.push([w+Math.random()*7,t,j])}
 c.sort((a,b)=>a[0]-b[0]);const want=Math.random()<.25?1:Math.random()<.6?2:3;
 for(const[,t,j]of c){if(out.length>=want)break;const g=V-val(j),hi=Math.max(g*1.22,g+6);let best=null;
  const men=st.ros[t].filter(a=>st.need[team].includes(pl(a).p)&&av(a)<=hi&&av(a)>=g*.3).slice(0,3),vet=men.length&&Math.random()<.4;
  const A=picks(t).filter(x=>x!==j).slice(0,8).concat(st.fut[t].filter(a=>a.split(':')[3]<4&&a.split(':')[1]<2030),vet?men:[]).map(a=>[a,av(a)]);
  const chk=(L,s)=>{if(s>=g&&s<=hi&&(!vet||L.some(isP))&&(!best||s+L.length*8<best[1]))best=[L,s+L.length*8]};
  for(let x=0;x<A.length;x++){chk([A[x][0]],A[x][1]);for(let y=x+1;y<A.length;y++){chk([A[x][0],A[y][0]],A[x][1]+A[y][1]);for(let z=y+1;z<A.length;z++)chk([A[x][0],A[y][0],A[z][0]],A[x][1]+A[y][1]+A[z][1])}}
  if(best)out.push({t,give:[k],get:[j,...best[0]]})}
 return out}
let shut=new Set();
function openTrade(b,give,get,from){clearTimeout(timer);tr={a:me(),b,give:new Set(give),get:new Set(get),from:!!from,ctr:null,n:0,note:''};shut=new Set();$('main').hidden=true;$('tr').hidden=false;$('clk').parentNode.hidden=true;
 $('tw').innerHTML=names.filter(n=>n!==tr.a).map(n=>[n,picks(n)[0]]).sort((x,y)=>(x[1]||999)-(y[1]||999)).map(([n,k])=>{return `<option value="${n}"${n===b?' selected':''}>${n}: ${k?`pick ${k}`:'no 2027 picks'}</option>`}).join('');drawTrade();$('live').scrollIntoView()}
$('trade').addEventListener('click',()=>{if(!st||over())return;const m=mine(),k=st.i+1,other=m?st.own.slice(k+1).find(t=>t!==me()):who();openTrade(other,m?[k]:[],m?[]:[k])});
$('tw').addEventListener('change',()=>{tr.b=$('tw').value;tr.get.clear();tr.from=false;tr.ctr=null;tr.n=0;tr.note='';drawTrade()});
const btn=(a,sel,side,t)=>{let l,m='';if(isN(a))l=`No. ${a}, round ${ORD[a-1].rd}`;else if(isP(a)){const p=pl(a);l=p.n;m=`<small>${p.p}, age ${p.a}. Signed through ${p.u}. $${p.c}M cap hit in 2027</small>`}else{const[,y,o,r]=a.split(':');l=`${y} ${RN[r]}`;if(o!==t)m=`<small>From the ${o}</small>`}
 return `<button type="button" data-s="${side}" data-a="${esc(a)}" aria-pressed="${sel.has(a)}">${esc(l)}${m}<small class="pt">${pts(av(a))}</small></button>`};
const box=(t,sel,side)=>{const L=picks(t),grp=(key,name,A)=>{if(!A.length)return'';const n=A.filter(a=>sel.has(a)).length;return `<details data-k="${side+key}"${shut.has(side+key)?' open':''}><summary>${name}<span>${n?n+' picked':A.length}</span></summary><div class="as">${A.map(a=>btn(a,sel,side,t)).join('')}</div></details>`};
 return `<h4>2027 picks</h4>${L.length?`<div class="as">${L.map(a=>btn(a,sel,side,t)).join('')}</div>`:'<p class="m">None left.</p>'}<h4>Players signed for 2027</h4>${grp('p','Pick a player',st.ros[t].slice().sort((a,b)=>av(b)-av(a)))}<h4>Future picks</h4>${YRS.map(y=>grp(y,y+' draft',st.fut[t].filter(a=>+a.split(':')[1]===y))).join('')}`};
function verdict(){const g=[...tr.give],r=[...tr.get];if(!g.length||!r.length)return[0,'Pick at least one thing on each side.'];
 if(all())return[2,'You run every team, so any deal goes.'];
 if(st.cold[tr.b]===st.i)return[0,`The ${tr.b} are done talking until the next pick. Try another team.`];
 if(g.length>8||r.length>8)return[0,'Keep it to eight things or fewer on each side.'];
 const x=inV(tr.b,g),y=outV(tr.b,r);
 if(x>=y*like())return[2,x>y*1.3+8?`The ${tr.b} say yes fast. You're overpaying.`:`The ${tr.b} say yes.`];
 return[1,x>=y*.85?`Close, but the ${tr.b} want a little more.`:`The ${tr.b} want more than that.`]}
const chips=(L,t)=>[...L].sort((a,b)=>av(b)-av(a)).map(a=>`${esc(an(a,t))} (${pts(av(a))})`).join(', ')||'Nothing yet';
function drawTrade(){const[ok,msg]=verdict(),c=tr.ctr;$('tga').textContent=`${tr.a} give`;$('tgb').textContent=`${tr.b} give`;$('ta').innerHTML=box(tr.a,tr.give,'a');$('tb').innerHTML=box(tr.b,tr.get,'b');
 const x=sum([...tr.give]),y=sum([...tr.get]);
 $('tv').innerHTML=c?`<p><b>The ${tr.b} counter</b></p><p>You send ${esc(say(c.give,tr.a))}.<br>You get ${esc(say(c.get,tr.b))}.</p><p class="m">${pts(sum(c.give))} out, ${pts(sum(c.get))} back.${tr.n>2?' This is their last offer.':''}</p>`
  :`<p><b>${esc(tr.note||msg)}</b></p><p class="ch">You send: ${chips(tr.give,tr.a)}<br>You get: ${chips(tr.get,tr.b)}</p><p class="m">${tr.give.size?pts(x):'0 points'} out, ${tr.get.size?pts(y):'0 points'} back.</p>`;
 $('tgo').disabled=!c&&!ok;$('tgo').textContent=c?'Accept the counter':ok===1?'Send the offer':'Make the trade';$('tch').hidden=!c;$('tno').textContent=c?'Walk away':'Cancel'}
// find the smallest change that gets the computer team to yes
function counter(){const t=tr.b,G=[...tr.give],R=[...tr.get],goal=outV(t,R)*like(),now=inV(t,G);
 const add=()=>{let best=null;const q=topQB(tr.a),C=assets(tr.a).filter(a=>!tr.give.has(a)&&!(isP(a)&&pl(a).p==='QB'&&av(a)===q)&&av(a)>=(goal-now)*.05).sort((a,b)=>av(b)-av(a));
  const chk=X=>{const s=inV(t,G.concat(X));if(s<goal)return;const cost=s+X.length*goal*.02+X.filter(isP).length*goal*.05;if(!best||cost<best[1])best=[X,cost]};
  if(G.length<8)for(const a of C)chk([a]);
  if(G.length<7)for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++)chk([C[i],C[j]]);
  if(!best&&G.length<6){const D=C.slice(0,14);for(let i=0;i<D.length;i++)for(let j=i+1;j<D.length;j++)for(let k=j+1;k<D.length;k++)chk([D[i],D[j],D[k]])}
  return best&&best[1]<goal*1.35+60?{give:G.concat(best[0]),get:R}:null};
 // or keep what you offered and send back less
 const less=()=>{let best=null;const lim=now/like(),chk=X=>{const s=outV(t,X);if(X.length&&s<=lim&&s>=lim*.6&&(!best||s>best[1]))best=[X,s]};
  for(let i=0;i<R.length;i++){const X=R.filter((_,j)=>j!==i);chk(X);for(const a of assets(t))if(!tr.get.has(a)&&av(a)<av(R[i])&&!(isP(a)&&pl(a).p==='QB'))chk(X.concat(a))}
  return best?{give:G,get:best[0]}:null};
 if(now<goal*.3)return null;
 return tr.from?less()||add():add()||less()}
$('tgo').addEventListener('click',()=>{if(!tr)return;const by=(a,b)=>av(b)-av(a);
 if(tr.ctr){const c=tr.ctr;return deal(tr.a,tr.b,c.give.sort(by),c.get.sort(by))}
 const[ok]=verdict();if(ok===2)return deal(tr.a,tr.b,[...tr.give].sort(by),[...tr.get].sort(by));if(!ok)return;
 tr.n++;const c=tr.n>3?null:counter();
 if(c)tr.ctr=c;else if(tr.n>3)st.cold[tr.b]=st.i;else tr.note=`The ${tr.b} hang up. You're not close.`;
 drawTrade()});
$('tch').addEventListener('click',()=>{const c=tr.ctr;tr.give=new Set(c.give);tr.get=new Set(c.get);tr.ctr=null;drawTrade()});
for(const id of['ta','tb']){$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=/^\d+$/.test(b.dataset.a)?+b.dataset.a:b.dataset.a,S=b.dataset.s==='a'?tr.give:tr.get;S.has(a)?S.delete(a):S.add(a);tr.ctr=null;tr.note='';drawTrade();const n=[...$(id).querySelectorAll('button')].find(c=>c.dataset.a===String(a));if(n)n.focus({preventScroll:true})});
 $(id).addEventListener('toggle',e=>{const k=e.target.dataset.k;if(k)e.target.open?shut.add(k):shut.delete(k)},true)}
function closeTrade(){tr=null;$('tr').hidden=true;$('main').hidden=false;$('clk').parentNode.hidden=false}
$('tno').addEventListener('click',()=>{closeTrade();step()});

function finish(){const m=st.log.filter(x=>x.me);$('live').hidden=true;$('done').hidden=false;
 $('dt').textContent=all()?'Your mock draft':`Your ${team} draft`;
 // early picks count more toward the overall grade
 const wt=m.reduce((a,x)=>a+Math.sqrt(val(x.k)),0),ov=m.length?letter(m.reduce((a,x)=>a+x.g.x*Math.sqrt(val(x.k)),0)/wt):'';
 const bs=m.slice().sort((a,b)=>b.g.x-a.g.x||a.k-b.k)[0],ws=m.slice().sort((a,b)=>a.g.x-b.g.x||a.k-b.k)[0];
 $('ov').innerHTML=m.length?`${badge(ov,1)}<div><h3>Overall grade</h3><p>${m.length>1?`Best pick: ${esc(BY[bs.id].n)} at ${bs.k}.${ws.g.x<80?` Toughest to defend: ${esc(BY[ws.id].n)} at ${ws.k}.`:''}`:`${m.length} pick${m.length>1?'s':''}, graded on value and need.`}</p></div>`:'';
 $('res').innerHTML=m.map(x=>{const p=BY[x.id],d=(x.k-p.r)/(4+x.k*.22),v=p.r>150?'Depth pick':p.r>100?'Sleeper':d>=.7?`Steal: our No. ${p.r}`:d<=-.8?`Reach: our No. ${p.r}`:`Fair value: our No. ${p.r}`;
  return `<li><i>${x.k}</i><span><b>${esc(p.n)}</b> ${badge(letter(x.g.x))}<small>${p.p}, ${esc(p.s)}${all()?'. '+x.t:''}</small><small>${esc(size(p))}</small></span><span class="${p.r<=100?d>=.7?'good':d<=-.8?'bad':'':''}">${v}<small class="why">${esc(x.g.why)}</small>${p.st?`<small>${esc(p.st)}</small>`:''}${p.hon.length?`<small class="aw">${p.hon.map(esc).join(', ')}</small>`:''}</span></li>`}).join('')||'<li class="none">You traded out of every pick.</li>';
 const was=all()?[]:FUT0[team].concat(NFL[team].map(p=>'p:'+p.id)),now=all()?[]:st.fut[team].concat(st.ros[team]),plus=now.filter(a=>!was.includes(a)),less=was.filter(a=>!now.includes(a)),ls=(L,f)=>L.filter(f).map(a=>isP(a)?`${pl(a).n}, ${pl(a).p}`:an(a,team).replace(/^(a|the) /,'')).join('; ');
 const line=(h,x)=>x?`<p><b>${h}:</b> ${esc(x)}</p>`:'';
 $('trs').innerHTML=st.trades.length?`<h3>Your trades</h3><ul>${st.trades.map(x=>`<li>${esc(x.txt.slice(7))}</li>`).join('')}</ul>${line('Players added',ls(plus,isP))}${line('Players traded away',ls(less,isP))}${line('Future picks added',ls(plus,a=>!isP(a)))}${line('Future picks traded away',ls(less,a=>!isP(a)))}`:'';
 const top=m.slice(0,all()?5:4).map(x=>`${x.k}. ${BY[x.id].n}, ${BY[x.id].p}`).join('\n'),n=st.trades.length;
 $('share').href='https://x.com/intent/post?text='+encodeURIComponent(`My ${all()?'2027':team} mock draft${ov?` got ${/^[AF]/.test(ov)?'an':'a'} ${gradeWords(ov)}`:''}${n?` with ${n} trade${n>1?'s':''}`:''}:\n\n${top}\n\nBeat it: `)+'&url='+encodeURIComponent('https://thedraftpavement.com/simulator.html');
 $('done').scrollIntoView();save(m);
 const got=plus.filter(isP).map(a=>pl(a).n);
 card(m,ov,got,`My ${all()?'2027':team} mock draft${ov?`: ${gradeWords(ov)}`:''}. Beat it: https://thedraftpavement.com/simulator.html`)}
// draw the finished draft as a 1080 x 1350 picture people can share or save
let cardId=0;
async function card(m,ov,got,txt){const id=++cardId;for(const i of['sc','scs','scd'])$(i).hidden=true;
 try{
  const F='"Barlow Condensed",Impact,sans-serif',B='Barlow,Arial,sans-serif',im=new Image();im.src='card-bg.jpg';
  await Promise.all([im.decode(),Promise.race([Promise.all([document.fonts.load('700 80px "Barlow Condensed"'),document.fonts.load('600 36px Barlow')]).catch(()=>0),new Promise(r=>setTimeout(r,3000))])]);
  const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d');x.drawImage(im,0,0,1080,1350);x.textBaseline='middle';
  const t=(s,X,Y,z,f,w,max,col='#17181a',al='left')=>{x.fillStyle=col;x.textAlign=al;do x.font=`${w} ${z}px ${f}`;while(x.measureText(s).width>max&&z-->20);x.fillText(s,X,Y);return x.measureText(s).width};
  const cut=(s,z,f,w,max)=>{x.font=`${w} ${z}px ${f}`;if(x.measureText(s).width<=max)return s;while(s&&x.measureText(s+'…').width>max)s=s.slice(0,-1);return s.trim()+'…'};
  const BG={ga:'#1f7a3d',gb:'#2f6690',gc:'#e0a81c',gd:'#111'},box=(l,X,Y,w,h,z)=>{const k=gc(l);x.fillStyle=BG[k]||'#5b6068';x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,8):x.rect(X,Y,w,h);x.fill();t(l,X+w/2,Y+h/2+z*.04,z,F,700,w-8,k==='gc'?'#111':'#fff','center')};
  const n=m.length,tn=st.trades.length;
  t(all()?'2027 NFL mock draft, all 32 teams':'2027 NFL mock draft',64,160,38,B,600,700);
  t(all()?'MY MOCK':team.toUpperCase(),58,272,184,F,700,ov?716:950);
  if(ov){box(ov,826,146,190,170,140);t('Overall grade',921,340,27,B,600,200,'#17181a','center')}
  t(`${n} pick${n===1?'':'s'}${tn?`, ${tn} trade${tn===1?'':'s'}`:` in ${rounds} round${rounds>1?'s':''}`}${got.length?`. Traded for ${got.length>2?got.slice(0,2).join(', ')+` and ${got.length-2} more`:got.join(' and ')}`:''}`,64,404,38,B,600,952);
  const max=12,L=n>max?m.slice(0,max-1):m,R=n>max?max:Math.max(n,1),h=Math.min(n<4?162:108,648/R),two=h>=90,z=h>130?1.4:1;
  L.forEach((q,i)=>{const p=BY[q.id],y=456+h*i,mid=y+h/2,sub=`${all()?q.t+', ':''}${p.p}, ${p.s}`;
   t(String(q.k),64,mid,two?76*z:Math.min(54,h*.86),F,700,110*z,'#7d5600');
   if(two){t(p.n,64+122*z,mid-16*z,58*z,F,700,850-122*z);t(sub,64+122*z,mid+29*z,30*z,B,600,850-122*z,'#3b3a36')}
   else{const w=t(p.n,166,mid,Math.min(48,h*.78),F,700,470);x.textAlign='left';const s=cut(sub,28,B,600,730-w);t(s,166+w+18,mid+4,28,B,600,740-w,'#3b3a36')}
   const bh=Math.min(58*z,h-12);box(letter(q.g.x),1016-80*z,mid-bh/2,80*z,bh,bh*.72);
   if(i<R-1){x.fillStyle='#b9b7b0';x.fillRect(64,y+h-1.5,952,3)}});
  if(n>max)t(`Plus ${n-max+1} more picks`,64,456+h*(max-.5),36,B,600,952);
  if(!n)t('Traded out of every pick',64,510,58,F,700,952);
  t('Think you can beat it?',64,1158,54,F,700,520);t('thedraftpavement.com',1016,1160,33,B,600,380,'#17181a','right');
  const bl=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));if(id!==cardId||!bl)return;
  const nm=`${(all()?'my':team.toLowerCase())}-mock-draft.jpg`,u=URL.createObjectURL(bl),file=new File([bl],nm,{type:'image/jpeg'});
  if($('sci').src.startsWith('blob:'))URL.revokeObjectURL($('sci').src);
  $('sci').src=u;$('sci').alt=`${all()?'My':team} mock draft card${ov?`, overall grade ${ov}`:''}: `+L.map(q=>`${q.k}. ${BY[q.id].n}`).join(', ');
  const can=!!(navigator.canShare&&navigator.canShare({files:[file]}));
  // iPhones put downloads in Files, so there we open the share sheet with only the picture, which offers Save Image (goes to Photos)
  const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  $('scn').textContent=ios?(can?'To keep it, tap Save to Photos, then choose Save Image.':'Press and hold the picture, then choose Save to Photos.'):'Save it and post it anywhere.';
  $('scd').textContent=ios?'Save to Photos':'Save your draft';
  $('scd').onclick=ios?e=>{e.preventDefault();navigator.share({files:[file]}).catch(()=>{})}:null;
  $('scs').hidden=!can;$('scs').onclick=()=>navigator.share({files:[file],text:txt}).catch(()=>{});
  $('scd').href=u;$('scd').download=nm;$('scd').className=can?'btn ln':'btn';$('scd').hidden=ios&&!can;$('sc').hidden=false
 }catch(e){console.warn('no draft card',e)}}
function save(m){const s=$('saved');s.textContent='';if(!DB.url||!DB.key||!m.some(x=>!BY[x.id].nodb))return;
 fetch(DB.url+'/rest/v1/rpc/submit_draft',{method:'POST',headers:{apikey:DB.key,'Content-Type':'application/json'},body:JSON.stringify({p_draft:st.id,p_rounds:rounds,p_picks:m.filter(x=>!BY[x.id].nodb).map(x=>({k:x.k,t:x.t,id:x.id}))})})
 .then(r=>{s.textContent=r.ok?'Your picks now count toward average draft position.':"We couldn't save these picks, so they won't count toward average draft position."}).catch(()=>{s.textContent="We couldn't save these picks, so they won't count toward average draft position."})}
const h=decodeURIComponent(location.hash.slice(1));const b=[...$('teams').children].find(x=>x.dataset.t.toLowerCase()===h);if(b)b.click();else ready();
}
