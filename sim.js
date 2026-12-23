{
const $=i=>document.getElementById(i),P=DP.players,ORD=DP.order,T=DP.teams,DB=window.DP_DB||{},names=Object.keys(T),LAST=ORD.length;
const BY=Object.fromEntries(P.map(p=>[p.id,p]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// where the computer expects each player to go: sleepers slide back among the deeper names
for(const p of P)p.m=p.r<=100?p.r:p.r<=150?115+(p.r-101)*3.2:101+(p.r-151)*.8;
// Jimmy Johnson trade chart, filled in between these points
const AN=[[1,3000],[2,2600],[3,2200],[4,1800],[5,1700],[6,1600],[7,1500],[8,1400],[10,1300],[12,1200],[16,1000],[20,850],[24,740],[28,660],[32,590],[40,500],[50,400],[64,270],[80,190],[100,100],[112,70],[128,44],[144,34],[160,27],[176,21],[192,15],[208,9],[224,3],[257,1]];
const val=k=>{for(let i=1;i<AN.length;i++)if(k<=AN[i][0]){const[a,x]=AN[i-1],[b,y]=AN[i];return x*Math.pow(y/x,(k-a)/(b-a))}return 1};
const FV={1:420,2:170,3:65},RN=['','1st','2nd','3rd'];
// an asset is a pick number, or "f:Team:round" for a 2028 pick
const av=a=>typeof a==='number'?val(a):FV[a.split(':')[2]];
const sum=L=>L.reduce((s,a)=>s+av(a),0),fmt=n=>Math.max(1,Math.round(n)).toLocaleString('en-US');
const an=a=>{if(typeof a==='number')return `No. ${a}`;const[,t,r]=a.split(':');return `a 2028 ${RN[r]}`};
const al=a=>typeof a==='number'?`No. ${a}, round ${ORD[a-1].rd}`:`2028 ${RN[a.split(':')[2]]}, ${a.split(':')[1]}`;
const say=L=>{const x=L.map(an);return x.length<2?x.join(''):x.slice(0,-1).join(', ')+' and '+x[x.length-1]};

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
const fresh=()=>({id:uid(),i:0,left:P.slice(),log:[],trades:[],own:[''].concat(ORD.map(o=>o.t)),fut:Object.fromEntries(names.map(n=>[n,[1,2,3].map(r=>`f:${n}:${r}`)])),need:Object.fromEntries(names.map(n=>[n,T[n].needs.slice()])),got:Object.fromEntries(names.map(n=>[n,{}]))});
const copy=s=>({...s,left:s.left.slice(),log:s.log.slice(),trades:s.trades.slice(),own:s.own.slice(),fut:Object.fromEntries(names.map(n=>[n,s.fut[n].slice()])),need:Object.fromEntries(names.map(n=>[n,s.need[n].slice()])),got:Object.fromEntries(names.map(n=>[n,{...s.got[n]}]))});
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
 $('off').innerHTML=offers.length?`<h3>Trade offers</h3><ul class="ofr">${offers.map((f,i)=>`<li><span><b>${f.t}</b> want No. ${o.k}<small class="m">You get ${esc(say(f.get))}</small></span><button class="btn ln" type="button" data-o="${i}" aria-label="Accept the ${f.t} offer">Accept</button></li>`).join('')}</ul>`:'';
 list()}
const size=p=>[p.h,p.w?p.w+' lbs':''].filter(Boolean).join(', ');
function list(){const v=$('q').value.trim().toLowerCase(),n=st.need[who()];
 const L=st.left.filter(p=>(pos==='All'||(pos==='Awards'?p.hon.length:p.p===pos))&&(!v||(p.n+' '+p.s).toLowerCase().includes(v))).slice(0,v||pos!=='All'?70:30);
 $('av').innerHTML=L.map(p=>`<li><i>${p.r}</i><span><b>${esc(p.n)}</b>${n.includes(p.p)?'<span class="need">Need</span>':''}<small class="m">${[p.p,p.s,size(p)].filter(Boolean).map(esc).join(', ')}</small><small class="st">${p.st?esc(p.st):'No 2026 stats listed'}</small>${p.hon.length?`<small class="aw">${p.hon.map(esc).join(', ')}</small>`:''}</span><button class="btn" type="button" data-id="${p.id}" aria-label="Draft ${esc(p.n)}">Draft</button></li>`).join('')||'<li class="none">No one left who matches. Clear the search or pick another position.</li>'}
$('av').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!st||over()||!mine())return;const p=st.left.find(x=>x.id===b.dataset.id);if(!p)return;hist.push(copy(st));$('q').value='';take(p,true);step();if(st&&matchMedia('(max-width:760px)').matches&&!$('live').hidden)$('live').scrollIntoView()});
$('off').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const f=offers[+b.dataset.o];deal(me(),f.t,f.give,f.get)});
$('q').addEventListener('input',()=>st&&mine()&&list());
$('pos').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pos=b.dataset.p;press($('pos'),b);list()});
$('skip').addEventListener('click',()=>{clearTimeout(timer);while(!over()&&!mine())take(cpu());step()});
$('undo').addEventListener('click',()=>{if(!hist.length)return;clearTimeout(timer);st=hist.pop();offers=null;closeTrade();step()});
$('quit').addEventListener('click',reset);$('again').addEventListener('click',reset);
function reset(){clearTimeout(timer);st=null;$('live').hidden=true;$('done').hidden=true;$('setup').hidden=false;$('setup').scrollIntoView()}

/* trades */
function deal(a,b,give,get){hist.push(copy(st));const mv=(L,f,t)=>{for(const x of L){if(typeof x==='number')st.own[x]=t;else{st.fut[f].splice(st.fut[f].indexOf(x),1);st.fut[t].push(x)}}};
 mv(give,a,b);mv(get,b,a);st.trades.push({at:st.i+1,txt:`Trade: ${a} send ${say(give)} to the ${b} for ${say(get)}`});offers=null;closeTrade();step();$('live').scrollIntoView()}
// teams a few spots back that want someone still on the board
function makeOffers(){const k=st.i+1,V=val(k),out=[];const top=st.left.slice(0,8);const c=[];const seen=new Set([team]);
 for(let j=k+2;j<=Math.min(LAST,k+22+k*.12);j++){const t=st.own[j];if(seen.has(t))continue;seen.add(t);const w=top.findIndex(p=>st.need[t].includes(p.p));if(w>=0)c.push([w+Math.random()*7,t,j])}
 c.sort((a,b)=>a[0]-b[0]);const want=Math.random()<.25?1:Math.random()<.6?2:3;
 for(const[,t,j]of c){if(out.length>=want)break;const g=V-val(j),A=picks(t).filter(x=>x!==j).concat(st.fut[t]).map(a=>[a,av(a)]);let best=null;const hi=Math.max(g*1.22,g+6);
  const chk=(L,s)=>{if(s>=g&&s<=hi&&(!best||s+L.length*8<best[1]))best=[L,s+L.length*8]};
  for(let x=0;x<A.length;x++){chk([A[x][0]],A[x][1]);for(let y=x+1;y<A.length;y++){chk([A[x][0],A[y][0]],A[x][1]+A[y][1]);for(let z=y+1;z<A.length&&A.length<16;z++)chk([A[x][0],A[y][0],A[z][0]],A[x][1]+A[y][1]+A[z][1])}}
  if(best)out.push({t,give:[k],get:[j,...best[0]]})}
 return out}
$('trade').addEventListener('click',()=>{clearTimeout(timer);if(!st||over())return;const m=mine(),k=st.i+1;const other=m?st.own.slice(k+1).find(t=>t!==me()):who();
 tr={a:me(),b:other,give:new Set(m?[k]:[]),get:new Set(m?[]:[k])};$('main').hidden=true;$('tr').hidden=false;$('clk').parentNode.hidden=true;
 $('tw').innerHTML=names.filter(n=>n!==tr.a).map(n=>`<option${n===other?' selected':''}>${n}</option>`).join('');drawTrade();$('live').scrollIntoView()});
$('tw').addEventListener('change',()=>{tr.b=$('tw').value;tr.get.clear();drawTrade()});
const box=(t,sel,side)=>picks(t).concat(st.fut[t]).map(a=>`<button type="button" data-s="${side}" data-a="${esc(a)}" aria-pressed="${sel.has(a)}">${al(a)}<small>${fmt(av(a))}</small></button>`).join('')||'<p class="m">No picks left to trade.</p>';
function verdict(){const g=[...tr.give],r=[...tr.get],x=sum(g),y=sum(r);if(!g.length||!r.length)return[false,'Pick at least one pick on each side.'];
 if(all())return[true,'You run every team, so any deal goes.'];
 if(g.length>5)return[false,"That's too many picks. Offer five or fewer."];
 if(x>=y*.97)return[true,x>y*1.3+8?`The ${tr.b} say yes fast. You're overpaying.`:`The ${tr.b} say yes.`];
 return[false,`The ${tr.b} say no. Add about ${fmt(y*.97-x)} points.`]}
function drawTrade(){const[ok,msg]=verdict();$('tga').textContent=`${tr.a} give`;$('tgb').textContent=`${tr.b} give`;$('ta').innerHTML=box(tr.a,tr.give,'a');$('tb').innerHTML=box(tr.b,tr.get,'b');
 const x=sum([...tr.give]),y=sum([...tr.get]);$('tv').innerHTML=`<p><b>${esc(msg)}</b></p><p>${tr.give.size?fmt(x):0} points out, ${tr.get.size?fmt(y):0} points back.</p>`;$('tgo').disabled=!ok}
for(const id of['ta','tb'])$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=/^\d+$/.test(b.dataset.a)?+b.dataset.a:b.dataset.a,S=b.dataset.s==='a'?tr.give:tr.get;S.has(a)?S.delete(a):S.add(a);drawTrade();const n=[...$(id).children].find(c=>c.dataset.a===String(a));if(n)n.focus({preventScroll:true})});
function closeTrade(){tr=null;$('tr').hidden=true;$('main').hidden=false;$('clk').parentNode.hidden=false}
$('tgo').addEventListener('click',()=>{if(tr&&verdict()[0])deal(tr.a,tr.b,[...tr.give].sort((a,b)=>av(b)-av(a)),[...tr.get].sort((a,b)=>av(b)-av(a)))});
$('tno').addEventListener('click',()=>{closeTrade();step()});

function finish(){const m=st.log.filter(x=>x.me);$('live').hidden=true;$('done').hidden=false;
 $('dt').textContent=all()?'Your mock draft':`Your ${team} draft`;
 // early picks count more toward the overall grade
 const wt=m.reduce((a,x)=>a+Math.sqrt(val(x.k)),0),ov=m.length?letter(m.reduce((a,x)=>a+x.g.x*Math.sqrt(val(x.k)),0)/wt):'';
 const bs=m.slice().sort((a,b)=>b.g.x-a.g.x||a.k-b.k)[0],ws=m.slice().sort((a,b)=>a.g.x-b.g.x||a.k-b.k)[0];
 $('ov').innerHTML=m.length?`${badge(ov,1)}<div><h3>Overall grade</h3><p>${m.length>1?`Best pick: ${esc(BY[bs.id].n)} at ${bs.k}.${ws.g.x<80?` Toughest to defend: ${esc(BY[ws.id].n)} at ${ws.k}.`:''}`:`${m.length} pick${m.length>1?'s':''}, graded on value and need.`}</p></div>`:'';
 $('res').innerHTML=m.map(x=>{const p=BY[x.id],d=(x.k-p.r)/(4+x.k*.22),v=p.r>150?'Depth pick':p.r>100?'Sleeper':d>=.7?`Steal: our No. ${p.r}`:d<=-.8?`Reach: our No. ${p.r}`:`Fair value: our No. ${p.r}`;
  return `<li><i>${x.k}</i><span><b>${esc(p.n)}</b> ${badge(letter(x.g.x))}<small>${p.p}, ${esc(p.s)}${all()?'. '+x.t:''}</small></span><span class="${p.r<=100?d>=.7?'good':d<=-.8?'bad':'':''}">${v}<small class="why">${esc(x.g.why)}</small>${p.st?`<small>${esc(p.st)}</small>`:''}${p.hon.length?`<small class="aw">${p.hon.map(esc).join(', ')}</small>`:''}</span></li>`}).join('')||'<li class="none">You traded out of every pick.</li>';
 const f=all()?[]:st.fut[team].filter(a=>a.split(':')[1]!==team),lost=all()?[]:[1,2,3].filter(r=>!st.fut[team].includes(`f:${team}:${r}`));
 $('trs').innerHTML=st.trades.length?`<h3>Your trades</h3><ul>${st.trades.map(x=>`<li>${esc(x.txt.slice(7))}</li>`).join('')}</ul>${f.length?`<p>Added for 2028: ${f.map(a=>`${a.split(':')[1]} ${RN[a.split(':')[2]]}`).join(', ')}.</p>`:''}${lost.length?`<p>Traded away for 2028: your ${lost.map(r=>RN[r]).join(', ')}.</p>`:''}`:'';
 const top=m.slice(0,all()?5:4).map(x=>`${x.k}. ${BY[x.id].n}, ${BY[x.id].p}`).join('\n'),n=st.trades.length;
 $('share').href='https://x.com/intent/post?text='+encodeURIComponent(`My ${all()?'2027':team} mock draft${ov?` got ${/^[AF]/.test(ov)?'an':'a'} ${ov}`:''}${n?` with ${n} trade${n>1?'s':''}`:''}:\n\n${top}\n\nBeat it: `)+'&url='+encodeURIComponent('https://thedraftpavement.com/simulator.html');
 $('done').scrollIntoView();save(m)}
function save(m){const s=$('saved');s.textContent='';if(!DB.url||!DB.key||!m.some(x=>!BY[x.id].nodb))return;
 fetch(DB.url+'/rest/v1/rpc/submit_draft',{method:'POST',headers:{apikey:DB.key,'Content-Type':'application/json'},body:JSON.stringify({p_draft:st.id,p_rounds:rounds,p_picks:m.filter(x=>!BY[x.id].nodb).map(x=>({k:x.k,t:x.t,id:x.id}))})})
 .then(r=>{s.textContent=r.ok?'Your picks now count toward average draft position.':"We couldn't save these picks, so they won't count toward average draft position."}).catch(()=>{s.textContent="We couldn't save these picks, so they won't count toward average draft position."})}
const h=decodeURIComponent(location.hash.slice(1));const b=[...$('teams').children].find(x=>x.dataset.t.toLowerCase()===h);if(b)b.click();else ready();
}
