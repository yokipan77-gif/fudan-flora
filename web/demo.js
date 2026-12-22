/* 课堂演示直接读取工作中的知识库，不污染浏览器中的正式手记。 */
let beforeDemo=0,page=0,timer,playing=false
const stage=$('#stage')
const cover=id=>`<div class="shot feature">${plantPhoto(P(id))}</div>`
const badge=(a,b)=>`<div class="fact"><small>${a}</small><b>${b}</b></div>`
const duo=(i,j)=>`<div class="pair">${[i,j].map(n=>`<div>${cover(n)}<b>${P(n).name}</b></div>`).join('')}</div>`
function demoSteps(){
 const q=localAsk(examples[0]),g=localAsk(examples[1]),s=localAsk(examples[2])
 const demo={pid:68,id:'示例',place:'光华大道',body:'树冠上部已转黄，靠近主干处仍有绿叶。',day:'11 月 20 日',author:'访客',reviewer:'组员',status:'待审核'}
 const prev=state.notes
 let before,after
 try{
   state.notes=[demo];before=localAsk('银杏最近有哪些观察？').notes.length
   demo.status='通过';after=localAsk('银杏最近有哪些观察？').notes.length
 }finally{state.notes=prev}
 return [
 ['从校园问题出发','抬头见花，低头知名',4,'',`<p>光华楼前的樱花，和曦园的海棠怎么分？游客需要一张可以核对的照片，也需要知道去哪里看。</p>${duo(3,15)}<p>跟着一条赏花路线，看看分散在图志、表格和个人经验里的知识，如何变成一位校园向导。</p>`],
 ['获取与编码','把照片连回原始记录',4,'光华楼',`${cover(3)}<p>东京樱花的别名、科属、花期和位置来自图鉴。图中是复旦新闻网刊载的六教染井吉野樱，光华楼草坪也有分布记录。</p>${badge('资料定位','速览表第 4 行　/　图志 PDF 第 209 页')}<small>${plants.length} 条原始记录　·　${F.length} 种重点植物　·　图文两种模态</small>`],
 ['知识组织与存储','同是白花，如何辨认？',10,'燕园',`${duo(37,18)}<p>桂花和女贞都属于木犀科。看花开在什么地方，比只看颜色更可靠。</p>${badge('桂花 · 木犀属','小花聚在叶腋，贴近枝条')}${badge('女贞 · 女贞属','白色小花在枝顶组成圆锥花序')}<small>SQLite 初始库保存 813 个节点、925 条关系和 364 个条目向量。</small>`],
 ['知识增强问答','和桂花容易混淆的植物在哪里？',10,'一教',`<div class="tip">${q.answer}</div>${badge('普通 RAG · BGE-M3 前四条（实测留档）',q.baseline.map(x=>P(x[1]).name).join('、'))}${badge('GraphRAG · 两跳路径',q.paths[0])}<p>RAG 先检索，再把证据交给模型。这里前四条漏掉了女贞，图谱沿两条关系找回了它和地点。</p><small>Qwen2.5 预生成并校订　/　速览表第 38、19 行</small>`],
 ['图像识别','一片扇形叶，能认出什么？',11,'光华大道',`${cover(68)}${badge('CLIP 图文匹配 · 样张实测前三名',CLIP[68].map(id=>P(id).name).join('、'))}<p>模型把照片与 25 条英文描述比较，再调取银杏条目。${P(68).info}</p><small>14 张样图中有 13 张首选与图鉴一致。红枫被排在鸡爪槭之后，仍需复核。</small>`],
 ['Agent 时令推荐','11 月去哪儿看银杏？',11,'',`<p>${g.answer}</p>${badge('月份 → 观赏对象 → 校园地点',g.paths[1])}<div class="inline block">${[68,72,58].map((id,j)=>stopBtn(P(id),['光华大道','曦园','燕园'][j],'endDemo();changeMonth(11);show('+id+',P('+id+').places[0])')).join('')}</div><small>先按观赏月筛选，再选不重复的地点。点击植物可进入对应站点。</small>`],
 ['证据核对','曦园现在还有睡莲吗？',7,'曦园',`${cover(185)}<p>${s.answer}</p>${badge('保留时间限定','曦园 → 官网列有睡莲 → 花况待核')}<small>校园官网名录、历史图志和即时观察有各自的时间范围，应分别保留。</small>`],
 ['反馈与更新','一条观察，如何成为新证据？',11,'光华大道',`<div class="tip"><b>课堂模拟　/　11 月 20 日 · 光华大道</b><br>${demo.body}</div><p>先记录贡献人和日期，经组员审核后，再查“银杏最近有哪些观察？”</p>${badge('隔离演示 · 实际执行两次检索','审核前 '+before+' 条 → 审核后 '+after+' 条')}<p>这一棵树的变化补充了校园知识，通用物候仍然保留。下一位访客也能核对记录人和审核人。</p><small>演示数据不会写入手记。结束后可自行提交新观察。</small>`]
 ]
}
function endDemo(){
 leavePano();clearTimeout(timer);playing=false;stage.hidden=true;document.body.classList.remove('demonstrate');changeMonth(beforeDemo||month)
}
function demo(j=0,auto=false){
 clearTimeout(timer)
 if(stage.hidden)beforeDemo=month
 const steps=demoSteps()
 if(j>=steps.length){endDemo();return}
 j=Math.max(0,j);page=j;playing=auto
 const [tag,title,m,spot,body]=steps[j]
 quit();panel.hidden=true;document.body.classList.remove('open','clean')
 document.body.classList.add('demonstrate')
 if(month!==m){month=m;world?.month(m)}
 leavePano();world?.fly(spot,false,false,true);if(j===1||j===6)panoSlide(j===1?4:0)
 stage.hidden=false
 stage.innerHTML=`<div class="stageLogo"><span class="seal">${ic('sprout')}</span>复旦草木志</div>
 <section class="brief"><div class="spread"><div class="tag">0${j+1}　/　${tag}</div><button class="close" onclick="endDemo()" title="退出演示">${ic('x')}</button></div>
 <h2>${title}</h2><div class="demoText">${body}</div>
 <div class="meter"><div style="width:${100*(j+1)/steps.length}%"></div></div>
 <div class="spread"><div class="row"><button class="round" title="上一步" onclick="demo(page-1)">${ic('arrow-left')}</button><small>${j+1} / ${steps.length}</small></div>
 <button class="chip" onclick="demo(page,!playing)">${ic(auto?'pause':'play')}${auto?'暂停':'自动播放'}</button>
 <button class="solid" onclick="demo(page+1)">${j===steps.length-1?'回到校园':'下一步'}${ic('arrow-right')}</button></div></section>
 <div class="location">${ic('map-pin')}${j===1||j===6?(j===1?'光华楼南草坪':'曦园')+'　/　全景来源 · 复旦大学校园景观导览系统':(spot||'邯郸校区')+'　/　'+m+' 月　·　校园意象模型'}</div>`;icons()
 if(auto)timer=setTimeout(()=>demo(page+1,true),11000)
}
window.addEventListener('keydown',e=>{
 if(stage.hidden)return
 if(['ArrowRight','ArrowLeft',' ','Escape'].includes(e.key)){
  e.stopImmediatePropagation();e.preventDefault()
  if(e.key==='Escape')endDemo();else if(e.key===' ')demo(page,!playing);else demo(page+(e.key==='ArrowRight'?1:-1))
 }
},true)

