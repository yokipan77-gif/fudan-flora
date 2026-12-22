/* Shared by the monthly ribbon, route editor and map. Only curated stops have map coordinates. */
const monthTitles=['','循香寻腊梅','去燕园寻梅','樱花初绽','在复旦，遇见春天','玉兰与初夏','荷风入曦园','去曦园看荷花','荷塘正盛','桂香入园','循着桂香走','银杏染金时','冬日水杉红']
const leadPlant=[0,304,41,3,3,19,187,187,187,37,37,68,50]
const routeLimit=5
function seasonalRoute(m){
 const first=P(leadPlant[m]), stops=[]
 for(const p of [first,...F.filter(x=>x!==first&&x.months.includes(m))]){
  const place=p.places.find(n=>!stops.some(s=>s.place===n))
  if(place)stops.push({p,place})
  if(stops.length===3)break
 }
 return stops
}
function validRoute(items){
 return Array.isArray(items)&&items.length>0&&items.length<=routeLimit&&
  items.every(s=>s&&F.includes(s.p)&&s.p.places.includes(s.place)&&Object.hasOwn(landmarks,s.place))&&
  new Set(items.map(s=>s.place)).size===items.length
}
function tripLength(items){
 let d=0
 for(let j=1;j<items.length;j++){
  const [x,y]=landmarks[items[j-1].place], [u,v]=landmarks[items[j].place]
  d+=Math.hypot(u-x,v-y)
 }
 return d
}
// At most 4! possible orders with a fixed starting point. No walking distance is inferred.
function orderRoute(items){
 let best=items.slice(), cost=tripLength(best)
 function visitOrder(path,rest){
  const d=tripLength(path)
  if(d>=cost)return
  if(!rest.length){best=path;cost=d;return}
  rest.forEach((s,i)=>visitOrder([...path,s],rest.filter((_,j)=>j!==i)))
 }
 if(items.length>2)visitOrder([items[0]],items.slice(1))
 return best
}
function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}
}
function writeLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
let personalRoute=null,draft=[],draftMonth,draftFilter=''
function restoreRoute(){
 const saved=readLocal('flora-route-v1',null)
 if(!Number.isInteger(saved?.month)||saved.month<1||saved.month>12||!Array.isArray(saved.stops))return
 const stops=saved.stops.map(s=>({p:P(s?.id),place:s?.place}))
 if(validRoute(stops)){personalRoute={month:saved.month,stops};month=saved.month}
}
function useRoute(stops,m){
 if(stops&&!validRoute(stops))return
 personalRoute=stops?{month:m,stops:stops.slice()}:null
 const saved=writeLocal('flora-route-v1',stops?{month:m,stops:stops.map(({p,place})=>({id:p.id,place}))}:null)
 changeMonth(m)
 if(!saved)msg('浏览器未允许保存，路线仅在本页有效')
}
function planner(id,where){
 draftMonth=month;draftFilter='';draft=route.slice()
 dialog('规划路线',`<div class="routeTop"><label>观赏月份 <select id="tripMonth" onchange="draftMonth=+this.value;renderPlan()">${choice(Array.from({length:12},(_,i)=>i+1),month)}</select> 月</label>
 <button class="chip" onclick="draft=seasonalRoute(draftMonth);renderPlan()">载入当月推荐</button>
 <button class="chip" onclick="draft=[];renderPlan()">清空草稿</button></div>
 <div class="planner"><section><div class="spread"><h3 id="tripCount"></h3><button id="order" class="chip" onclick="draft=orderRoute(draft);renderPlan('已保留首站，按图上直线距离排序')">减少折返</button></div>
 <div id="tripStops"></div><p class="muted">每个地标选一种代表植物。连线仅示意先后，实际路线以校园道路为准。</p></section>
 <section><div class="spread"><h3>添加站点</h3><select aria-label="筛选观赏对象" onchange="draftFilter=this.value;renderPlan()"><option value="">当月全部</option><option>花</option><option>叶</option><option>果</option><option>收藏</option></select></div><div id="tripPool"></div></section></div>
 <p id="tripMessage" role="status"></p><div class="spread"><button class="light" onclick="useRoute(null,draftMonth)">恢复推荐路线</button><button class="solid" id="applyTrip" onclick="useRoute(draft,draftMonth);campusMap()">保存并查看地图 ${ic('arrow-right')}</button></div>`,'home','wide')
 if(id)addStop(id,where);else renderPlan()
}
function addStop(id,place){
 const p=P(id),idx=draft.findIndex(s=>s.place===place)
 if(idx<0&&draft.length>=routeLimit)return renderPlan('路线已满，移除一站后再从候选列表添加。')
 if(idx>=0)draft[idx]={p,place};else draft.push({p,place})
 renderPlan(idx>=0?'已更新'+place+'的代表植物':'已添加'+place)
}
function moveStop(i,step){
 if(!step)draft.splice(i,1)
 else if(draft[i+step])[draft[i],draft[i+step]]=[draft[i+step],draft[i]]
 renderPlan()
}
function renderPlan(status=''){
 $('#tripCount').textContent='我的路线 · '+draft.length+' / '+routeLimit
 $('#order').disabled=draft.length<3
 $('#applyTrip').disabled=!validRoute(draft)
 $('#tripMessage').textContent=status
 $('#tripStops').innerHTML=draft.map(({p,place},i)=>`<div class="tripRow"><span class="sequence">${i+1}</span>${thumb(p)}<span class="flex"><b>${place}</b><small>${p.name}${p.months.includes(draftMonth)?'':' · 非推荐月'}</small></span>
 ${[['arrow-up',-1,'上移'],['arrow-down',1,'下移'],['x',0,'移除']].map(([icon,step,label])=>`<button title="${label}${place}" onclick="moveStop(${i},${step})" ${step&&!draft[i+step]?'disabled':''}>${ic(icon)}</button>`).join('')}</div>`).join('')||'<p class="tip">从候选植物中选择一个地点作为首站。</p>'
 const pool=F.filter(p=>draftFilter==='收藏'?favorites.has(p.id):p.months.includes(draftMonth)&&(!draftFilter||p.event===draftFilter))
 $('#tripPool').innerHTML=pool.map(p=>`<div class="tripRow">${thumb(p)}<div class="flex"><b>${p.name}</b> <small>观${p.event}</small><div class="inline">${p.places.map((place,i)=>{
 const old=draft.find(s=>s.place===place)
 return `<button class="chip ${old?.p===p?'sel':''}" onclick="addStop(${p.id},P(${p.id}).places[${i}])">${old?(old.p===p?'✓ ':'替换 · '):'＋ '}${place}</button>`
 }).join('')}</div></div></div>`).join('')||'<p class="tip">没有适合的导览植物。可更换月份或筛选条件。</p>'
 icons()
}
