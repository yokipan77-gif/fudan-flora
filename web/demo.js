/* 课堂演示借用校园镜头，退出时恢复原来的视角和月份。只读取项目资料，课堂输入仅在本次演示中使用。 */
const classroom=(()=>{
 const stage=$('#stage'),question='和桂花容易混淆的植物在哪里？'
 const fmt=n=>String(n).padStart(2,'0')
 let at=0,timer,playing=false,notesOpen=false,view,lab
 const chapters=[
  ['需求','一朵花，怎样变成一条可核对的答案？','从光华楼出发。春天在楼前看樱花，到了秋天，去哪里找桂花？怎样确认自己认对了？',overview,
   '第 1 讲 · 第 18–20、53–57 页','从问题到持续更新','先请同学描述一朵见过的花。照片记录外观，辨识经验解释该看哪里，地点和时间决定这条知识能否指导一次出行。','按项目要求串联六个环节。访客提出问题和记录观察，组员复核来源，系统负责关联、检索和分发。'],
  ['编码','把一条植物记录追溯到原始资料','用同一个编号连接名称、文字、照片和出处，保留原文与导览编注的区别。',sourcesView,
   '第 2 讲 · 第 26–29 页　/　第 3 讲 · 第 14、46 页','资料、知识与规则','借用 LLM Wiki 的分层思路。原始文件提供证据，植物卡承载整理结果，字段和检查规则约束更新。项目采用脚本整理与人工编注。','prepare.py 统一空白、按编号核对名称、去除重复别名。照片来源单列，配图不能单独证明某株植物的拍摄位置。'],
  ['图谱','桂花和女贞，先看花长在哪里','两者同属木犀科，都可能开白花。图中的桂花呈金黄色，辨识时请看花与枝叶的位置关系。',graphView,
   '第 5 讲 · 第 19、28、31 页　/　第 6 讲 · 第 8、28 页','实体、属性与关系','请大家先指出叶柄和枝条相接的地方，再对照女贞向外伸出的成片花序。切换到关系表，看系统怎样保存这条辨识经验。','SQLite 的 node 表保存实体，edge 表记录有方向的关系和来源。card 表存检索文本和向量，note 表存观察及审核状态。网页按相同字段查找关联。'],
  ['检索','和桂花容易混淆的植物在哪里？','问题里没有写出女贞。对比文本相似度与两跳关系，看看系统如何补齐缺失的植物名和地点。',ragView,
   '第 7 讲 · 第 33–34、44、50 页　/　第 8 讲 · 第 5、11–12 页','召回、组织与生成','先只读左侧前四名，问大家能否据此回答。沿中间两条边找到女贞和一教，再看右侧怎样把关系翻译成一句可以执行的建议。','BGE-M3 分数来自这道题的实验留档。TF-IDF 在浏览器现场计算。图谱按关系补充证据，Qwen2.5 的示例回答经生成和校订后保存在项目里。一次对比无法证明普遍优劣。'],
  ['识图','一张照片能把候选缩小到哪里？','照片先给出候选，图鉴再提供核对线索。换一张容易认错的样图，检查首选结果是否可靠。',photoView,
   '第 3 讲 · 第 14–17 页　/　第 8 讲 · 第 18–20 页','多模态证据与复核','先让同学看照片猜植物，再核对图鉴。CLIP 将照片与 25 条英文描述匹配，再按候选编号取回条目。红枫样图排在首位的是鸡爪槭。','保留前几名让使用者比较。这里只回放项目留存的样张实验，浏览器上传识别另用颜色与空间分布。样本很小，不能当作实地准确率。'],
  ['推荐','把观赏月份变成一条三站路线','选择月份，现场运行校园导览的选站规则。观察同一批知识如何给出不同的出行建议。',routeView,
   '第 9 讲 · 第 4、24 页　/　第 10 讲 · 第 5–6、39 页','任务、记忆与行动','投票选一个月份。月份是当前任务条件，已选地点是临时状态，外部植物库提供可重复使用的知识。规则先选当月代表，再排除重复地点。','这是可复现的规则工作流，演示 Agent 的任务分解与工具调用思路。没有让大模型自主规划。站点顺序用于导览，不保证最短步行距离。'],
  ['核验','曦园今天能看到睡莲吗？','把历史记载、景点名录和当天观察分开。切换问题的时间范围，看哪些结论仍然成立。',auditView,
   '第 4 讲 · 第 35、38 页　/　第 9 讲 · 第 22 页　/　第 11 讲 · 第 5 页','从复盘中提炼核验规则','如果看到名录就回答今天有花，错误出在哪一步？复盘后把问题拆成两个判断，是否有分布记录，以及是否有足够新的现场证据。','这里由人制定核验规则。对带有“今天”的问题，保留资料年份和不确定性，把尚缺的当日观察交给下一步采集。'],
  ['更新','让下一位访客查到这条观察','一位同学记录叶色，另一位同学审核。用同一个问题比较前后结果。',feedbackView,
   '第 4 讲 · 第 29、35 页　/　第 10 讲 · 第 6 页　/　第 11 讲 · 第 29–34 页','贡献、复核与持续更新','请一位同学记录局部叶色，另一位核对日期、地点和表述。先试退回，再补充后通过。比较相同问题在审核前后的证据变化。','同屏角色模拟，没有账号鉴权。课堂记录只在本轮内存中参与检索。正式观察手记由浏览器或本机数据库单独保存。一次观察不能改写长期物候。']
 ]
 const heading=(icon,label)=>`<div class="km-label">${ic(icon)}${label}</div>`
 const image=(id,extra='')=>`<div class="shot km-photo km-p${id}">${plantPhoto(P(id))}${extra}</div>`
 const btn=(action,label,value='',cls='light')=>`<button type="button" class="${cls}" data-do="${action}" data-val="${value}">${label}</button>`
 const switcher=(names,sel)=>`<div class="km-switch">${names.map((n,i)=>`<button data-do="switch" data-val="${i}" aria-pressed="${i===sel}">${n}</button>`).join('')}</div>`
 const arrow=()=>ic('arrow-right')
 const stat=(value,label)=>`<div><b>${value}</b>${label}</div>`
 const line=(a,b)=>`<div class="km-line"><span>${a}</span><strong>${b}</strong></div>`
 function overview(){
  const steps=[['messages-square','问题与需求','访客想认花、找地点',0],['files','获取与编码','把图文整理成植物卡',1],['network','组织与存储','连接植物、地点与月份',2],['search','知识增强','沿关系找回遗漏的证据',3],['route','应用与服务','识图、选站、核验花况',4],['refresh-cw','反馈与更新','新观察审核后可检索',7]]
  return `<div class="km-cycle">${steps.map(([icon,name,desc,i],n)=>`<button data-do="go" data-val="${i}"><span>${ic(icon)} ${fmt(n+1)}</span><b>${name}</b><small>${desc}</small></button>`).join('')}
    <div class="km-return">${ic('corner-left-up')} 审核通过的观察，成为下一次问答的证据</div>
   </div>
   <div class="km-stats">${stat(plants.length,'植物条目')}${stat(F.length,'图文导览物种')}${stat(813,'图谱节点')}${stat(925,'有来源的关系')}</div>`
 }
 function sourcesView(){
  const p=P(view.tab?18:37)
  return `<div class="km-strip">${heading('files','资料来源与处理')}${switcher(['桂花','女贞'],view.tab)}</div>
  <div class="km-two"><div class="km-rows">
   ${[['XLSX','邯郸校区植物图鉴',`速览表第 ${p.id+1} 行 · ${p.name}，${p.family}，${p.genus}。按编号关联条目，去除重复别名。`],
    ['DOCX','邯郸校区植物图志详解',`第 ${p.id} 条 · 用标题核对物种名称，按条目归集介绍与图像。`],
    ['PDF','复旦校园植物图志 · 2015',`第 ${p.page} 页 · 对照图文。原始物候和推荐月份分开保存。`]].map(([type,name,desc])=>`<div><span>${type}</span><div><h3>${name}</h3><p>${desc}</p></div></div>`).join('')}
    </div><article class="km-box"><div class="km-identity">${image(p.id)}<div>${heading('database','植物卡　#'+p.id)}<h3>${p.name}</h3><i>${p.latin}</i></div></div>
    ${line('地点原文',p.loc)}${line('导览地点',p.places.join('、'))}${line('辨识编注',p.info)}
    <small>配图　${p.credit}</small></article></div>`
 }
 // 示意图只标注花与枝条的位置，和带有原始出处的照片分开。
 function flowerDiagram(terminal){
  const leaves=[-1,1].map(d=>`<g transform="translate(75 87) scale(${d} 1)">
   <path d="M2 0 Q14 -30 57 -31 Q42 1 2 0" fill="#609371"/>
   <path d="M2 0 Q22 -13 48 -26" fill="none" stroke="#d8e8b7" stroke-width="1.6"/></g>`).join('')
  const points=terminal?[[75,13],[66,22],[84,21],[56,32],[74,30],[94,32],[48,45],[61,42],[77,43],[90,45],[105,46]]:
   [[55,64],[66,67],[61,76],[87,73],[84,62],[95,64]]
  const flowers=points.map(([x,y])=>`<path d="M75 ${terminal?y+12:87} L${x} ${y}" stroke="#658657" stroke-width="1.8"/>
   <circle cx="${x}" cy="${y}" r="5.4" fill="${terminal?'white':'#ffd165'}" stroke="#a77629" stroke-width="1.1"/>
   <circle cx="${x}" cy="${y}" r="1.55" fill="#b58134"/>`).join('')
  return `<svg class="km-drawing" viewBox="0 0 150 132" aria-hidden="true">
   <path d="M75 105V${terminal?14:23}" stroke="#836444" stroke-width="4" stroke-linecap="round"/>
   ${leaves}${flowers}<text x="75" y="123" text-anchor="middle" font-size="14" font-weight="bold" fill="#164936">${terminal?'枝顶花序':'叶腋花簇'}示意</text></svg>`
 }
 function graphView(){
  const a=P(37),b=P(a.pair)
  const pics=[a,b].map((p,i)=>`<article class="km-specimen">
   <button data-do="zoom" data-index="${i}" aria-pressed="${view.zoom}" aria-label="切换花部特写与位置示意">${image(p.id,`${flowerDiagram(i)}<span>${ic(view.zoom?'zoom-out':'zoom-in')} ${view.zoom?'还原':'放大'}</span>`)}</button>
   <div><h3>${p.name}<small>${p.genus} · ${p.months.join('、')} 月</small></h3><p>${i?'看枝顶。白色小花聚成向外伸展的圆锥花序。':'看叶腋。叶柄与枝条的夹角里，藏着一簇簇小花。'}</p><small>${i?'《复旦校园植物图志》PDF 第 156 页':'复旦新闻网《在复旦，赏一个“桂花味”的秋！》'}</small></div></article>`).join('')
  return `<div class="km-strip">${heading('network','从辨识特征到可查询的关系')}${switcher(['花部对照','知识图谱','数据库表'],view.tab)}</div>
  ${view.tab===0?`<div class="km-two ${view.zoom?'km-zoom':''}">${pics}</div>${hops(a,b)}`:view.tab===1?network(a,b):tables()}`
 }
 const hops=(a,b)=>`<div class="km-hops"><b>${a.name}</b><span>易混淆</span><b>${b.name}</b><span>分布于</span><b>${b.places[0]}</b></div>`
 function network(a,b){
  const node=(x,y,name,main=false)=>`<g transform="translate(${x} ${y})"><rect x="-71" y="-25" width="142" height="50" rx="25" fill="${main?'#125744':'#e5eee4'}"/><text fill="${main?'white':'#163a31'}" y="7" font-size="21" font-weight="bold">${name}</text></g>`
  const link=(d,x,y,s)=>`<path d="${d}" stroke="#66947f" stroke-width="2" fill="none" marker-end="url(#km-arrow)"/><text x="${x}" y="${y}" fill="#356454" font-size="17">${s}</text>`
  return `<div class="km-net"><svg viewBox="0 0 1000 370" text-anchor="middle" role="img" aria-label="桂花和女贞分属木犀属和女贞属，均属于木犀科。两者易混淆，女贞分布于一教。">
   <defs><marker id="km-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#66947f"/></marker></defs>
   ${link('M335 180V124',365,157,'属于')}${link('M665 180V124',695,157,'属于')}
   ${link('M385 79L436 51',390,46,'属于')}${link('M615 79L564 51',610,46,'属于')}
   ${link('M406 205H592',500,190,'易混淆')}${link('M736 205H858',797,190,'分布于')}${link('M264 205H142',203,190,'分布于')}
   ${link('M335 230V311',365,276,'观花')}${link('M665 230V311',695,276,'观花')}
   ${node(500,36,a.family)}${[a,b].map((p,i)=>node(335+330*i,98,p.genus)+node(335+330*i,205,p.name,true)+node(335+330*i,337,p.months.join('、')+' 月')).join('')}
   ${node(72,205,a.places[0])}${node(928,205,b.places[0])}</svg></div>
   <p class="km-caption">局部子图只展示部分地点。共同科名解释分类联系，“易混淆”来自导览编注，单靠同科无法推导。</p>`
 }
 function tables(){
  return `<div class="km-table"><table><caption>SQLite 初始库 · edge 关系表摘录</caption><thead><tr><th>起点 s</th><th>关系 rel</th><th>终点 t</th><th>来源 source</th></tr></thead><tbody>
  ${[['植物:37','属于','属:木犀属','速览第38行'],['植物:37','易混淆','植物:18','导览编注 #37'],['植物:18','分布于','地点:一教','速览条目 #18'],['植物:18','观花','月份:5月','导览编注 #18']].map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="km-stats">${stat('card','364 条文本与 1024 维向量')}${stat('node','813 个实体节点')}${stat('edge','925 条有向关系')}${stat('note','初始 0 条观察')}</div>
  <p class="km-caption">按节点键连接两行。“易混淆”的终点“植物:18”成为下一跳的起点，从桂花查到女贞，再查到一教。</p>`
 }
 function ragView(){
  const result=localAsk(question,[]),ranking=view.tab?retrieve(question):result.baseline
  const a=P(floraEntities(question).ids[0]),b=P(a.pair)
  return `<div class="km-strip">${heading('search','RAG　检索器 → 证据整理 → 生成器')}${switcher(['BGE-M3 实验留档','TF-IDF 现场计算'],view.tab)}</div>
  <div class="km-three km-rag"><article class="km-box">${heading('list-ordered','01　相似度检索')}
   <h3>相似度前四名</h3>
   ${ranking.map(([v,id],i)=>`<div class="km-rank"><span>${i+1}</span><b>${P(id).name}</b><i><em style="width:${100*v/ranking[0][0]}%"></em></i>${v.toFixed(4)}</div>`).join('')}
   <p>${ranking.some(([,i])=>i===b.id)?'候选已含女贞。':'女贞没有进入前四名，仅按相似度会漏掉关键对象。'}</p><small>条长相对本组最高分，分数不代表概率。</small></article>
   <article class="km-box">${heading('network','02　GraphRAG 补充关系')}<h3>沿关系查两跳</h3>
   <div class="km-steps"><b>${a.name}　#${a.id}</b><span>↓　易混淆 · 导览编注 #${a.id}</span><b>${b.name}　#${b.id}</b><span>↓　分布于 · 速览条目 #${b.id}</span><b>${b.places[0]} · 第一教学楼前</b></div>
   </article>
   <article class="km-box km-dark">${heading('messages-square','03　组织证据与生成')}
    ${view.prompt?`<h3>模型输入摘要</h3><p>条目 #37　${a.info}</p><p>条目 #18　${b.loc}。</p><p>关系　${result.paths[0]}</p><small>要求　只依据资料，用两三句话回答，保留时间限制。</small>`:
    `<h3>向导回答</h3><p class="km-quote">${esc(result.answer)}</p><small>Qwen2.5 预生成，人工校订。切换左侧检索方式仅用于比较召回结果。</small>`}
    ${btn('prompt',view.prompt?'返回向导回答':'查看交给模型的证据 '+arrow())}</article>
  </div><p class="km-caption">先匹配植物名，再沿图谱找关联对象。两张植物卡和关系路径共同进入提示词，约束模型回答。</p>`
 }
 function photoView(){
  const id=view.tab?58:68,p=P(id),rank=CLIP[id],runs=Object.entries(CLIP),ok=runs.filter(([n,r])=>Number(n)===r[0]).length
  return `<div class="km-strip">${heading('scan-line','CLIP 图文匹配 · 样张实验留档')}${switcher(['样张 A · 银杏','样张 B · 红枫'],view.tab)}</div>
  <div class="km-two"><div class="km-sample">${image(id)}<small>${esc(p.credit)}</small></div>
  <article class="km-box">${heading('images','照片与 '+F.length+' 条英文描述匹配')}<div class="km-trio">${rank.map((n,i)=>`<div class="${n===id?'km-match':''}">${image(n)}<b>${i+1}　${P(n).name}</b></div>`).join('')}</div>
  <h3>${id===rank[0]?'首选与图鉴一致':'首选有误，图鉴对象排在第二位'}</h3>
  <p>${p.info}</p><small>${ok} / ${runs.length} 张样图的首选与图鉴一致。样张数量有限，不能外推到任意照片。</small>
  </article></div>`
 }
 function routeView(){
  const m=view.month,stops=seasonalRoute(m),eligible=F.filter(p=>p.months.includes(m))
  return `<div class="km-strip"><label>${ic('calendar-days')} 选择月份　<select id="km-month">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${m===i+1?'selected':''}>${i+1} 月</option>`).join('')}</select></label>
  <strong>${F.length} 种导览植物　→　${eligible.length} 种当月候选　→　${stops.length} 个不同地点</strong></div>
  <div class="km-three km-route">${stops.map(({p,place},i)=>`<article class="km-box">${image(p.id)}<div><small>${fmt(i+1)}　/　${i?'按顺序补入新地点':'本月代表植物'}</small>
  <h3><button data-do="station" data-val="${i}" aria-pressed="${view.stop===i}">${p.name} · ${place}</button></h3><p>${p.info}</p></div></article>`).join('')}</div>
  <div class="km-strip"><p>点选任一站，镜头跟随。推荐月份不保证现场花况。</p>${btn('campus','进入此站 '+arrow())}</div>`
 }
 function auditView(){
  const p=P(185),site=DATA.campus.find(s=>s.name==='曦园'),entry=site.ids.includes(p.id)
  return `<div class="km-strip">${heading('calendar-days','同一组资料，切换时间条件')}${switcher(['今天开花吗？','过去种过吗？'],view.tab)}</div>
  <div class="km-two"><div class="km-sample">${image(185)}<small>${p.credit}。这张照片无法证明今天的花况。</small></div>
  <article class="km-box">
   ${line('2015 年图志','PDF 第 '+p.page+' 页提到曦园曾经种植睡莲。')}
   ${line('校园景观名录',entry?'曦园条目列有睡莲，未提供实时花况。':'名录未检出该植物。')}
   ${line('当天观察','本题没有可核对的当日现场记录。')}
   <div class="km-verdict"><h3>${view.tab?'有过种植记录':'今天是否开花，暂时无法确认'}</h3>
   <p>${view.tab?'回答历史分布时，可以引用图志的年份和页码。':'需要补充带日期、地点和开花状态的现场观察。'}</p></div>
  </article></div>`
 }
 // 反馈实验只传入独立的手记数组，复用实际问答的过滤、排序和来源标注。
 const askLab=()=>localAsk('银杏最近有哪些观察？',lab.record?[lab.record]:[])
 function resetLab(){
  const now=new Date(),today=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  lab={today,author:'访客小林',reviewer:'组员小陈',day:today,place:P(68).places[0],body:'路口这株银杏的树冠上部已转黄，下部仍有绿叶。',record:null,reason:'',queried:false,before:0}
 }
 const field=(label,key,extra='')=>`<label>${label}<input name="${key}" required maxlength="24" value="${esc(lab[key])}" ${extra}></label>`
 function feedbackView(){
  const n=lab.record,status=n?.status,approved=status==='通过',pending=status==='待审核',back=status==='驳回'
  const step=lab.queried?3:approved?2:n?1:0
  return `<div class="km-strip"><div class="km-progress">${['访客提交','组员审核','写入观察','重新检索'].map((x,i)=>`<span class="${i<=step?'on':''}">${i<step?'✓':fmt(i+1)} ${x}</span>`).join(arrow())}</div>${btn('reset',ic('rotate-ccw')+' 重新演示','','chip')}</div>
   <div class="km-three km-feedback">
    <article class="km-box">${heading('notebook-pen','访客 · 银杏观察')}
    ${n?`<div class="km-receipt"><small>观察 #${n.id}　·　${esc(n.author)}</small><h3>${esc(n.place)}</h3><small>${n.day}　/　银杏</small><p>${esc(n.body)}</p></div>${back?btn('edit','修改后重提'):''}`:
    `<form id="km-add"><div class="km-fields">${field('记录人','author')}<label>地点<select name="place">${choice(P(68).places,lab.place)}</select></label></div>${field('观察日期','day',`type="date" max="${lab.today}"`)}
     <label>现场描述<textarea name="body" required rows="2" maxlength="220">${esc(lab.body)}</textarea></label>
     <button class="solid">提交观察 ${arrow()}</button></form>`}</article>
    <article class="km-box">${heading('clipboard-check','组员 · 人工复核')}
    ${pending?`<form id="km-review"><h3>待审核 · #${n.id}</h3><p>核对日期、地点和可见特征。单株观察不能代表整条路。</p>
    ${field('审核人','reviewer')}<label>退回原因（退回时必填）<input name="reason" maxlength="90" value="${esc(lab.reason)}" placeholder="例如，请补充观察部位"></label>
    <div class="row"><button class="light" value="return">退回</button><button class="solid" value="pass">审核通过</button></div></form>`:
    n?`<h3>${approved?'已通过，新增 1 条观察':'已退回，等待补充'}</h3><p>审核人　${esc(n.reviewer)}</p><p>${approved?'已把这条观察关联到银杏和'+esc(n.place)+'。原有观赏月份保持不变。':esc(lab.reason)}</p>${approved?line('观叶建议',P(68).months.join('、')+' 月'):''}`:
    `<h3>等待访客提交</h3><p>请一位同学描述看到的叶色，另一位同学负责核实记录。可以直接使用左侧示例，也可以改成现场输入。</p>`}</article>
    <article class="km-box km-dark" aria-live="polite">${heading('search','向导 · 已审核证据')}<h3>银杏最近有哪些观察？</h3>
    ${lab.queried?`<p class="km-count">${lab.before} → ${lab.result.notes.length} 条</p><p>${esc(lab.result.notes[0]||lab.result.answer)}</p><small>以上为本次课堂记录，只描述当时当地的情况。</small>`:
    `<p class="km-count">${lab.before} 条</p><p>${approved?'这是审核前的结果。用原问题再查一次。':back?'退回的记录不会被检索到。':pending?'记录已提交，待审核内容暂不进入回答。':'演示库初始没有已审核的银杏观察。'}</p>`}
    ${approved?btn('query','重新检索 '+arrow()):''}
    </article></div><p class="km-caption">同屏模拟审核，现场运行本地检索。退出后清除本轮记录，个人手记不受影响。</p>`
 }
 // 各章复用校园地点和植株镜头。讲解板中的照片用于辨识，模型用于定位。
 let restore,lastShot
 function sceneStop(){
  const privet=[6,'一教',18]
  if(at===5){
   const {p,place}=seasonalRoute(view.month)[view.stop]
   return [view.month,place,p.id]
  }
  return [
   [4,'光华楼',3],
   view.tab?privet:[10,'燕园',37],
   view.specimen?privet:[10,'曦园',37],
   privet,
   view.tab?[11,'燕园',58]:[11,'光华大道',68],
   null,
   [7,'曦园',0],
   [Number((lab.day||lab.today).slice(5,7)),lab.place,68]
  ][at]
 }
 function syncScene(force=false){
  const [m,place,id]=sceneStop(),close=view.near&&id,full=stage.classList.contains('km-wide')
  const key=[m,place,close||0].join('/')
  const interactive=!!world?.canvas
  const frame=stage.querySelector('.km-window')
  frame.innerHTML=`<div class="km-location">${ic('map-pin')}邯郸校区　/　${m} 月 · ${interactive?'3D 示意':'静态预览'}</div>
   <div class="km-sceneTitle">${place}<span>${id?P(id).name:'池塘 · 非实时花况'}</span></div>
   <div class="km-actions">
   ${interactive&&id?btn('near',ic(close?'landmark':'focus')+(close?'地标全景':'植株近看')):''}
   ${btn('wide',ic(full?'panel-right-open':'expand')+(full?'展开讲解':'收起讲解'))}
   ${interactive?`<button data-do="locate" aria-label="复位镜头" title="复位镜头">${ic('locate-fixed')}</button>`:''}</div>`
  icons()
  if(key!==lastShot||force){
   if(!lastShot?.startsWith(m+'/'))world?.month(m)
   world?.fly(place,false,close||0,true)
   lastShot=key
  }
  world?.render?.()
 }
 function toggleBoard(){
  const wide=stage.classList.toggle('km-wide')
  syncScene()
  stage.querySelector(wide?'[data-do="wide"]':'main').focus({preventScroll:true})
 }
 function stop(){
  clearTimeout(timer);playing=false
  const control=stage.querySelector('[data-do="play"]')
  if(control){control.innerHTML=ic('play')+' 自动播放';icons()}
 }
 function schedule(){
  clearTimeout(timer)
  if(playing)timer=setTimeout(()=>go(at+1,true),18000)
 }
 function go(index=0,auto=false){
  if(index>=chapters.length){exit();return}
  if(stage.hidden){
   resetLab();quit();leavePano();window.speechSynthesis?.cancel()
   const original=$('#scene').dataset.place
   restore=world?.checkpoint?.()||(()=>world?.fly(original))
   document.body.classList.add('demonstrate')
   stage.hidden=false
  }
  at=Math.max(0,index);view={tab:0,month:12,stop:0,specimen:0,near:[2,4,5,7].includes(at),zoom:false,prompt:false}
  stage.dataset.page=at+1
  stage.classList.remove('km-wide')
  notesOpen=false;playing=auto&&at<chapters.length-1
  if(at===7&&!lab.record)lab.before=askLab().notes.length
  render();schedule()
 }
 function exit(){
  if(stage.hidden)return
  clearTimeout(timer);playing=false;lab=null;stage.hidden=true;stage.replaceChildren()
  document.body.classList.remove('demonstrate')
  world?.month(month);restore?.();restore=null;lastShot=null
  $('#classroom').focus({preventScroll:true})
 }
 function render(keep=false){
  const [tag,title,lead,body,refs,concept,narration,tech]=chapters[at]
  const scroll=keep?stage.querySelector('main')?.scrollTop:0
  stage.innerHTML=`<div class="km-top">
    <b>${ic('sprout')}复旦草木志</b>
    <div class="km-nav">${chapters.map(([name],i)=>`<button data-do="go" data-val="${i}" aria-current="${i===at?'step':'false'}">${fmt(i+1)} <span>${name}</span></button>`).join('')}</div>
    <button data-do="exit" aria-label="退出演示" title="退出演示（Esc）">${ic('x')}</button></div>
   <div class="km-window"></div>
   <main tabindex="-1"><div class="km-page"><div class="km-kicker">基于 AI 的知识管理　 /　${fmt(at+1)}　${concept}</div>
   <h2>${title}</h2><p class="km-lead">${lead}</p>
   ${notesOpen?`<div class="km-teach"><div>${heading('book-open','课件对应')}<h3>${refs}</h3><p>${concept}</p></div><div>${heading('presentation','现场讲解')}<p>${narration}</p></div><div>${heading('code','项目实现与边界')}<p>${tech}</p></div>
   ${at===2?`<div>${heading('database','两跳查询 · agent.py 中的 SQL')}<pre>SELECT e.t, n.label, a.t AS spot FROM edge e
JOIN node n ON e.t = n.k JOIN edge a ON a.s = e.t
WHERE e.s = ? AND e.rel = '易混淆' AND a.rel = '分布于'
ORDER BY a.t</pre><p>将参数设为“植物:37”，得到“植物:18 / 女贞 / 地点:一教”。</p></div>`:''}${btn('notes','返回演示 '+arrow())}</div>`:body()}
   </div></main>
   <div class="km-bottom"><div class="km-fill" style="width:${100*(at+1)/chapters.length}%"></div>
   ${btn('notes',ic('book-open')+(notesOpen?'返回演示':'课程对照'),'','light')}
   <small>${refs}</small><div class="row">
   ${at<7?btn('play',ic(playing?'pause':'play')+(playing?' 暂停':' 自动播放'),'','chip'):''}
   <button class="round" data-do="prev" aria-label="上一步" ${at===0?'disabled':''}>${ic('arrow-left')}</button>
   ${btn('next',(at===7?'回到校园':'下一步')+arrow(),'','solid')}</div></div>`
  syncScene()
  const main=stage.querySelector('main')
  main.scrollTop=scroll||0
  if(!keep)main.focus({preventScroll:true})
 }
 stage.addEventListener('click',e=>{
  const control=e.target.closest('button[data-do]')
  if(!control||control.disabled)return
  const {do:action,val}=control.dataset
  if(action==='exit')return exit()
  if(action==='go')return go(+val)
  if(action==='prev'||action==='next')return go(at+(action==='prev'?-1:1))
  if(action==='play'){
   playing=!playing;notesOpen=false;render(true);schedule();return
  }
  stop()
  if(action==='wide')return toggleBoard()
  if(action==='near'||action==='locate'){
   if(action==='near')view.near=!view.near
   syncScene(true)
   stage.querySelector(`[data-do="${action}"]`).focus({preventScroll:true})
   return
  }
  if(action==='station'){view.stop=+val;view.near=true}
  if(action==='campus'){
   const m=view.month,selected=seasonalRoute(m)[view.stop]
   exit();changeMonth(m);show(selected.p.id,selected.place)
   if(world?.canvas)inspectPlant()
   return
  }
  if(action==='notes'){
   stage.classList.remove('km-wide')
   notesOpen=!notesOpen
  }
  if(action==='switch')view.tab=+val
  if(action==='zoom'){
   view.zoom=!view.zoom;view.specimen=+control.dataset.index;view.near=true
  }
  if(action==='prompt')view.prompt=!view.prompt
  if(action==='edit'){lab.record=null;lab.reason=''}
  if(action==='reset'){resetLab();lab.before=askLab().notes.length}
  if(action==='query'){lab.result=askLab();lab.queried=true}
  render(action!=='notes')
  if(action==='zoom')stage.querySelectorAll('.km-specimen button')[control.dataset.index]?.focus({preventScroll:true})
  if(action==='query'||action==='edit')focusPanel(action==='edit'?0:2)
 })
 function focusPanel(i){
  stage.querySelectorAll('.km-feedback article')[i]?.scrollIntoView({block:'nearest'})
 }
 stage.addEventListener('input',e=>{
  const el=e.target
  if(el.name&&lab&&Object.hasOwn(lab,el.name)){
   lab[el.name]=el.value;el.setCustomValidity('')
  }
 })
 stage.addEventListener('change',e=>{
  if(e.target.name==='place'||e.target.name==='day'){lab[e.target.name]=e.target.value;syncScene()}
  if(e.target.id==='km-month'){stop();view.month=Number(e.target.value);view.stop=0;view.near=true;render(true);$('#km-month').focus({preventScroll:true})}
 })
 stage.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target
  const fail=(name,msg)=>{const el=form.elements[name];el.setCustomValidity(msg);el.reportValidity()}
  for(const [key,value] of new FormData(form)){
   if(!value.trim()&&key!=='reason')return fail(key,'请填写有效内容')
   lab[key]=value.trim()
  }
  if(form.id==='km-add'&&!lab.record){
   const {day,place,author,body}=lab
   lab.record={pid:68,id:1,day,place,author,body,status:'待审核'}
   lab.before=askLab().notes.length
   render(true);focusPanel(1)
  }else if(form.id==='km-review'&&lab.record?.status==='待审核'){
   const pass=e.submitter?.value==='pass'
   if(lab.reviewer===lab.record.author)return fail('reviewer','请另一位同学审核')
   if(!pass&&!lab.reason)return fail('reason','请写下需要补充的内容')
   Object.assign(lab.record,{reviewer:lab.reviewer,status:pass?'通过':'驳回'})
   if(!pass)lab.before=askLab().notes.length
   render(true);focusPanel(pass?2:0)
  }
 })
 window.addEventListener('keydown',e=>{
  if(stage.hidden||e.isComposing||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(stage.classList.contains('km-wide'))toggleBoard();else if(notesOpen){notesOpen=false;render()}else exit();return}
  if(/input|textarea|select/i.test(e.target.tagName)||e.key===' '&&e.target.closest?.('button'))return
  if(!['ArrowRight','ArrowLeft',' '].includes(e.key))return
  e.stopImmediatePropagation();e.preventDefault()
  if(e.key===' ')stage.querySelector('[data-do="play"]')?.click()
  else if(e.key==='ArrowLeft'&&at>0)go(at-1)
  else if(e.key==='ArrowRight'&&at<7)go(at+1)
 },true)
 return {go,exit}
})()
function demo(j=0,auto=false){classroom.go(j,auto)}
function endDemo(){classroom.exit()}
