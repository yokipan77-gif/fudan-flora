/* Field guide. The index also contains records without curated photos or map coordinates. */
const favoriteData=readLocal('flora-favorites-v1',[])
const favorites=new Set(Array.isArray(favoriteData)?favoriteData.filter(i=>Number.isInteger(i)&&P(i)):[])
let atlasState={q:'',scope:'all',m:0,event:'',place:'',scroll:0}, selection=[],fromAtlas=false
function bookmark(id){
 return `<button class="chip favorite" data-favorite="${id}" aria-pressed="${favorites.has(id)}" onclick="toggleFavorite(${id})" aria-label="收藏${esc(P(id).name)}">${ic('bookmark')}${favorites.has(id)?'已收藏':'收藏'}</button>`
}
function toggleFavorite(id){
 if(favorites.has(id))favorites.delete(id);else favorites.add(id)
 const saved=writeLocal('flora-favorites-v1',[...favorites])
 if($('#catalog')){atlasState.scroll=$('.gridbox').scrollTop;filterAtlas(true)}
 else{
  for(const b of $$('[data-favorite="'+id+'"]'))b.outerHTML=bookmark(id)
  icons()
 }
 if(!saved){
  if(modal.open){let note=$('#saveWarning');if(!note){note=document.createElement('p');note.id='saveWarning';note.className='notice';modal.querySelector('.bar').after(note)}note.textContent='浏览器存储不可用，收藏只在本页保留。'}
  else msg('收藏仅在本页保留')
 }
}
function atlas(q='',type='all',resume=false){
 if(!resume)atlasState={q,scope:type,m:0,event:'',place:'',scroll:0}
 const s=atlasState
 const places=[...new Set(F.flatMap(p=>p.places))]
 dialog('植物图鉴',`<div class="atlasSearch"><input type="search" id="filter" placeholder="中文名、别名、学名、科属或地标" aria-label="搜索图鉴" value="${esc(s.q)}">
 <select id="scope" aria-label="图鉴范围"><option value="all">全部记录</option><option value="focus">导览精选</option><option value="favorites">我的收藏</option></select></div>
 <div class="atlasFilters"><select id="atlasMonth" aria-label="推荐月"><option value="0">全年</option>${Array.from({length:12},(_,j)=>`<option value="${j+1}">${j+1} 月</option>`).join('')}</select>
 <select id="atlasEvent" aria-label="观赏对象"><option value="">观赏对象</option><option value="花">观花</option><option value="叶">观叶</option><option value="果">观果</option></select>
 <select id="atlasPlace" aria-label="导览地点"><option value="">全部地标</option>${choice(places,'')}</select>
 <button class="chip" onclick="atlas()">重置</button></div>
 <div class="spread block"><span id="count" class="muted" role="status"></span><button class="chip" onclick="photo()">${ic('camera')}识花</button></div>
 <div class="gridbox"><div id="catalog" class="grid"></div></div><div id="compareBar"></div>`,'atlas','wide atlasDialog')
 for(const [id,val] of Object.entries({scope:s.scope,atlasMonth:s.m,atlasPlace:s.place,atlasEvent:s.event})){
  $('#'+id).value=val;$('#'+id).onchange=()=>filterAtlas()
 }
 $('#filter').oninput=()=>filterAtlas()
 filterAtlas(resume)
}
function atlasRows({scope,q,m,event,place}){
 const keys=q.trim().toLowerCase().split(/\s+/)
 return (scope==='focus'?F:plants).filter(p=>{
  if(scope==='favorites'&&!favorites.has(p.id))return false
  if(m&&!p.months?.includes(m)||event&&p.event!==event||place&&!p.places?.includes(place))return false
  const text=[p.name,p.latin,p.family,p.genus,p.alias,p.cat,p.loc,...p.places||[],...siteNames(p)].join(' ').toLowerCase()
  return keys.every(k=>text.includes(k))
 }).sort((a,b)=>Number(!!b.img)-Number(!!a.img))
}
function filterAtlas(keep=false){
 const box=$('.gridbox')
 atlasState={q:$('#filter').value,scope:$('#scope').value,m:+$('#atlasMonth').value,event:$('#atlasEvent').value,place:$('#atlasPlace').value,scroll:keep?atlasState.scroll:0}
 const rows=atlasRows(atlasState)
 $('#count').textContent=rows.length+' 条'+(atlasState.m||atlasState.event||atlasState.place?' · 仅限有导览标注的条目':'')+'　收藏 '+favorites.size
 $('#catalog').innerHTML=rows.map(p=>`<article class="entry"><button class="tile" onclick="openAtlasPlant(${p.id})">${thumb(p)}
 <b>${esc(p.name)}</b><small>${esc(p.family||p.cat)}　${esc(p.places?.[0]||p.loc)}</small></button>
 <div class="spread">${bookmark(p.id)}<button class="chip" data-compare="${p.id}" aria-pressed="${selection.includes(p.id)}" onclick="pickCompare(${p.id})">${selection.includes(p.id)?'已选':'对比'}</button></div></article>`).join('')||'<p class="tip emptyAtlas">没有符合条件的记录。试试清除筛选，或在条目下方点「收藏」。</p>'
 renderCompareBar()
 box.scrollTop=atlasState.scroll;box.onscroll=()=>{atlasState.scroll=box.scrollTop}
 lucide.createIcons({root:$('#catalog')})
}
function openAtlasPlant(id){
 atlasState.scroll=$('.gridbox').scrollTop
 show(id,undefined,false,true)
}
function resumeAtlas(){atlas('','all',true)}
function pickCompare(id){
 if(selection.includes(id))selection=selection.filter(i=>i!==id)
 else if(selection.length<2)selection.push(id)
 else{$('#compareHint').textContent='已选满，请先移除一项';return}
 renderCompareBar()
}
function renderCompareBar(){
 const bar=$('#compareBar')
 bar.hidden=!selection.length
 bar.innerHTML=selection.map(id=>`<button class="chip" onclick="pickCompare(${id})" title="移除">${esc(P(id).name)} ×</button>`).join('')+
 `<span class="muted" id="compareHint" role="status">${selection.length===1?'再选一种':''}</span><button class="solid" onclick="comparePlants(...selection)" ${selection.length!==2?'disabled':''}>并排对比</button>`
 for(const b of $$('[data-compare]')){
  const on=selection.includes(+b.dataset.compare)
  b.setAttribute('aria-pressed',on);b.textContent=on?'已选':'对比';b.disabled=!on&&selection.length===2
 }
}
function comparePlants(a,b){
 const pair=[P(a),P(b)]
 if(!pair.every(Boolean)||a===b)return
 const cells=fn=>pair.map(p=>'<section>'+fn(p)+'</section>').join('')
 const fields=[['科属',p=>[p.family,p.genus].filter(Boolean).join(' · ')],['辨认线索',p=>p.info],['观赏期',p=>p.months?'观'+p.event+' · '+(p.months.length===12?'全年':p.months.join('、')+' 月'):p.period],['校园地点',p=>p.places?.join('、')||p.loc]]
 dialog('植物对比',`<div class="duoGrid">${cells(p=>`${thumb(p)}<h3>${esc(p.name)}</h3><p class="latin">${esc(p.latin)}</p>${bookmark(p.id)}`)}</div>
 ${fields.map(([label,get])=>`<h3 class="fieldTitle">${label}</h3><div class="duoGrid">${cells(p=>esc(get(p)||'原资料未记录'))}</div>`).join('')}
 <div class="duoGrid block">${cells(p=>`${meta(p)}<button class="light" onclick="show(${p.id})">查看${esc(p.name)}</button>`)}</div>
 <button class="chip" onclick="resumeAtlas()">返回图鉴</button>`,'atlas')
}
