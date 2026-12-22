const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const {plants,featured,sources}=DATA,P=i=>plants[i-1],F=featured.map(P),modal=$('#modal'),panel=$('#panel')
let live=['127.0.0.1','localhost'].includes(location.hostname)&&new URLSearchParams(location.search).get('db')==='1';const icons=()=>lucide.createIcons(),ic=k=>`<i data-lucide="${k}"></i>`
const esc=t=>String(t??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
let world,month=4,route=[],current=3,stopAt=0,walking=false,lastAsk=0,state={models:[],stats:{},notes:[]}
const plantPhoto=p=>p.img?`<img loading="lazy" class="${p.side==null?'':p.side?'plate lower':'plate'}" src="${p.img}" alt="${esc(p.name)}">`:''
const thumb=p=>p.img?`<span class="shot">${plantPhoto(p)}</span>`:''
const stopBtn=(p,place,fn)=>`<button class="stop" onclick="${fn}">${thumb(p)}<span><b>${esc(p.name)}</b><small>${esc(place)}</small></span></button>`
const choice=(arr,sel)=>arr.map(x=>`<option value="${esc(x)}" ${x==sel?'selected':''}>${esc(x)}</option>`).join('')
function activate(tab){$$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab))}
function quit(){if(modal.open)modal.close();activate('home')}
function dialog(title,body,tab='',cls=''){
 if(window.speechSynthesis)speechSynthesis.cancel()
 activate(tab);modal.className=cls;modal.innerHTML=`<div class="bar"><h2>${title}</h2><button class="close" title="关闭" onclick="quit()">${ic('x')}</button></div>${body}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;icons()
}
modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)quit()})
modal.addEventListener('close',()=>{if(!modal.open)activate('home')})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){if(document.body.classList.contains('clean'))scenery();else home()}})
function scenery(){document.body.classList.toggle('clean')}
function msg(t){$('#toast').textContent=t;$('#toast').hidden=false;setTimeout(()=>$('#toast').hidden=true,3400)}
async function api(path,d){
 const r=await fetch('/api/'+path,d?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}:{})
 const j=await r.json();if(!r.ok)throw Error(j.error||'连接失败');return j
}

async function refresh(){
 if(live)state=await api('state')
 else try{state.notes=JSON.parse(localStorage.getItem('flora-notes')||'[]')}catch{}
}
function home(){
 leavePano()
 quit();window.speechSynthesis?.cancel();document.body.classList.remove('open','clean','explore')
 panel.hidden=true;world?.fly('');activate('home');ribbon()
}
function changeMonth(m){month=+m;world?.month(month);home()}
function ribbon(){
 let all=F.filter(p=>p.months.includes(month))
 let first=({1:304,2:41,3:3,4:3,5:19,6:187,7:187,8:187,9:37,10:37,11:68,12:50})[month]
 const seq=[P(first),...all.filter(p=>p.id!==first)],used=new Set();route=[]
 for(let p of seq){
  const place=p.places.find(x=>!used.has(x));if(!place)continue
  route.push({p,place});used.add(place);if(route.length===3)break
 }
 const headlines=['','循香寻腊梅','去燕园寻梅','樱花初绽','在复旦，遇见春天','玉兰与初夏','荷风入曦园','去曦园看荷花','荷塘正盛','桂香入园','循着桂香走','银杏染金时','冬日水杉红']
 $('#heading').textContent=headlines[month]
 $('#sub').textContent=route.map(o=>o.place).join('　→　')+'　 /　'+route.length+' 站'
 $('#ribbon').innerHTML=`<div class="month"><small>观赏月历</small><select aria-label="选择月份" onchange="changeMonth(this.value)">${Array.from({length:12},(_,j)=>`<option value="${j+1}" ${month==j+1?'selected':''}>${j+1} 月</option>`).join('')}</select></div>`+route.map((o,j)=>stopBtn(o.p,o.place,`tour(${j})`)).join('')+`<button title="本月推荐" class="round" onclick="qa('${month}月推荐看哪些植物？',true)">${ic('arrow-up-right')}</button>`
 icons()
}
function tour(j){stopAt=(j+route.length)%route.length;let o=route[stopAt];show(o.p.id,o.place,true)}
function visit(place){const matches=F.filter(p=>p.places.includes(place));let p=matches.find(p=>p.months.includes(month))||matches[0];if(p)show(p.id,place)}
function siteNames(p){return DATA.campus.filter(o=>o.ids.includes(p.id)).map(o=>o.name)}
function meta(p){
 let src=sources[p.src]
 return `<details><summary>核对原始资料　#${String(p.id).padStart(3,'0')}</summary>
 《复旦邯郸校区植物图鉴》速览表第 ${p.id+1} 行<br>地点原文　${esc(p.loc)}
 ${siteNames(p).length?'<br><a href="https://view.fudan.edu.cn/" target="_blank" rel="noopener">复旦校园景观导览系统</a>列有　'+siteNames(p).join('、'):''}<br>物候原文　${esc(p.period)||'未记录'}
 ${p.page?`<br>《复旦校园植物图志》2015，PDF 第 ${p.page} 页`:''}
 ${src?`<br><a href="${src[2]}" target="_blank" rel="noopener">复旦新闻网《${src[0]}》</a> ${src[1]}`:''}
 ${p.credit?`<br>图源　${esc(p.credit)}`:''}</details>`
}
function tell(){
 if(!window.speechSynthesis)return msg('当前浏览器不支持语音')
 if(speechSynthesis.speaking){speechSynthesis.cancel();return}
 const p=P(current),u=new SpeechSynthesisUtterance(`这里是${walking}。我们在寻找${p.name}。${p.info}`)
 u.lang='zh-CN';u.rate=.93;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))msg('本机语音不可用，请看文字讲解')};speechSynthesis.speak(u)
}
function show(id,place,touring=false){
 leavePano()
 quit();window.speechSynthesis?.cancel()
 const p=P(id);let focus=place||p.places?.[0];if(p.img){current=id;walking=focus}
 if(!p.img)return dialog(esc(p.name),`<p class="latin">${esc(p.latin)}</p><p class="block">${esc([p.family,p.genus,p.cat].filter(Boolean).join('　'))}</p><p>${esc(p.info)}</p><div class="tip">物候　${esc(p.period)}<br>位置　${esc(p.loc)}</div>${meta(p)}<p class="muted block">这是扩展索引条目，暂未配置模型站点和导览图。</p><button class="light" onclick="atlas('','all')">返回图鉴</button>`,'atlas','narrow')
 document.body.classList.remove('explore');document.body.classList.add('open');panel.hidden=false;world?.fly(focus)
 const others=F.filter(x=>x.id!==id&&x.places.includes(focus))
 const ns=state.notes.filter(n=>n.pid==id&&n.status==='通过')
 panel.innerHTML=`<div class="bar"><span class="tag">${ic('map-pin')}${focus}　${touring?'第 '+(stopAt+1)+' / '+route.length+' 站':'植物讲解'}</span>
 <div class="row"><button class="round" title="语音讲解" onclick="tell()">${ic('volume-2')}</button><button class="close" title="返回全景" onclick="home()">${ic('x')}</button></div></div>
 <button class="shot cover" onclick="enlarge(${id})">${plantPhoto(p)}</button>
 <div class="spread block"><div><h2>${p.name}</h2><p class="latin">${esc(p.latin.split('（')[0])}</p></div><button class="light" onclick="world?.fly(walking,false,true)">${ic('footprints')}近看</button></div>
 <div class="muted">${p.family}　${p.genus}　/　建议 ${p.months.length===12?'全年':p.months.join('、')+' 月'}观${p.event}</div>
 <p class="block">${esc(p.info)}</p>
 <div class="inline">${p.places.map(x=>`<button class="chip ${x===focus?'sel':''}" onclick="show(${id},'${x}')">${x}</button>`).join('')}</div>
 ${ns.map(n=>`<div class="tip">观察 #${n.id}　${n.day}　${esc(n.place)}<br>${esc(n.body)}</div>`).join('')}
 ${['光华楼','曦园','燕园','相辉堂'].includes(focus)?'<button class="chip block" onclick="panorama('+({'光华楼':4,'曦园':0,'燕园':1,'相辉堂':8}[focus])+')">360° 查看校园实景 ↗</button>':''}
 <div class="block">${meta(p)}</div>
 <div class="row"><button class="light flex" onclick="qa('${p.pair?p.name+'和'+P(p.pair).name+'怎么区分？':p.name+'在哪里看？'}',true)">${ic('messages-square')}问向导</button>
 <button class="solid flex" onclick="${touring?'tour(stopAt+1)':'journal('+id+')'}">${touring?(stopAt===route.length-1?'重游首站':'下一站'):'补充观察'}${ic('arrow-right')}</button></div>
 ${others.length?`<h3>在${focus}还可找</h3><div class="inline">${others.map(o=>`<button class="chip" onclick="show(${o.id},'${focus}')">${o.name}</button>`).join('')}</div>`:''}`
 panel.scrollTop=0;icons()
}
function enlarge(id){const p=P(id);dialog(p.name,`<img src="${p.img}" style="max-width:100%;max-height:67vh;display:block;margin:auto"><p class="muted block">${p.credit}</p>`,'','narrow')}
function atlas(q='',type='focus'){
 dialog('植物图鉴',`<div class="row block"><input class="flex" id="filter" type="search" placeholder="搜索植物、别名、科属或地标" value="${esc(q)}" oninput="filterAtlas()"><select id="scope" onchange="filterAtlas()"><option value="focus">导览精选</option><option value="all">全部记录</option></select></div>
 <div class="spread block"><span id="count" class="muted"></span><button class="chip" onclick="photo()">${ic('camera')}拍照识花</button></div><div class="gridbox"><div id="catalog" class="grid"></div></div>`,'atlas','wide')
 $('#scope').value=type;filterAtlas()
}
function filterAtlas(){
 const q=$('#filter').value.trim().toLowerCase(),rows=($('#scope').value==='all'||q?plants:F).filter(p=>[p.name,p.latin,p.family,p.genus,p.alias,p.loc,...p.places||[]].join(' ').toLowerCase().includes(q)).sort((a,b)=>Number(!!b.img)-Number(!!a.img))
 $('#count').textContent=`${rows.length} 条${q?'全库匹配':'记录'}　/　25 种精选，364 条原始记录`
 $('#catalog').innerHTML=rows.map(p=>`<button class="tile" onclick="show(${p.id})">${thumb(p)}<b>${esc(p.name)}</b><small>${esc(p.family||p.cat)}　${esc(p.places?.[0]||p.loc)}</small></button>`).join('')||'<p>没有匹配的记录</p>';$('.gridbox').scrollTop=0
}

const examples=['和桂花容易混淆的植物在哪里？','11月去哪看银杏？','曦园现在能看到睡莲吗？','桂花和女贞怎么区分？']
function qa(q='',run=false){
 dialog('问向导',`<p class="muted">把地点、月份或辨认线索告诉向导。点击答案中的植物可回到 3D 现场。</p>
 <form class="row block" id="query"><input class="flex" id="ask" maxlength="250" placeholder="例如，光华楼有哪些植物？" value="${esc(q)}"><button class="solid" id="send">${ic('send')}提问</button></form>
 <div class="inline">${examples.map((x,i)=>`<button class="chip" onclick="qa(examples[${i}],true)">${x}</button>`).join('')}</div>
 <div id="result"></div>`,'qa')
 $('#query').onsubmit=e=>{e.preventDefault();answer()};if(run)answer()
}
function terms(t){
 const s=t.toLowerCase().replace(/[，。、？\s的了呢吗]/g,''),m=new Map()
 for(let i=0;i<s.length;i++)for(let j=1;j<=2&&i+j<=s.length;j++){const k=s.slice(i,i+j);m.set(k,(m.get(k)||0)+1)}
 return m
}
const docs=plants.map(p=>terms([p.name,p.name,p.alias,p.family,p.genus,p.info,p.period,p.loc,p.places?.join('')].join(' '))),df=new Map()
for(let d of docs)for(let k of d.keys())df.set(k,(df.get(k)||0)+1)
function weight(d){let z=0,m=new Map();for(let [a,v] of d){let b=(1+Math.log(v))*(Math.log(365/(1+(df.get(a)||0)))+.4);m.set(a,b);z+=b*b}for(let [k,v] of m)m.set(k,v/Math.sqrt(z));return m}
const vectors=docs.map(weight)
function retrieve(q){
 const v=weight(terms(q));return vectors.map((d,i)=>{let s=0;for(let [k,x] of v)s+=x*(d.get(k)||0);return [s,i+1]}).sort((a,b)=>b[0]-a[0]).slice(0,4)
}
function localAsk(q){
 const clean=s=>s.replace(/[\s？?。！!]/g,''),key=Object.keys(window.CASES||{}).find(x=>clean(x)===clean(q)),sample=window.CASES?.[key]
 let baseline=retrieve(q),dense=false
 if(clean(q)===clean(examples[0])){dense=true;baseline=[[.5443,37],[.5223,237],[.5003,238],[.4881,153]]}
 let ids=[],paths=[],mode='植物问答',place=Object.keys(landmarks).find(x=>q.includes(x)),hits=[]
 let names=plants.flatMap(p=>[p.name,...p.alias.split('、'),p.latin].filter(x=>x&&(x.length>1||x===q||p.id===41)&&q.toLowerCase().includes(x.toLowerCase())).map(x=>[x,p.id]))
 for(let [n,id] of names.sort((a,b)=>b[0].length-a[0].length||Number(!!P(b[1]).img)-Number(!!P(a[1]).img))){
  if(!hits.some(x=>x.includes(n))&&!ids.includes(id)){hits.push(n);ids.push(id)}
 }
 const num=q.match(/(1[012]|0?[1-9]|十一|十二|[一二三四五六七八九十])\s*月/)?.[1],m=Number(num)||['','一','二','三','四','五','六','七','八','九','十','十一','十二'].indexOf(num)
 const mm=m>0?m:/本月|这个月/.test(q)?new Date().getMonth()+1:month,seasonal=m>0||/时令|当季|本月|这个月|推荐|季节/.test(q)
 if(ids.length===1&&/混淆|区分|辨别|相似|区别|像/.test(q)){
  const a=P(ids[0]),b=P(a.pair);if(b){ids.push(b.id);paths.push(`${a.name} → 易混淆 → ${b.name} → ${b.places[0]}`)}
 }
 const official=DATA.campus.find(o=>q.includes(o.name))
 if(official&&!ids.length&&!seasonal&&official.ids.length){ids=[...official.ids].sort((x,y)=>Number(!!P(y).img)-Number(!!P(x).img)).slice(0,5);mode='景点植物查询'}
 if(!ids.length&&(place||seasonal)&&!/天气|门票|下雨|地铁|食堂|开放时间|教室/.test(q)){
  mode=seasonal?'时令导览':'按地点查询'
  ids=F.filter(p=>(!place||p.places.includes(place))&&(!seasonal||p.months.includes(mm))&&(!q.includes('赏花')||p.event==='花')&&(!q.includes('红叶')||[5,58,72].includes(p.id))).slice(0,5).map(p=>p.id)
 }
 if(!ids.length&&!place&&!seasonal&&/扇形|扇子|掌状|圆锥花序|叶片|叶子|细长花梗|叶腋|叶脉|树皮/.test(q)){
  ids=/扇形|扇子/.test(q)?[68]:[baseline[0][1]];mode='特征候选'
 }
 ids=ids.slice(0,5)
 if(ids.length===2&&!seasonal)mode='对照辨识'
 if(sample)ids=sample.ids
 if(/天气|门票|下雨|地铁|食堂|开放时间|教室|多少钱/.test(q))ids=[]
 const notes=state.notes.filter(n=>n.status==='通过'&&ids.includes(+n.pid)).map(n=>`观察 #${n.id}　${n.day}　${n.place}　${n.body}（${n.author}记录，${n.reviewer}审核）`)
 for(let i of ids){
  const p=P(i)
  if(p.places){
   if(!seasonal||p.months.includes(mm))paths.push((seasonal?mm+'月 ← 观'+p.event+' ← ':'')+p.name+' → '+p.places.join('、'))
   if(p.pair&&ids.includes(p.pair))paths.push(p.name+' → 易混淆 → '+P(p.pair).name)
   if(siteNames(p).length)paths.push(p.name+' → 官网列有 → '+siteNames(p).join('、'))
   if(p.id===185)paths.push('睡莲 → 曾有记录 → 曦园（图志 PDF 57）')
  }else paths.push([p.name,p.genus,p.family].filter(Boolean).join(' → '))
 }
 let answer=ids.map(P).map(p=>p.name+'　'+(ids.length>2?'':p.info+' ')+(p.places?.join('、')||p.loc||'地点待核实')+'。'+(p.months?`建议${p.months.length===12?'全年':p.months.join('、')+' 月'}观${p.event}。`:p.period)).join('\n')||'资料不足，无法确认。请提供植物名称、月份或校内地标。'
 if(seasonal&&ids.length&&!ids.some(id=>P(id).months?.includes(mm)))answer='该月未命中推荐条件，以下是相关记录。\n'+answer
 if(place&&ids.length&&!ids.some(i=>P(i).places?.includes(place)||P(i).loc.includes(place)))answer='暂无该地点的可靠记录。'+answer
 if(/现在|今年|今天|实况/.test(q))answer='没有实时监测资料。'+answer
 if(official&&!seasonal&&!hits.length&&official.list.length){answer='复旦大学校园景观导览系统在'+official.name+'列有'+official.list.join('、')+'。名录不代表今天的开花实况。';paths.unshift(official.name+' → 官网名录 → '+official.list.join('、'))}
 if(sample){mode=sample.mode;paths=[...new Set([...sample.paths,...paths])];answer=sample.answer}
 if(ids.includes(185)&&/曦园|睡莲/.test(q)&&!sample)answer+=' 官网另将睡莲列入曦园名录，实时情况待核实。'
 if(notes.length){paths.unshift(...notes.map(x=>x.split('　').slice(0,3).join(' → ')));if(/观察|最近|最新|今年/.test(q))answer='最近通过审核的观察如下。原始图鉴的物候记录仍单独保留。'}
 return {answer,ids,baseline,dense,mode,paths,month:mm,place,notes,engine:sample?'Qwen2.5 预生成 · 已校订':'本地检索 · 证据摘录'}
}
async function answer(){
 const q=$('#ask').value.trim(),r=$('#result');if(!q)return
 r.innerHTML='<p class="tip">正在检索条目与关系…</p>'
 let seq=++lastAsk,a
 try{a=live&&state.models.includes('qwen3-vl:4b')?await api('ask',{q,month}):localAsk(q)}catch{a=localAsk(q)}
 if(seq!==lastAsk)return
 const {ids,paths,notes}=a
 r.innerHTML=`<div class="rule"></div><div class="spread"><b class="tag">${ic('sparkles')}${esc(a.mode)}</b><small>${esc(a.engine)}</small></div>
 <p class="qaresult">${esc(a.answer)}</p>
 ${notes.map(n=>`<p class="tip">${esc(n)}</p>`).join('')}
 <div class="inline block">${ids.map(P).map(p=>`<button class="chip sel" onclick="jump(${p.id},${a.month},'${a.place||''}')">${ic(p.img?'map-pin':'book-open')}${esc(p.name)} ${p.img?'· 去看看':'· 查看'}</button>`).join('')}</div>
 <div class="compare"><section class="col"><h3>01　文本召回</h3><div class="muted">${a.dense?'BGE-M3 · 余弦相似度'+(a.engine.includes('4B')?'':'（实测留档）'):'TF-IDF · 余弦相似度'}</div>
 ${a.baseline.map(([score,id],i)=>`<p class="spread"><button onclick="show(${id})">${i+1}　${esc(P(id).name)}</button><small>${score.toFixed(4)}</small></p>`).join('')}</section>
 <section class="col"><h3>02　图谱补充</h3><div class="muted">实体识别 → 关系扩展 → 校园证据</div>${paths.slice(0,5).map(x=>`<p>${esc(x)}</p>`).join('')||'<p>缺少匹配路径，保留疑问。</p>'}</section></div>
 ${ids.includes(185)?'<button class="chip" onclick="panorama(0)">360° 去曦园看实景</button>':''}
 ${ids.length?'<h3>资料出处</h3>'+ids.map(P).map(p=>`<div class="row"><b>${esc(p.name)}</b>${meta(p)}</div>`).join(''):''}`
 icons()
}
function jump(id,m,place){if(m!==month){month=m;world?.month(m)}show(id,P(id).places?.includes(place)?place:undefined)}
function photo(){
 dialog('拍照识花',`<p class="muted">选择花朵或叶片的近照。照片仅在你的浏览器中比对。</p>
 <label class="block" id="upload">${ic('scan-line')}选择照片或调用相机<input id="file" hidden type="file" accept="image/*" onchange="recognize(this.files[0])"></label>
 <div id="recognized"></div><h3>用示例照片试一试</h3><div class="inline">${[68,37,3].map(i=>stopBtn(P(i),'选择样张',`example(${i})`)).join('')}</div>
 <div class="rule"></div><div class="muted">${state.models.includes('qwen3-vl:4b')?'本地视觉模型 Qwen3-VL 根据 25 种候选返回辨识线索。':'网页版用颜色与空间分布匹配参考图，样张另有 CLIP 实验记录。相似结果只用于缩小范围，请结合特征复核。'}</div>`,'photo','narrow')
}
function loadImage(url){return new Promise((ok,no)=>{const a=new Image();a.onload=()=>ok(a);a.onerror=()=>no(Error('图像打不开，请换用 JPG 或 PNG。'));a.src=url})}
function pixels(img){
 const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,64,64)
 let a=ctx.getImageData(0,0,64,64).data,f=new Float32Array(5*64)
 for(let i=0;i<4096;i++){let code=(a[i*4]>>6)*16+(a[i*4+1]>>6)*4+(a[i*4+2]>>6),area=1+((i%64)>>5)+2*(i>>11);f[code]+=2;f[code+area*64]++}
 return f.map(Math.sqrt)
}
let references
function example(id){recognize(null,P(id).img,id)}
async function recognize(file,url,sample){
 const box=$('#recognized');if(!url&&!file)return
 try{
 const a=await loadImage(url||URL.createObjectURL(file))
 a.alt='待辨识的植物照片'
 $('#upload').replaceChildren(a,$('#file'));box.innerHTML='<div class="tip">正在比对图库…</div>'
 let id,reason,label
 if(state.models.includes('qwen3-vl:4b')){
  const c=document.createElement('canvas');let k=Math.min(1,880/Math.max(a.width,a.height));c.width=a.width*k;c.height=a.height*k;c.getContext('2d').drawImage(a,0,0,c.width,c.height)
  const res=await api('photo',{image:c.toDataURL('image/jpeg',.9).split(',')[1]})
  id=res.id;reason=res.reason;label=res.engine
 }else if(sample&&window.CLIP?.[sample]){
  const item=window.CLIP[sample];id=item[0];label='CLIP · 样张推理留档';reason='前 3 个图文匹配候选为 '+item.map(i=>P(i).name).join('、')+'。'
 }else{
  const query=pixels(a)
  references??=Promise.all(F.filter(p=>p.side==null).map(async p=>[p.id,pixels(await loadImage(p.img))]))
  const result=(await references).map(([i,x])=>[i,x.reduce((s,v,j)=>s+v*query[j],0)/12288]).sort((a,b)=>b[1]-a[1])
  id=result[0][1]>.57?result[0][0]:null;label='本地相似图检索';reason='外观相似度 '+result[0][1].toFixed(2)+'，不代表识别概率。'
 }
 const p=P(id)
 box.innerHTML=`<div class="tip"><span class="muted">${label}</span><h3>${p?'候选　'+p.name:'特征不足，请换个角度'}</h3>${esc(reason)}<br>${p?.info||''}</div>${p?`<button class="solid full" onclick="show(${id})">查看${p.name}与校园位置 ${ic('arrow-right')}</button>`:''}`;icons()
 }catch(e){box.textContent=e.message}
}

const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
async function journal(id=current){
 await refresh()
 dialog('观察手记',`<p class="muted">手记保存在当前使用的浏览器或本机数据库。审核通过后，物候观察会随对应植物一起检索，书本记载仍然保留。</p>
 <form id="obs">
 <div class="row block"><select class="flex" name="pid" aria-label="植物" onchange="document.querySelector('#where').value=P(+this.value).places[0]">${F.map(p=>`<option value="${p.id}" ${p.id==id?'selected':''}>${p.name}</option>`).join('')}</select>
 <input class="flex" name="place" id="where" placeholder="地点" required maxlength="36" value="${esc(P(id).places?.[0]||'')}"></div>
 <div class="row block"><input class="flex" name="day" type="date" required value="${today()}" max="${today()}"><input class="flex" required maxlength="30" name="author" placeholder="记录人或昵称"></div>
 <textarea class="full" required minlength="2" maxlength="250" rows="2" name="body" placeholder="写下日期、地点之外的观察，例如花开程度或叶色变化"></textarea>
 <div class="spread block"><small>${live?'保存到本机 SQLite':'保存在当前浏览器'}　·　课堂模拟审核</small><button class="solid">提交观察</button></div></form>
 <h3>记录与审核　${state.notes.length}</h3>
 <div id="log">${state.notes.map(n=>`<div class="log"><div class="spread"><b>${esc(P(n.pid).name)}　${esc(n.place)}　#${n.id}</b><span class="tag">${n.status}</span></div>
 <p>${esc(n.body)}</p><small>${esc(n.day)}　记录人 ${esc(n.author)} ${n.reviewer?'　审核人 '+esc(n.reviewer):''}</small>
 ${n.status==='待审核'?`<div class="row block"><input class="flex" id="review${n.id}" maxlength="30" placeholder="审核人"><button class="light" onclick="reviewNote(${n.id},'驳回')">驳回</button><button class="solid" onclick="reviewNote(${n.id},'通过')">通过</button></div>`:n.status==='通过'?`<button class="chip" onclick="qa('${P(n.pid).name}最近有哪些观察？',true)">重新查询</button>`:''}</div>`).join('')||'<div class="tip">还没有观察记录。提交后，可在这里检查并审核。</div>'}</div><p id="err" class="error"></p>`,'notes','narrow')
 $('#obs').onsubmit=async e=>{
  e.preventDefault();let d=Object.fromEntries(new FormData(e.target));d.pid=+d.pid
  try{if(!d.body.trim()||!d.author.trim()||!d.place.trim())throw Error('请填完整')
   if(live)await api('submit',d);else{state.notes.unshift({...d,status:'待审核',id:state.notes.length+1});saveNotes()}
   journal(d.pid)
  }catch(e){$('#err').textContent=e.message}
 }
}
function saveNotes(){try{localStorage.setItem('flora-notes',JSON.stringify(state.notes))}catch{msg('浏览器未开放存储，记录仅在本页保留')}}
async function reviewNote(id,status){
 let reviewer=$('#review'+id).value.trim(),n=state.notes.find(x=>x.id===id)
 if(!reviewer){$('#review'+id).focus();return}
 try{if(live)await api('review',{id,status,reviewer});else{Object.assign(n,{status,reviewer});saveNotes()}
 if(!panel.hidden&&current===n.pid){await refresh();show(n.pid,walking)}
 journal(n.pid)}catch(e){$('#err').textContent=e.message}
}
function about(id=37){
 let p=P(id)
 dialog('校园植物知识库',`<div class="spread"><div class="tag">${ic('database')}${live?'SQLite 本地服务':'课堂展示'}　/　364 条记录　25 种导览植物　/　10 处实景</div><button class="chip" onclick="atlas('','all')">查原表</button></div>
 <div class="tip">从一张照片，到一条新的校园观察<br>需求分析 → 图文采集与编码 → 图谱和数据库 → 检索增强问答 → 导览 Agent → 人工审核与更新 ↺</div>
 <div class="spread block"><h3 style="margin:0">查看关系路径</h3><select onchange="about(+this.value)">${F.map(x=>`<option value="${x.id}" ${x.id===id?'selected':''}>${x.name}</option>`).join('')}</select></div>
 <div class="graph"><div class="centerNode"><button onclick="show(${id})">${thumb(p)}<b>${p.name}</b></button></div>
 <div class="edges">
 <div><span>属于</span>${p.genus}　→　${p.family}</div>
 <div><span>观${p.event}</span>${p.months.join('、')} 月</div>
 <div><span>分布于</span>${p.places.map(x=>`<button class="chip" onclick="show(${id},'${x}')">${x}</button>`).join(' ')}</div>
 ${p.pair?`<div><span>易混淆</span><button class="chip" onclick="about(${p.pair})">${P(p.pair).name}</button> → ${P(p.pair).places[0]}</div>`:''}
 ${state.notes.filter(n=>n.pid==id&&n.status==='通过').map(n=>`<div><span>新观察</span>#${n.id}　${esc(n.place)}　${n.day}</div>`).join('')}
 </div></div>
 ${['光华楼','曦园','燕园','相辉堂'].includes(focus)?'<button class="chip block" onclick="panorama('+({'光华楼':4,'曦园':0,'燕园':1,'相辉堂':8}[focus])+')">360° 查看校园实景 ↗</button>':''}
 <div class="block">${meta(p)}</div>
 <div class="compare"><div class="col"><h3>来源与版本</h3>邯郸植物速览表、《图志详解》与 2015 年《复旦校园植物图志》。图片供课堂辨认，图中地点与校园分布分别记录。建议观赏月不等于实时花期。</div><div class="col"><h3>如何验证</h3>切换植物可查看关联，选择地点可回到现场。问向导时，文字检索与关系路径分栏显示。<p><button class="chip" onclick="qa(examples[0],true)">运行两跳查询 →</button></p></div></div>
 <details class="block"><summary>运行方式和资料链接</summary>${live?'本机数据库 '+state.stats.node+' 个节点，'+state.stats.edge+' 条边。':'图鉴、图片和图谱关系按需加载。'} 浏览器提问实时执行中文 TF-IDF 和图关系查询。已存的模型讲解、BGE 向量结果和 CLIP 排名会单独标明。<br><a href="https://view.fudan.edu.cn/" target="_blank" rel="noopener">复旦大学校园景观导览系统 · 全景、线路与景点名录</a><br><a href="https://jijian.fudan.edu.cn/c9/cd/c43607a641485/page.htm" target="_blank" rel="noopener">复旦大学基本建设处 · 邯郸校区校园地图</a><br><a href="https://polyhaven.com/license" target="_blank" rel="noopener">Poly Haven · 天空和材质 CC0</a><br><a target="_blank" href="licenses.txt" rel="noopener">组件与材质授权</a><br>${sources.map(s=>`<a href="${s[2]}" target="_blank" rel="noopener">复旦新闻网 · ${s[0]}</a>`).join('<br>')}</details>`)
}
function staticTour(){
 const root=$('#scene')
 const bg={'光华楼':'tower','南草坪':'tower','光华大道':'avenue','曦园':'pond','燕园':'autumn','老校门':'gate'}
 function fly(n){const key=bg[n]||'fallback';root.style.backgroundImage='url('+(window.SCENERY?.[key]||key+'.webp')+')';root.dataset.place=n||''}
 function go(n){if(F.some(p=>p.places.includes(n)))return visit(n);home();fly(n);msg(n+' · 静态导览')}
 fly('')
 return {model:window.PLAN,fly,go,month(){},zoom(){}}
}
try{world=campus()}catch(e){document.body.classList.add('noGL');world=staticTour()}

refresh().catch(()=>{live=false;refresh().catch(()=>{})});ribbon();activate('home')

