/* 复旦官网的公开全景小尺寸立方体面，使用独立的 Three.js 浏览器。
   视点属于景区，不能用来推断某一植株的拍摄位置。 */
const POI=[
 [11,'曦园',-70,3,185,'先看水面。荷叶常挺出水面，睡莲的浮叶则有明显的缺口。'],
 [14,'燕园',-151,0,5,'沿池岸看树冠。秋色渐深时，菱形的乌桕叶和掌状的鸡爪槭叶很容易比较。'],
 [8,'思园',-82,1,73,'寻找顶端凹入的叶片。两侧像衣袖一样伸出的裂片，让鹅掌楸得了马褂木这个别名。'],
 [2,'古树名木',-93,3,20,'先看树干斑纹，再找叶形和果序。可用悬铃木练习这种辨识顺序，具体树种以现场铭牌为准。'],
 [3,'光华楼南草坪',-85,39,3,'以光华楼双塔为背景，从草坪走向树下。早春看樱花，深秋可留意银杏叶。'],
 [7,'正大门主席像',-90,7,14,'看花坛里的常绿树。导览资料列有圆柏，可以从它的树冠轮廓和常绿枝叶开始观察。'],
 [10,'望道园',-90,1,15,'同样是粉色春花，垂丝海棠的花梗又长又细，成簇低垂。站远一点更容易看清。'],
 [5,'老校门',-87,8,61,'穿过老校门后留意两侧花坛。图鉴在这里记录了羽毛枫，裂片细长如羽毛。'],
 [1,'复旦源',10,5,104,'从相辉堂周边看校园建筑与植物的搭配。官网景点介绍列有绣球，可留意球形的花序。'],
 [13,'校训墙',-96,7,304,'冬日可以来找蜡梅。淡黄色的花像覆了一层蜡，它和蔷薇科的梅属于不同的科。']
]
const panoSrc=(n,i)=>window.CUBES?.[n]?.[i]||'pano/'+n+'_'+i+'.webp'
const siteLink='https://view.fudan.edu.cn/'
let vista=null,station=-1,panToken=0
function sphere(){
 const T=THREE,gl=new T.WebGLRenderer({antialias:true}),c=gl.domElement,camera=new T.PerspectiveCamera(68,1,.05,15),room=new T.Scene()
 gl.setPixelRatio(Math.min(devicePixelRatio,1.5));$('#real').appendChild(c)
 let yaw=0,pitch=0,drag=null,rate=0,seen=0
 const faces=Array.from({length:6},(_,i)=>{
   const face=new T.Mesh(new T.PlaneGeometry(2.0005,2.0005),new T.MeshBasicMaterial())
   face.rotation.y=i<4?-i*Math.PI/2:0
   if(i>3)face.rotation.x=i===4?Math.PI/2:-Math.PI/2
   face.position.set(0,0,-1).applyEuler(face.rotation)
   room.add(face);return face
 })
 function draw(){
   let a=yaw*Math.PI/180,b=pitch*Math.PI/180
   camera.lookAt(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b))
   gl.render(room,camera)
 }
 function size(){let w=innerWidth,h=innerHeight;camera.aspect=w/h;gl.setSize(w,h);camera.updateProjectionMatrix();draw()}
 addEventListener('resize',size);size()
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];rate=0}
 c.onpointermove=e=>{if(!drag)return;yaw=drag[2]-(e.clientX-drag[0])*camera.fov/innerHeight;pitch=Math.min(85,Math.max(-85,drag[3]+(e.clientY-drag[1])*camera.fov/innerHeight));draw()}
 c.onpointerup=c.onpointercancel=()=>drag=null
 const zoom=d=>{camera.fov=Math.min(90,Math.max(30,camera.fov+d));camera.updateProjectionMatrix();draw()}
 c.onwheel=e=>{e.preventDefault();zoom(e.deltaY*.045)}
 function animate(t){if(!rate)return;if(seen)yaw+=Math.min(t-seen,100)*rate;seen=t;draw();requestAnimationFrame(animate)}
 function rotate(val){if(!rate&&val){seen=0;requestAnimationFrame(animate)}rate=val}
 async function load(p,token,lecture){
  rotate(0)
  const textures=await Promise.allSettled(faces.map((_,i)=>new T.TextureLoader().loadAsync(panoSrc(p[0],i))))
  const maps=textures.filter(t=>t.status==='fulfilled').map(t=>t.value)
  if(maps.length!==faces.length){maps.forEach(m=>m.dispose());throw Error('缺少全景图')}
  if(token!==panToken){maps.forEach(m=>m.dispose());return}
  faces.forEach((f,i)=>{const m=maps[i];m.colorSpace=T.SRGBColorSpace;f.material.map?.dispose();f.material.map=m;f.material.needsUpdate=true})
  yaw=p[2]+(lecture?11:0);pitch=p[3];camera.fov=p[0]===3?88:70;c.hidden=false;size();$('#real').hidden=false
  if(lecture&&!matchMedia("(prefers-reduced-motion: reduce)").matches)rotate(.0009)
 }
 function dispose(){
  rotate(0);removeEventListener('resize',size)
  for(const f of faces){f.geometry.dispose();f.material.map?.dispose();f.material.dispose()}
  c.remove();gl.dispose()
 }
 return {load,rotate,zoom,dispose}
}
function leavePano(){
 panToken++;station=-1;vista?.rotate(0);$('#real').hidden=true;$('#walk').hidden=true;document.body.classList.remove('panoramic','miniView')
}
function panoSlide(i){
 const p=POI[i],token=++panToken
 if(document.body.classList.contains('noGL'))return
 try{vista??=sphere();return vista.load(p,token,true).catch(()=>{if(token===panToken)leavePano()})}catch{leavePano()}
}
function inRoute(i,d){return (i<5?0:5)+((i%5+d+5)%5)}
async function panorama(i=0){
 quit();window.speechSynthesis?.cancel();panel.hidden=true;document.body.classList.remove('open','clean')
 const token=++panToken
 $('#real').hidden=false
 if(vista)$('#real canvas').hidden=true
 station=i
 const p=POI[i],start=i<5?0:5,place=p[1],plant=P(p[4]),matches=DATA.campus.find(o=>o.name===place)
 document.body.classList.add('panoramic');$('#real').style.backgroundImage='url('+panoSrc(p[0],(Math.round(p[2]/90)+4)%4)+')'
 const walk=$('#walk');walk.hidden=false
 walk.innerHTML=`<div class="viewHead"><button onclick="home()">${ic('arrow-left')}三维校园</button><div class="switcher"><button class="${start===0?'on':''}" onclick="panorama(0)">景观游赏</button><button class="${start===5?'on':''}" onclick="panorama(5)">文化导览</button></div><button onclick="qa('${i===0?examples[2]:plant.name+'在哪里看？'}',true)">${ic('messages-square')}问向导</button></div>
 <section class="pCard"><div class="spread"><span class="tag">${ic('map-pin')}邯郸校区　0${i%5+1} / 05</span><button class="round" title="收起讲解" onclick="document.body.classList.toggle('miniView')">${ic('chevrons-down-up')}</button></div>
 <h2>${place}</h2><div class="more"><p>${p[5]}</p>
 <button class="mini" onclick="show(${plant.id})">${thumb(plant)}<span class="flex">${i===3?'辨识示例':'图鉴卡片'}　<b>${plant.name}</b><br><small>${esc(plant.family)}　${esc(plant.genus)}</small></span>${ic('arrow-up-right')}</button>
 ${matches?.list.length?`<p class="muted">官网景点资料　${matches.list.join('、')}</p>`:''}
 <div class="row"><button class="light" onclick="panorama(${inRoute(i,-1)})">上一站</button><button class="solid flex" onclick="panorama(${inRoute(i,1)})">${i%5===4?'回到首站':'下一站'}${ic('arrow-right')}</button></div></div>
 </section>
 <div class="travel">${POI.slice(start,start+5).map(([node,name,pan],k)=>`<button class="${i===start+k?'picked':''}" onclick="panorama(${start+k})"><img src="${panoSrc(node,(Math.round(pan/90)+4)%4)}"><b>${name}</b></button>`).join('')}</div>
 <a class="credit" href="${siteLink}fdqj/cg3/cg3/fudan.html?node=node${p[0]}" target="_blank" rel="noopener">全景影像与路线来源　复旦大学校园景观导览系统 ↗</a>
 <div class="spin"><button onclick="vista?.rotate(.003)" title="自动环视">${ic('rotate-cw')}</button><button title="停止环视" onclick="vista?.rotate(0)">${ic('pause')}</button><button title="放大" onclick="vista?.zoom(-10)">${ic('plus')}</button><button title="缩小" onclick="vista?.zoom(10)">${ic('minus')}</button></div>`
 icons()
 try{if(document.body.classList.contains('noGL'))throw Error();vista??=sphere();await vista.load(p,token,false);if(token===panToken)$("#real canvas").hidden=false}catch(e){if(token===panToken){$('#real').hidden=false;vista?.dispose();vista=null;$('#walk .spin').hidden=true;$('#walk .credit').textContent='静态预览 · 打开复旦官方全景'}}
}
addEventListener('keydown',e=>{
 if(station<0||modal.open)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')panorama(inRoute(station,e.key==='ArrowRight'?1:-1))
})


