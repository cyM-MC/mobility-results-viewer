'use strict';
const E=id=>document.getElementById(id);let catalog,cells=[],requestId=0;
const fmt=(v,n=1)=>v===null||!Number.isFinite(Number(v))?'—':Number(v).toFixed(n);
const selected=()=>cells.find(c=>c.week===Number(E('week').value)&&c.bin===Number(E('bin').value));
const title=(kind)=>catalog[kind][E(kind==='regions'?'region':kind==='categories'?'category':'group').value];
let publishedData;
async function get(url){
 if(url==='/api/catalog'){const r=await fetch('./catalog.json?v=20261220-behavior1');if(!r.ok)throw Error('暂时无法读取目录。');return r.json();}
 if(!publishedData){const r=await fetch('./display-data.json?v=20261220-behavior1');if(!r.ok)throw Error('暂时无法读取结果，请稍后重试。');publishedData=await r.json();}
 const q=new URLSearchParams(url.split('?')[1]);const v=publishedData.find(r=>r.region===q.get('region')&&r.category===q.get('category')&&r.group===q.get('group'));
 if(!v)throw Error('没有找到该条件的结果。');return {cells:v.cells};
}
async function load(){const id=++requestId;E('status').textContent='正在加载所选结果…';try{const query=new URLSearchParams({region:E('region').value,category:E('category').value,group:E('group').value});const d=await get('/api/view?'+query);if(id!==requestId)return;cells=d.cells;render();E('status').textContent='已加载 · 每个条件对应12个独立周，未提供可用结果的组合显示为灰色。';}catch(e){if(id===requestId){cells=[];for(const k of ['cross-before','cross-after','cross-ratio','cross-context','cross-legend','cross-reading','cross-weekly','insight-context','linked-findings','behavior-context','behavior-findings'])E(k).innerHTML='';for(const id of ['ob-before','ob-after','ob-ratio'])E(id).innerHTML='';for(const id of ['ob-context','ob-reading'])E(id).textContent='—';for(const k of ['post-relative','ratio-value','before-after-reading'])E(k).textContent='—';E('before-after-chart').innerHTML='';for(const x of ['index','interval','change','support','selection','dates'])E(x).textContent='—';for(const x of ['distance-chart','time-chart','heatmap','table'])E(x).innerHTML='';E('status').textContent=e.message;}}}
function svgLine(rows,labels,selectedIndex){const W=1060,H=310,L=65,R=26,T=42,B=55;const valid=rows.filter(r=>r&&r.supported&&Number.isFinite(r.index));const top=Math.max(120,...valid.map(r=>Math.max(r.index,r.high||0)));const ymax=Math.ceil(top/20)*20;const xx=i=>L+i*(W-L-R)/Math.max(1,rows.length-1),yy=v=>H-B-v*(H-T-B)/ymax;let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><title>Resilience 指数，灾前参考为100；离散观测值</title><text x="${L}" y="19" font-size="13" font-weight="600" fill="#193d46">纵轴：Resilience 指数（灾前参考 = 100）</text>`;
 for(let i=0;i<=4;i++){const v=ymax*i/4,y=yy(v);s+=`<line x1="${L}" y1="${y}" x2="${W-R}" y2="${y}" stroke="#e8eff0"/><text x="${L-12}" y="${y+4}" text-anchor="end" font-size="12" fill="#687f86">${fmt(v,0)}</text>`;}
 s+=`<line x1="${L}" y1="${yy(100)}" x2="${W-R}" y2="${yy(100)}" stroke="#a88467" stroke-dasharray="5 5"/><text x="${W-R}" y="${yy(100)-7}" text-anchor="end" font-size="11" fill="#9c795e">灾前参考 100</text>`;
 rows.forEach((r,i)=>{const x=xx(i);s+=`<text x="${x}" y="${H-25}" text-anchor="middle" font-size="12" fill="#637c83">${labels[i]}</text>`;if(!r||!r.supported||r.index===null){s+=`<text x="${x}" y="${H-B+18}" text-anchor="middle" font-size="10" fill="#999">不足</text>`;return;}if(i>0&&rows[i-1]&&rows[i-1].supported&&rows[i-1].index!==null)s+=`<line x1="${xx(i-1)}" y1="${yy(rows[i-1].index)}" x2="${x}" y2="${yy(r.index)}" stroke="#17848b" stroke-width="2.5"/>`;if(r.low!==null&&r.high!==null)s+=`<line x1="${x}" y1="${yy(r.low)}" x2="${x}" y2="${yy(r.high)}" stroke="#89b9bc" stroke-width="2"/><line x1="${x-4}" y1="${yy(r.low)}" x2="${x+4}" y2="${yy(r.low)}" stroke="#89b9bc"/><line x1="${x-4}" y1="${yy(r.high)}" x2="${x+4}" y2="${yy(r.high)}" stroke="#89b9bc"/>`;s+=`<circle cx="${x}" cy="${yy(r.index)}" r="${i===selectedIndex?6:4}" fill="${i===selectedIndex?'#bc7448':'#17848b'}"><title>${labels[i]}：${fmt(r.index,2)}；95%区间 ${fmt(r.low,2)}—${fmt(r.high,2)}</title></circle>`;});return s+'</svg>';}

function obPlot(rows,key,label,max,b){
 const W=440,H=300,L=65,T=45,B=65,R=18,xx=i=>L+i*(W-L-R)/6,yy=v=>H-B-v/max*(H-T-B);
 let s=`<svg viewBox="0 0 ${W} ${H}"><text x="${L}" y="23" font-size="16" fill="#193d46">${label}</text>`;
 for(let i=0;i<5;i++){const v=max*i/4,y=yy(v);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#e4ecee"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="11">${fmt(v,key==='ratio'?2:0)}</text>`;}
 if(key==='ratio')s+=`<line x1="${L}" x2="${W-R}" y1="${yy(1)}" y2="${yy(1)}" stroke="#999" stroke-dasharray="4 3"/>`;
 const value=c=>key==='ratio'?c.after/c.before:c[key];
 rows.forEach((c,i)=>{s+=`<text transform="translate(${xx(i)},${H-B+19}) rotate(35)" font-size="10">${catalog.bins[i]}</text>`;if(!c.supported){s+=`<text x="${xx(i)}" y="${H-B-7}" font-size="12" fill="#999">—</text>`;return;}const v=value(c);if(i&&rows[i-1].supported)s+=`<line x1="${xx(i-1)}" y1="${yy(value(rows[i-1]))}" x2="${xx(i)}" y2="${yy(v)}" stroke="#19858c" stroke-width="2"/>`;s+=`<circle cx="${xx(i)}" cy="${yy(v)}" r="${i===b?6:4}" fill="${i===b?'#bc7448':'#19858c'}"><title>${catalog.bins[i]} km：${fmt(v,4)}</title></circle>`;});return s+`<text x="${W/2}" y="${H-6}" text-anchor="middle" font-size="11">距家距离（km）</text></svg>`;
}
function renderOB(rows,c,w,b){
 const valid=rows.filter(v=>v.supported),max=Math.max(1,...valid.map(v=>Math.max(v.before,v.after)))*1.1,rm=Math.max(1.1,...valid.map(v=>v.after/v.before))*1.1;
 E('ob-before').innerHTML=obPlot(rows,'before','① 灾前参考 B',max,b);E('ob-after').innerHTML=obPlot(rows,'after','② 灾后访问 O',max,b);E('ob-ratio').innerHTML=obPlot(rows,'ratio','③ R = O / B',rm,b);
 E('ob-context').textContent=title('regions')+' · '+title('categories')+' · '+title('groups')+' · 灾后第'+w+'周';
 E('ob-reading').textContent=c.supported?catalog.bins[b]+' km：灾前 B = '+fmt(c.before,2)+' → 灾后 O = '+fmt(c.after,2)+' → R = '+fmt(c.after/c.before,4)+'。访问指标维持参考的 '+fmt(c.index,2)+'%。':catalog.bins[b]+' km：当前组合可比较的数据不足。';
}


const crossNames=['宫城 / Miyagi','福岛 / Fukushima','岩手 / Iwate','千叶 / Chiba','京都 / Kyoto'];
const crossKeys=['miyagi','fukushima','iwate','chiba','kyoto'],crossColors=['#187ca2','#cb7037','#468c57','#a64e61','#8264a5'];
function crossRows(w){return crossKeys.map(region=>publishedData.find(v=>v.region===region&&v.category===E('category').value&&v.group===E('group').value).cells.filter(c=>c.week===w).sort((a,b)=>a.bin-b.bin));}
function crossPlot(series,key,label,max){
 const W=440,H=310,L=66,T=42,B=65,R=20,xx=i=>L+i*(W-L-R)/6,yy=v=>H-B-v/max*(H-T-B),value=c=>key==='ratio'?c.after/c.before:c[key];
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}五地区分距离对比"><text x="${L}" y="22" font-size="15">${label}</text>`;
 for(let i=0;i<5;i++){const v=max*i/4,y=yy(v);s+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="#e3ecee"/><text x="${L-6}" y="${y+4}" text-anchor="end" font-size="10">${fmt(v,key==='ratio'?2:0)}</text>`;}
 if(key==='ratio')s+=`<line x1="${L}" x2="${W-R}" y1="${yy(1)}" y2="${yy(1)}" stroke="#888" stroke-dasharray="4 3"/>`;
 ['0–1','1–5','5–10','10–20','20–50','50–100','100+'].forEach((v,i)=>s+=`<text transform="translate(${xx(i)},${H-B+19}) rotate(35)" font-size="10">${v}</text>`);
 series.forEach((rows,j)=>rows.forEach((c,i)=>{if(!c.supported)return;const v=value(c);if(i&&rows[i-1].supported)s+=`<line x1="${xx(i-1)}" y1="${yy(value(rows[i-1]))}" x2="${xx(i)}" y2="${yy(v)}" stroke="${crossColors[j]}" stroke-width="2"/>`;s+=`<circle cx="${xx(i)}" cy="${yy(v)}" r="3.5" fill="${crossColors[j]}"><title>${crossNames[j]} / ${catalog.bins[i]} km: ${fmt(v,4)}</title></circle>`;}));return s+`<text x="220" y="304" text-anchor="middle" font-size="11">距家距离 / Distance (km)</text></svg>`;
}
function weeklyReading(w){const series=crossRows(w);return '<h3>第'+w+'周 / Week '+w+'</h3>'+series.map((rows,i)=>{const valid=rows.filter(c=>c.supported);if(!valid.length)return '<p>'+crossNames[i]+'：数据不足。</p>';const low=valid.reduce((a,b)=>a.after/a.before<b.after/b.before?a:b),v=low.after/low.before;const focus=rows[Number(E('bin').value)];return '<p><b>'+crossNames[i]+'</b>：本周最低R在'+catalog.bins[low.bin]+' km，为'+fmt(v,3)+'（参考的'+fmt(v*100,1)+'%）；'+(focus.supported?'所选'+catalog.bins[focus.bin]+' km：B='+fmt(focus.before,2)+'，O='+fmt(focus.after,2)+'，R='+fmt(focus.after/focus.before,4)+'。':'所选距离档数据不足。')+'</p>';}).join('');}

function renderLinkedInsights(w,series){
 const b=Number(E('bin').value),previous=w>1?crossRows(w-1):null;
 E('insight-context').textContent=title('categories')+' · '+title('groups')+' · 第'+w+'周 / Week '+w+' · '+catalog.bins[b]+' km';
 E('linked-findings').innerHTML=series.map((rows,i)=>{const c=rows[b];if(!c.supported)return '<article><h3>'+crossNames[i]+'</h3><p>当前距离档数据不足。</p></article>';
 const r=c.after/c.before,delta=(r-1)*100;let text='<article><h3>'+crossNames[i]+'</h3><p><b>B='+fmt(c.before,2)+' → O='+fmt(c.after,2)+' → R='+fmt(r,4)+'</b>。访问指标为该地区对应灾前参考的'+fmt(r*100,2)+'%，相对'+(delta<0?'减少':'增加')+fmt(Math.abs(delta),2)+'%。</p>';
 const valid=rows.filter(v=>v.supported),low=valid.reduce((a,b)=>a.index<b.index?a:b);text+='<p>不同距离放在一起看：本周最低指数在'+catalog.bins[low.bin]+' km，为'+fmt(low.index,2)+'；所选距离档为'+fmt(c.index,2)+'。</p>';
 if(previous){const prev=previous[i][b];text+=prev.supported?'<p>与第'+(w-1)+'周相比：同一距离档指数从'+fmt(prev.index,2)+'变为'+fmt(c.index,2)+'，变化'+(c.index>=prev.index?'+':'')+fmt(c.index-prev.index,2)+'个指数点。</p>':'<p>上一周该距离档数据不足，本周仅与灾前参考比较。</p>';}
 else text+='<p>当前是第1周，先与对应的灾前水平比较。</p>';
 text+='<p class="insight">接下来可以看什么：'+(r<1?'这个距离范围的访问低于灾前水平。接下来看看是否回升，再结合道路、公交和设施开放情况，了解访问为什么减少。':'这个距离范围的访问高于灾前水平。接下来看看大家更多去了哪里、集中在什么时间，以及当地交通和服务是否需要增加。')+'</p></article>';return text;}).join('');
}


function renderBehavior(w,series){
 const b=Number(E('bin').value),prior=w>1?crossRows(w-1):null;
 const evidence={medical:'医疗设施开放和服务量',education:'学校开放和上课安排',commercial:'商店营业和生活物资供应',office:'办公场所开放和返岗安排',transport:'道路通行和公交、铁路班次',recreation:'休闲场所开放和活动安排'}[E('category').value];
 E('behavior-context').textContent=title('categories')+' · '+title('groups')+' · 第'+w+'周 / Week '+w+' · '+catalog.bins[b]+' km';
 E('behavior-findings').innerHTML=series.map((rows,i)=>{const c=rows[b];if(!c.supported)return '<article><h3>'+crossNames[i]+'</h3><p>当前组合可比较的数据不足，先查看数据较充分的距离或周。</p></article>';
 const r=c.after/c.before,below=r<1,above=r>1,change=Math.abs((r-1)*100),near=rows.slice(0,b).filter(v=>v.supported&&v.after/v.before>1);
 let text='<article><h3>'+crossNames[i]+'</h3><p><b>现在看到的：</b>'+catalog.bins[b]+' km的R='+fmt(r,4)+'，访问指标为灾前参考的'+fmt(r*100,2)+'%，'+(below?'低了':above?'高了':'与参考相同，差值为')+fmt(change,2)+'%。</p>';
 if(prior&&prior[i][b].supported){const old=prior[i][b],delta=c.index-old.index;text+='<p>上一周指数为'+fmt(old.index,2)+'，本周为'+fmt(c.index,2)+'，'+(delta>=0?'增加':'减少')+fmt(Math.abs(delta),2)+'个指数点。</p>';}
 if(below){text+='<p><b>可以考虑的原因：</b>可能是道路或服务还没恢复，人们想去但不方便；也可能是暂时减少外出、推迟活动。这分别对应时间地理学的出行条件约束，以及保护行动决策模型中的风险应对。</p>';
 if(near.length){const n=near[0];text+='<p>同周更近的'+catalog.bins[n.bin]+' km指数为'+fmt(n.index,2)+'，高于参考。这提供了一个“是否改去近处”的线索，可以继续检查是否是同一批人换了地点。</p>';}
 text+='<p><b>接下来怎么查：</b>对照'+evidence+'和交通恢复时间，看看访问是否一起回升；再查看同一用户是否改去其他距离的地点。要了解是否出于担心安全，可补充风险信息时间线或询问当事人。</p>';
 }else if(above){text+='<p><b>可以考虑的原因：</b>更多访问可能集中到了这一距离范围，例如临时换了去处、回来补办事情或出现新增活动需求。目的地替代和活动重组是可进一步检查的解释。</p><p><b>接下来怎么查：</b>查看同一用户原来去哪里、现在去哪里，以及新增访问集中在哪些时段；结合'+evidence+'，了解服务是否需要相应调整。</p>';
 }else{text+='<p><b>可以继续看什么：</b>这个组合的访问指标与参考相同。再看看同一批人去的地点是否变化，并结合'+evidence+'了解活动内容。</p>';}
 return text+'</article>';}).join('');
}

function renderCross(){if(!publishedData)return;const w=Number(E('compare-week').value)||1,series=crossRows(w),valid=series.flat().filter(c=>c.supported),max=Math.max(1,...valid.map(c=>Math.max(c.before,c.after)))*1.1,rm=Math.max(1.1,...valid.map(c=>c.after/c.before))*1.1;
 E('cross-context').textContent=title('categories')+' · '+title('groups')+' · 第'+w+'周 / Week '+w;
 E('cross-legend').innerHTML=crossNames.map((n,i)=>`<span style="background:${crossColors[i]}"></span>${n}`).join('');
 for(const [id,key,label,m] of [['cross-before','before','① 灾前参考 B',max],['cross-after','after','② 灾后访问 O',max],['cross-ratio','ratio','③ Resilience R',rm]])E(id).innerHTML=crossPlot(series,key,label,m);
 renderLinkedInsights(w,series);renderBehavior(w,series);E('cross-reading').innerHTML=weeklyReading(w);E('cross-weekly').innerHTML=Array.from({length:12},(_,i)=>weeklyReading(i+1)).join('');
}

function heatColor(v){const a=v<100?[217,149,110]:[81,157,176],b=[243,244,240],t=Math.min(1,Math.abs(v-100)/70);return `rgb(${b.map((x,i)=>Math.round(x+(a[i]-x)*t)).join(',')})`;}
function render(){if(!cells.length)return;const w=+E('week').value,b=+E('bin').value,c=selected();E('index').textContent=c.supported?fmt(c.index,2):'数据不足';E('post-relative').textContent=c.supported?fmt(c.index,2):'数据不足';E('ratio-value').textContent=c.supported?fmt(c.index/100,4):'—';E('before-after-reading').textContent=c.supported?'灾前参考100 → 灾后相对水平'+fmt(c.index,2)+' → R='+fmt(c.index/100,4)+'。访问指标为参考的'+fmt(c.index,2)+'%。':'该组合可比较的数据不足。';const barMax=Math.max(120,c.supported?c.index:0),bw=v=>Math.max(0,v)*720/barMax;E('before-after-chart').innerHTML=c.supported?`<svg viewBox="0 0 1000 150"><text x="20" y="45">灾前参考</text><rect x="150" y="20" width="${bw(100)}" height="35" fill="#82979f"/><text x="${160+bw(100)}" y="45">100</text><text x="20" y="110">灾后水平</text><rect x="150" y="85" width="${bw(c.index)}" height="35" fill="#16858b"/><text x="${160+bw(c.index)}" y="110">${fmt(c.index,2)}</text></svg>`:'';E('change').textContent=c.supported?'相当于灾前参考的 '+fmt(c.index,2)+'%（R = '+fmt(c.index/100,3)+'）；相对变化 '+(c.index>=100?'+':'')+fmt(c.index-100,2)+'%':'当前条件可比较的数据不足';E('interval').textContent=c.supported?fmt(c.low,1)+' – '+fmt(c.high,1):'—';E('support').textContent='Resilience 指数的逐点95%区间';E('selection').textContent=title('regions')+' · '+title('categories');E('dates').textContent=title('groups')+' / '+catalog.bins[b]+' km / 第'+w+'周';E('distance-tag').textContent='第'+w+'周';E('time-tag').textContent=catalog.bins[b]+' km';
 const dr=Array.from({length:7},(_,i)=>cells.find(v=>v.week===w&&v.bin===i)),tr=Array.from({length:12},(_,i)=>cells.find(v=>v.week===i+1&&v.bin===b));
 renderOB(dr,c,w,b);renderCross();E('distance-chart').innerHTML=svgLine(dr,catalog.bins,b);E('time-chart').innerHTML=svgLine(tr,Array.from({length:12},(_,i)=>'W'+(i+1)),w-1);
 const dv=dr.filter(v=>v.supported&&v.index!==null);if(dv.length>=2){const low=dv.reduce((a,b)=>a.index<b.index?a:b),high=dv.reduce((a,b)=>a.index>b.index?a:b);E('distance-insight').textContent=`本周数据足够的距离范围中，${catalog.bins[low.bin]} km 指数最低（${fmt(low.index,1)}），${catalog.bins[high.bin]} km 最高（${fmt(high.index,1)}）。`;}else E('distance-insight').textContent='本周只有少数距离范围的数据足够。';
 const tv=tr.filter(v=>v.supported&&v.index!==null);if(tv.length>=2){const first=tv[0],last=tv[tv.length-1],delta=last.index-first.index;E('time-insight').textContent=`可比较区间从第${first.week}周的${fmt(first.index,1)}，到第${last.week}周的${fmt(last.index,1)}，变化${delta>=0?'+':''}${fmt(delta,1)}个指数点。`;}else E('time-insight').textContent='目前可用于比较不同周的数据较少。';
 const hm=E('heatmap');hm.innerHTML='<span class="label">km / 周</span>'+Array.from({length:12},(_,i)=>'<span class="label">'+(i+1)+'</span>').join('');
 for(let j=0;j<7;j++){const label=document.createElement('span');label.className='label';label.textContent=catalog.bins[j];hm.appendChild(label);for(let k=1;k<=12;k++){const a=cells.find(v=>v.bin===j&&v.week===k),btn=document.createElement('button');btn.textContent=a.supported?fmt(a.index,0):'—';btn.style.background=a.supported?heatColor(a.index):'#d9dfe0';btn.className=j===b&&k===w?'active':'';btn.title=catalog.bins[j]+' km / 第'+k+'周 / '+(a.supported?fmt(a.index,2):'数据不足');btn.onclick=()=>{E('week').value=String(k);E('bin').value=String(j);render();};hm.appendChild(btn);}}
 E('table').innerHTML=dr.map((a,i)=>`<tr class="${i===b?'selected':''}"><td>${catalog.bins[i]} km</td><td>${a.supported?fmt(a.index,2):'—'}</td><td>${a.supported?fmt(a.low,2)+' – '+fmt(a.high,2):'—'}</td><td>${a.supported?'可查看':'数据不足，不展示数值'}</td></tr>`).join('');}
async function init(){try{catalog=await get('/api/catalog');for(let w=1;w<=12;w++)E('compare-week').add(new Option('第'+w+'周 / Week '+w,String(w)));E('compare-week').onchange=renderCross;for(const [id,key] of [['region','regions'],['category','categories'],['group','groups']]){for(const [v,label] of Object.entries(catalog[key]))E(id).add(new Option(label,v));E(id).onchange=load;}catalog.bins.forEach((v,i)=>E('bin').add(new Option(v+' km',String(i))));for(let w=1;w<=12;w++)E('week').add(new Option('第'+w+'周 / Week '+w+' · '+(7*w-6)+'–'+7*w+'天 / days',String(w)));E('category').value='transport';E('week').value='4';E('bin').value='3';E('week').onchange=render;E('bin').onchange=render;await load();}catch(e){E('status').textContent=e.message;}}
init();
