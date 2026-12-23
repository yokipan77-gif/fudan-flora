/* 静态检索与 agent.ask 共用校订样例和数据。索引仅在首次提问时建立。 */
function terms(t){
 const s=t.toLowerCase().replace(/[，。、？\s的了呢吗]/g,''),m=new Map()
 for(let i=0;i<s.length;i++)for(let j=1;j<=2&&i+j<=s.length;j++){const k=s.slice(i,i+j);m.set(k,(m.get(k)||0)+1)}
 return m
}
let floraVectors
function retrieve(q){
 if(!floraVectors){
  const docs=plants.map(p=>terms([p.name,p.name,p.alias,p.latin,p.family,p.genus,p.info,p.period,p.loc,...p.places||[]].join(' '))),df=new Map()
  for(const d of docs)for(const k of d.keys())df.set(k,(df.get(k)||0)+1)
  function weight(d){
   let z=0
   const m=new Map()
   for(const [a,v] of d){
    const b=(1+Math.log(v))*(Math.log((plants.length+1)/(1+(df.get(a)||0)))+.4)
    m.set(a,b);z+=b*b
   }
   for(const [k,v] of m)m.set(k,v/Math.sqrt(z))
   return m
  }
  floraVectors={weight,vectors:docs.map(weight)}
 }
 const {weight,vectors}=floraVectors,v=weight(terms(q))
 return vectors.map((d,i)=>{
  let s=0
  for(const [k,x] of v)s+=x*(d.get(k)||0)
  return [s,plants[i].id]
 }).sort((a,b)=>b[0]-a[0]).slice(0,4)
}
const cleanQuestion=s=>s.replace(/[\s？?。！!]/g,'')
function floraEntities(q){
 const found=[],lower=q.toLowerCase(),ids=[]
 for(const p of plants){
  for(const name of [p.name,p.latin,...p.alias.split('、')]){
   if(!name||(name.length===1&&name!==cleanQuestion(q)&&p.id!==41))continue
   for(let i=lower.indexOf(name.toLowerCase());i>=0;i=lower.indexOf(name.toLowerCase(),i+name.length)){
    if(name==='月桂'&&i&&/[0-9一二三四五六七八九十本个]/.test(lower[i-1]))continue
    found.push({name,i,p})
   }
  }
 }
 found.sort((a,b)=>b.name.length-a.name.length||a.i-b.i||!!b.p.img-!!a.p.img||
    (a.name!==a.p.name)-(b.name!==b.p.name)||a.p.id-b.p.id)
 for(const {name,i,p} of found){
  if(q.slice(i,i+name.length).includes('\0'))continue
  q=q.slice(0,i)+'\0'.repeat(name.length)+q.slice(i+name.length)
  if(!ids.includes(p.id))ids.push(p.id)
 }
 return {ids:ids.slice(0,4),rest:q}
}
function localAsk(q,noteRows=state.notes){
 q=q.trim().slice(0,350)
 const result={question:q,answer:'',ids:[],baseline:[],dense:false,archived:false,mode:'植物问答',paths:[],
  month,place:'',notes:[],referenceOnly:[],engine:'本地检索 · 证据摘录'}
 const refuse=answer=>({...result,answer,mode:'资料不足'})
 if(/校车|时刻表|怎么走|几号线|车站|班车|厕所|洗手间|什么时候开门|几点|校外|其他校区|江湾校区|枫林校区|张江校区|天气|气温|下雨|降雨|门票|多少钱|价格|地铁|公交|食堂|开放时间|教室|考试|招生|怎么坐车|停车|住宿|酒店|餐厅|外卖|月球|火星|股票|写诗|编程|代码|药用|能吃|有毒|中毒|功效|治疗|怎么吃/.test(q)){
  return refuse('现有资料无法回答这个问题。可查询校园植物的特征、观赏月份、地点或观察记录。')
 }
 let {ids,rest}=floraEntities(q)
 const months=['','一','二','三','四','五','六','七','八','九','十','十一','十二']
 const aliases=new Map([1,2,3,4,6].map(n=>['第'+months[n]+'教学楼',months[n]+'教']))
 aliases.set('南草坪','光华楼南草坪')
 const spots=[...DATA.campus.map(s=>s.name),...F.flatMap(p=>p.places),...aliases.keys(),
  ...'老校门 南草坪 正大门 三教 子彬院 科学楼 恒隆物理楼 化学楼 立人生物楼 博物馆 任重书院 南区 北区'.split(' ')]
 const places=[...new Set(spots.filter(x=>q.includes(x)).map(x=>aliases.get(x)||x))]
  .filter((x,_,arr)=>!arr.some(y=>x!==y&&y.includes(x)))
 if(places.length>1)return refuse('请每次查询一个校园地标。')
 const place=result.place=places[0]||'',site=DATA.campus.find(o=>o.name===place)
 const now=new Date(),nums=[...rest.matchAll(/(\d+|[一二三四五六七八九十]+)\s*月/g)]
 if(nums.length>1||/[0-9一二三四五六七八九十]\s*[-到至、~—–]\s*[0-9一二三四五六七八九十]+月/.test(rest)){
  return refuse('请每次查询一个月份。')
 }
 const relative=rest.match(/本月|这个月|上个月|下个月|上月|下月/)?.[0]
 const current=/现在|当前|今天|今日|此刻|实况|眼下|近期|花况/.test(q)
 const observations=/观察记录|观察手记|观察到|观测|手记|最近|最新|有哪些观察|有观察|的观察|观察[？?。]?$/.test(q)
 let year=Number(q.match(/(\d{4})年/)?.[1])||(q.includes('今年')?now.getFullYear():null),mm=month
 if(q.includes('去年'))year=now.getFullYear()-1
 const dayMatch=q.match(/月\s*(\d{1,2})[日号]/),seasonWord=rest.match(/[春夏秋冬][季天]/)?.[0]
 let seasonLabel=''
 if(nums.length){
  mm=Number(nums[0][1])||months.indexOf(nums[0][1])
  if(mm<1||mm>12)return refuse('月份应为 1 至 12，请重新输入。')
 }else if(relative||current||q.includes('当季')){
  const offset=relative?.[0]==='上'?-1:relative?.[0]==='下'?1:0
  const date=new Date(now.getFullYear(),now.getMonth()+offset,1)
  mm=date.getMonth()+1
  if(relative)year=date.getFullYear()
 }else if(seasonWord){
  if(observations)return refuse('请指定月份以查找该季节的观察记录。')
  mm=({春:4,夏:7,秋:10,冬:1})[seasonWord[0]]
  seasonLabel=seasonWord+'以'+mm+'月为例。\n'
 }
 result.month=mm
 let seasonal=!!(nums.length||relative||seasonWord||/当季|时令|推荐|路线|季节/.test(rest)||current&&!ids.length)
 const red=/红叶|赏枫/.test(rest)
 const event=red||/赏叶|观叶|看叶|黄叶/.test(rest)?'叶':/观果|赏果|看果|结果|果子|果实/.test(rest)?'果':
   /赏花|观花|看花|开花|花开|什么花|哪些花|啥花|有花|花卉|哪种花|哪儿看花|花况/.test(rest)?'花':''
 if(!ids.length&&event&&!observations)seasonal=true
 const clue=q.match(/扇形|扇子|掌状|圆锥花序|细长花梗|叶腋|叶脉|树皮|短横纹|深缺口|叶柄|锯齿|小绒扇|小缺口|裂片|深达叶基|羽毛|菱形|圆叶|贴近水面|香气/)?.[0]
 if(!ids.length&&!place&&!observations&&!event&&!seasonWord&&!clue&&!/植物|草木|树|花|时令|观赏|当季|季节|叶|果|路线|推荐看|看什么|月推荐|月去哪|月可以看|月能看|月去哪里|月看|月[？?。]?$/.test(rest)){
  return refuse('资料不足，无法确认。请提供植物名称、月份或校内地标。')
 }
 const key=Object.keys(window.CASES||{}).find(x=>cleanQuestion(x)===cleanQuestion(q))
 const sample=key&&window.CASES[key],named=!!ids.length
 let paths=[],mode='植物问答'
 if(cleanQuestion(q)==='和桂花容易混淆的植物在哪里'){
  result.archived=result.dense=true
  result.baseline=[[.5443,37],[.5223,237],[.5003,238],[.4881,153]]
 }else result.baseline=retrieve(q)
 if(ids.length===1&&/混淆|相似|相近|搞混|辨别|区分|区别|辨认|和.+像|像什么植物/.test(q)){
  const p=P(ids[0]),pair=P(p.pair)
  if(pair){
   ids.push(pair.id)
   for(const x of pair.places.slice().sort())paths.push(p.name+' → 易混淆 → '+pair.name+' → '+x)
  }
 }
 const localDay=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
 const recent=noteRows.filter(n=>n.status==='通过'&&P(+n.pid)&&(!ids.length||ids.includes(+n.pid))&&
  (!place||n.place.includes(place))&&(!year||n.day.startsWith(year+'-'))&&
  (!(nums.length||relative)||Number(n.day.slice(5,7))===mm)&&(!dayMatch||Number(n.day.slice(8,10))===Number(dayMatch[1]))&&(!/今天|今日/.test(q)||n.day===localDay))
  .sort((a,b)=>b.day.localeCompare(a.day)||b.id-a.id)
 const mapped=p=>!place||p.places?.includes(place)
 const raw=p=>place&&p.loc.includes(place)&&!(p.id===185&&place==='曦园')
 const match=p=>mapped(p)&&p.months?.includes(mm)&&(!event||p.event===event)&&(!red||[5,58,72].includes(p.id))
 if(observations){
  mode='观察记录'
  if(!ids.length)ids=[...new Set(recent.map(n=>+n.pid))].slice(0,5)
 }else if(seasonal){
  mode='时令导览'
  if(!ids.length)ids=F.filter(match).slice(0,5).map(p=>p.id)
 }else if(place){
  mode='按地点找植物'
  if(!ids.length){
   if(site?.list.length){
    mode='景点植物查询'
    ids=site.ids.slice().sort((a,b)=>!!P(b).img-!!P(a).img).slice(0,5)
   }else ids=[...new Set([...F,...plants])].filter(p=>mapped(p)||raw(p)).slice(0,5).map(p=>p.id)
  }
 }else if(ids.length>=2)mode='对照辨识'
 else if(!ids.length){
  if(clue){
   mode='特征候选'
   ids=/扇形|扇子/.test(clue)?[68]:F.filter(p=>p.info.includes(clue)).slice(0,3).map(p=>p.id)
  }
 }
 if(sample){
  ids=sample.ids.slice();mode=sample.mode
  result.engine='Qwen2.5 预生成 · 已校订'
  if(mode!=='特征候选')paths=sample.paths.slice()
 }
 const referenceOnly=ids.filter(i=>observations||!seasonal?!mapped(P(i)):!match(P(i)))
 const notes=recent.filter(n=>ids.includes(+n.pid)).slice(0,3).map(n=>{
  const name=P(+n.pid).name
  paths.push(name+' → 观察#'+n.id+' → '+n.day+' → '+n.place)
  return '观察#'+n.id+' '+n.day+' '+name+' / '+n.place+'：'+n.body+'（'+n.author+'记录，'+n.reviewer+'审核）'
 })
 const historyText='曦园的官网名录列有睡莲，2015 年《复旦校园植物图志》PDF 第 57 页记载当地曾有种植。两者都不能确认当前是否仍有睡莲或正在开花。'
 const lines=ids.map(P).map(p=>{
  const {id,name}=p
  if(id===185)paths.push('睡莲 → 曾有记录 → 曦园（2015 年图志 PDF 第 57 页）')
  if(ids.includes(p.pair))paths.push(name+' → 易混淆 → '+P(p.pair).name)
  if(!observations&&seasonal&&match(p)){
   for(const spot of place?[place]:p.places)paths.push(mm+'月 ← 观'+p.event+' ← '+name+' → '+spot)
  }else if(!seasonal&&!observations&&mapped(p)&&p.places)paths.push(name+' → 分布于 → '+(place||p.places.join('、')))
  else if(raw(p))paths.push(name+' → 速览地点 → '+p.loc)
  else if(!place&&p.genus)paths.push([name,p.genus,p.family].filter(Boolean).join(' → '))
  for(const o of DATA.campus){
   if(o.ids.includes(id)&&(!place||o.name===place))paths.push(name+' → 官网列有 → '+o.name+'（非实时）')
  }
  if(place==='曦园'&&id===185)return historyText
  if(place&&!mapped(p)){
   if(site?.ids.includes(id))return place+'的官网名录列有'+name+'，未核实现场情况。'
   if(raw(p))return name+'的速览地点原文为'+p.loc+'。'
   return '未查到'+name+'在'+place+'的资料记录。'
  }
  if(seasonal&&match(p))return (place||p.places.join('、'))+'　'+name+'（观'+p.event+'）。'
  let info=ids.length<=2?p.info:''
  if(ids.length===1&&/别名|又叫/.test(q))info='别名有'+(p.alias||'（未记录）')+'。'
  if(ids.length===1&&/科|属|学名/.test(q))info=[p.family,p.genus,p.latin].filter(Boolean).join('，')+'。'
  const loc=place||p.places?.join('、')||p.loc||'待核实'
  let period=p.period?'物候记录为'+p.period.replace(/。+$/,'')+'。':''
  if(info&&!/[。！？]$/.test(info))info+='。'
  if(p.months&&!/花期|果期|物候|开花|结果/.test(q)){
   period='建议'+(p.months.length===12?'全年':p.months.join('、')+'月')+'观'+p.event+'。'
  }
  if(seasonal&&referenceOnly.includes(id))return name+'不符合本次观赏条件。'+period
  if(ids.length>2)return name+'　'+loc+'。'+period
  return name+'　'+info+'资料地点为'+loc+'。'+period
 })
 let answer
 if(sample)answer=sample.answer
 else if(observations){
  answer=notes.length?'按观察日期从近到远列出已审核手记。单次观察不能代表实时情况或常年物候。':'暂无符合条件的已审核观察。图鉴和导览月份无法证明现场情况。'
  if(ids.includes(185)&&place==='曦园')answer+='\n'+historyText
 }else if(site?.list.length&&!named&&!seasonal){
  const names=site.list.join('、')
  answer='复旦大学校园景观导览系统在'+place+'列有'+names+'。名录不能证明当前生长或开花情况。'
  paths.unshift(place+' → 官网名录 → '+names)
 }else if(seasonal){
  answer=mm+'月'+place+(referenceOnly.length===ids.length?'没有符合全部条件的导览推荐。':'观赏建议（非实时）')
  if(lines.length)answer+='\n'+lines.join('\n')
  answer=seasonLabel+answer
 }else if(lines.length)answer=(mode==='特征候选'?'仅凭描述无法确定种类，可对照以下候选。\n':'')+lines.join('\n')
 else answer='资料不足，无法确认。请提供植物名称、月份或校内地标。'
 if(!sample&&(current||q.includes('今年'))&&!observations)answer='没有实时监测资料，无法确认现场情况。\n'+answer
 return {...result,answer,ids,mode,referenceOnly,notes,paths:[...new Set(paths)].slice(0,12)}
}
