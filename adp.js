{
const $=i=>document.getElementById(i),DB=window.DP_DB||{},by=Object.fromEntries(DP.players.map(p=>[p.id,p]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rpc=f=>fetch(DB.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:DB.key,'Content-Type':'application/json'},body:'{}'}).then(r=>{if(!r.ok)throw r;return r.json()});
if(DB.url&&DB.key)Promise.all([rpc('get_adp'),rpc('get_team_favorites')]).then(([a,t])=>{
 a=a.filter(x=>by[x.player]);if(!a.length)return;
 $('empty').hidden=true;$('adp').hidden=false;
 $('rows').innerHTML=a.map(x=>{const p=by[x.player],d=Math.round(p.r-x.adp);return `<tr><td><b>${esc(p.n)}</b><small class="m">${p.p}, ${esc(p.s)}</small></td><td class="n">${(+x.adp).toFixed(1)}</td><td class="n">${p.r}</td><td class="n">${+x.drafts}</td></tr>`}).join('');
 $('fav').innerHTML=t.filter(x=>by[x.player]).map(x=>`<li><b>${esc(x.team)}</b>: ${esc(by[x.player].n)}, ${by[x.player].p} <small class="m">${+x.times} of ${+x.drafts} drafts</small></li>`).join('');
}).catch(()=>{$('emsg').textContent="Average draft position didn't load. Refresh the page to try again."});
}
