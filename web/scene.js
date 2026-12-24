/* 邯郸校区。底图来自复旦大学基本建设处校园地图，校内道路轴线调正约20°，
   以光华楼主楼为原点。图面估读坐标与示意比例仅供模型导览。 */
const campusPlan={
 光华楼:[1390,520,64],光华大道:[951,782,.2],曦园:[1125,1022,.23],燕园:[531,1035,.2],
 相辉堂:[270,638,15],二教:[1088,818,19],逸夫科技楼:[518,585,25],理科图书馆:[800,914,21],
 四教:[661,570,19],一教:[637,807,15],六教:[917,1431,19],综合行政楼:[635,880,18],校史馆:[138,801,16],
 老校门:[398,954,6],南草坪:[1390,694,.1],正大门:[948,1041,4],望道园:[844,1004,1],三教:[1093,913,19],
 子彬院:[403,727,15],科学楼:[951,413,22],恒隆物理楼:[952,573,23],化学楼:[800,679,21],立人生物楼:[1103,685,21]
}
const X=u=>(u-1390)*.5,Z=u=>(u-520)*.5
const landmarks=Object.fromEntries(Object.entries(campusPlan).map(([n,[x,y]])=>[n,[X(x),Z(y)]]))
function campus(){
 const T=THREE,root=document.querySelector('#scene'),v=(x,y,z)=>new T.Vector3(x,y,z),pi=Math.PI,TAU=pi*2,{sin,cos,min,max,sqrt}=Math,clamp=T.MathUtils.clamp
 let seed=27685
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),R=(a=0,b=1)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)]
 let dirty=true,season=4,loaded=0,stopped=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const mobile=matchMedia("(pointer:coarse)").matches||innerWidth<760
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'})
 root.prepend(renderer.domElement);renderer.domElement.addEventListener('webglcontextlost',()=>{stopped=true;document.body.classList.add('noGL');world=staticTour();world.fly(panel.hidden?'':walking)})
 renderer.setPixelRatio(min(devicePixelRatio,mobile?1.26:1.6))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.26,2600)
 const sun=new T.DirectionalLight(0xfff0d7,3.15),hemi=new T.HemisphereLight(0xe5f2ff,0xbfc8c7,1.84)
 scene.add(hemi,sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(mobile?1536:4096,mobile?1536:4096)
 Object.assign(sun.shadow.camera,{near:1,far:1400})
 const lightDir=v(-.72,.93,.84).normalize()
 function shadow(x,z,size){
  sun.target.position.set(x,0,z);sun.position.copy(sun.target.position).addScaledVector(lightDir,700)
  Object.assign(sun.shadow.camera,{left:-size,right:size,bottom:-size,top:size})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=size*.00069;sun.shadow.bias=-.000019
  renderer.shadowMap.needsUpdate=dirty=true
 }
 scene.fog=new T.Fog(0xdcebf0,90,916)
 const tiles={},loader=new T.TextureLoader()
 function tex(id,dist=1){
   if(!tiles[id]){
    const t=loader.load(window.MATERIALS?.[id]||'surfaces/'+id+'.webp',()=>{dirty=true;loaded++})
    t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?2:8;tiles[id]=t
   }
   return tiles[id]
 }
 const env=tex('kloofendal_48d_partly_cloudy_puresky')
 env.mapping=T.EquirectangularReflectionMapping;
 const dome=new T.Mesh(new T.SphereGeometry(1910,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sky:{value:env}},
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 dir;uniform sampler2D sky;void main(){vec3 v=normalize(dir);vec2 uv=vec2(atan(v.z,v.x)*.1591549+.202,asin(v.y)*.31831+.5);vec3 rgb=texture2D(sky,uv).rgb*1.27;gl_FragColor=vec4(mix(vec3(.716,.83,.87),rgb,smoothstep(-.04,.26,v.y)),1.);\n#include <colorspace_fragment>\n}'}));dome.renderOrder=-10;scene.add(dome)
 function draw(w,h,fn){
   let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h)
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 const basic=p=>new T.MeshBasicMaterial(p),mat=p=>new T.MeshLambertMaterial(p)
 const modules={},plain=mat({}),metal=new T.MeshPhongMaterial({shininess:26,specular:0x343539})
 function surface(id,m,extra={}){
  let a=mat({map:tex(id),...extra})
  a.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_INSTANCING\nvec3 sz=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vMapUv=uv*vec2(abs(normal.x)>.6?sz.z:sz.x,abs(normal.y)>.6?sz.z:sz.y)/'+m.toFixed(3)+';\n#endif\n')
  }
  a.customProgramCacheKey=()=>id+m
  return a
 }
 const stone=surface('plastered_wall',6),paver=surface('concrete_pavement',3),rock=surface('rock_wall_08',2),bark=surface('bark_platanus',.85),darkBark=surface('sakura_bark',.72),wood=surface('wood_floor_deck',3),lawn=surface('leafy_grass',5),tarmac=surface('clean_asphalt',4),brick=surface('red_brick',3.4),tile=surface('roof_tiles_14',3),granite=surface('granite_tile_03',3)
 const glass=new T.MeshPhongMaterial({color:0xf0fcff,envMap:env,combine:T.MixOperation,reflectivity:.165,shininess:60,specular:0x49535a})
 const B=new T.BoxGeometry(),plane=new T.PlaneGeometry(),cy=new T.CylinderGeometry(1,1,1,12),cone=new T.CylinderGeometry(.52,1,1,6),ell=new T.SphereGeometry(1,9,7),hip=new T.CylinderGeometry(.48,1,1,4,1,false,pi/4)
 const blocks=[],paths=[],waters=[],groves=[],batches=new Map(),seasonal=[],o=new T.Object3D(),col=new T.Color(),yAxis=v(0,1,0)
 const tmpMat=new T.Matrix4(),tmpQ=new T.Quaternion(),tmpV=v(),tmpS=v()
 // Instancing by material, shape and district. Vegetation is culled in smaller cells.
 let skipTree=false
 function inst(g,m,c,x,y,z,w,h,d,a=0,rx=0,rz=0,group=''){
  if(skipTree)return
  let key=g.id+'/'+m.id+'/'+group
  let batch=batches.get(key)
  if(!batch){batch={g,m,group,mat:[],colors:[]};batches.set(key,batch)}
  if(typeof a==='number'){o.rotation.set(rx,a,rz,'YXZ');a=o.quaternion}
  tmpMat.compose(tmpV.set(x,y,z),a,tmpS.set(w,h,d)).toArray(batch.mat,batch.mat.length)
  col.set(c).toArray(batch.colors,batch.colors.length)
 }
 const ground=[]
 function finish(){
   for(let {g,m,group,mat:ms,colors} of batches.values()){
    let n=ms.length/16,mesh=new T.InstancedMesh(g,m,n)
    mesh.instanceMatrix.array.set(ms);mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3)
    mesh.castShadow=!(m.userData.flat||group==='ground'||group==='far')
    mesh.receiveShadow=!m.userData.flat
    if(group==='ground')ground.push(mesh)
    if(m.userData.leaf){seasonal.push([mesh,mesh.instanceColor.array.slice(),m.userData.leaf]);mesh.renderOrder=2}
    scene.add(mesh)
   }
   batches.clear()
 }
 function box(x,y,z,w,h,d,c,m=plain,a=0,rx=0,rz=0,group=''){inst(B,m,c,x,y,z,w,h,d,a,rx,rz,group)}
 function land(x,z,w,d,y,c,m,a=0){box(x,y-.08,z,w,.16,d,c,m,a,0,0,'ground')}
 function post(x,y,z,r,h,c,m=plain){inst(cy,m,c,x,y,z,r,h,r)}
 function beam(p,q,r,c,m=plain,g=cy,d=r,group=''){
  const len=tmpV.subVectors(q,p).length()
  tmpQ.setFromUnitVectors(yAxis,tmpV.normalize())
  inst(g,m,c,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,r,len,d,tmpQ,0,0,group)
 }
 const ao=basic({map:draw(128,128,g=>{let r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#191309bf');r.addColorStop(.5,'#19130966');r.addColorStop(1,'#19130900');g.fillStyle=r;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,opacity:.78})
 ao.userData.flat=true
 function shade(x,z,w,d,y=.033){inst(plane,ao,0xffffff,x,y,z,w,d,1,0,-pi/2)}
 function sign(txt,w,h,x,y,z,bg='#273933',color='#fff7d2',a=0){
  const mt=basic({map:draw(1024,Math.round(1024*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.font='bold '+H*.72+'px KaiTi,SimSun,serif';g.fillText(txt,W/2,H*.54,W*.94)})})
  inst(plane,mt,0xffffff,x,y,z,w,h,1,a)
 }
 const ivory=0xfff6dc,sand=0xffead2,lead=0x41484b,slate=0x587388,silver=0xaab3b7,cream=0xeee2ce,white=0xfffbf1
// 光华楼主楼。立面按每层窗格、窗槛、竖梃、柱脚、檐口分别构建。
 const panes=[0x3e5263,0x3b546c,0x314659,0x48596c,0x5e6c77,0x334859,0x485d6f]
 function facade(x,z,w,d,base,floors,n,side,step=3.85){
  const wide=side?d:w,t=wide/n
  for(let s of [-1,1]){
   const panel=(u,v,y,a,b,h,color,m=plain)=>side?box(x+s*(w/2+v),y,z+u,b,h,a,color,m):box(x+u,y,z+s*(d/2+v),a,h,b,color,m)
   for(let i=0;i<floors;i++){
    const y=base+i*step
    panel(0,.1,y+.56,wide+.2,.75,1.12,white,stone)
    panel(0,.37,y+1.14,wide+.26,.33,.13,ivory)
    panel(0,.26,y+.07,wide,.24,.11,lead)
    for(let j=0;j<n;j++){
     const u=-wide/2+t*(j+.5)
     panel(u,.065,y+step/2+.55,t-.14,.15,step-1.1,pick(panes),glass)
     panel(u,.17,y+step/2+.55,.066,.11,step-1.1,0x96a4ad)
     if(rnd()<.25)panel(u,.18,y+step-.35,t-.3,.04,R(.24,.65),pick([0x9b9283,0x7c7a76,0xc8c0ab]))
    }
   }
   for(let i=0;i<=n;i++)panel(-wide/2+i*t,.26,base+step*floors/2,.47,.98,step*floors,ivory,stone)
  }
 }
 function crown(x,z,w,y){
  for(let [dy,b,h,c] of [[0,2.1,.68,ivory],[.6,1,.63,lead],[1.1,2,.45,cream],[1.45,.1,.3,lead]])box(x,y+dy,z,w+b,h,w+b,c)
  inst(hip,metal,0x78909e,x,y+5.2,z,(w+1)*.707,7.4,(w+1)*.707)
  box(x,y+8.92,z,w*.5,.55,w*.5,silver,metal)
  box(x,y+10,z,w*.43,1.95,w*.43,0x627989,metal)
  box(x,y+11.1,z,w*.47,.32,w*.47,silver,metal)
  for(let s of [-1,1])for(let i=-6;i<=6;i++){
    const e=w*i/12
    beam(v(x+e,y+1.45,z+s*w/2),v(x+e*.48,y+9,z+s*w*.24),.08,silver)
    beam(v(x+s*w/2,y+1.45,z+e),v(x+s*w*.24,y+9,z+e*.48),.08,silver)
  }
  for(let s of [-1,1])post(x+s*5,y+12,z+3,.13,4,silver)
  post(x,y+15,z,.31,10,0x535f63);post(x,y+20,z,.085,6,silver)
 }
 function shaft(x){
   const w=33.4,d=36.2
   box(x,65,0,w-.12,130,d-.12,0x232f3a)
   for(let side of [0,1]){
     facade(x,0,w,d,23,24,9,side,3.88)
     for(let s of [-1,1]){
      const f=(u,v,y,a,b,h,c,m=stone)=>side?box(x+s*(w/2+v),y,u,b,h,a,c,m):box(x+u,y,s*(d/2+v),a,h,b,c,m)
      let L=(side?d:w)
      for(let i of [-1,1]){
       f(i*(L/2-.54),.53,65,2.15,1.46,130,white)
       f(i*(L/2-1.61),.74,65,.38,1.38,130,cream)
       for(let k=0;k<47;k++)f(i*(L/2-.54),1.265,4+k*2.62,2.14,.02,.048,0xb39e8c,plain)
      }
      for(let [y,h] of [[16,13],[123.22,13.5]]){
       for(let i=-4;i<=4;i++){
        let u=i*L/10
        f(u,.36,y,.98,1.58,h,white)
        f(u,.52,y+h/2-.55,1.19,1.96,.55,sand)
        f(u,.52,y-h/2+.55,1.22,1.83,.64,white)
        for(let j=1;j<4;j++)f(u-j*L/40,-.04,y,.06,.32,h,silver,metal)
       }
       for(let j=-1;j<=1;j++)f(0,-.02,y+j*3.5,L,.22,.08,silver,metal)
      }
     }
   }
   for(let y of [9.36,22.84,116.1,129.65]){
    box(x,y,0,w+3.4,.72,d+3.5,white,stone);box(x,y-.64,0,w+2.85,.46,d+2.85,cream)
   }
   crown(x,0,36,130.2)
 }
 function guanghua(){
  blocks.push([0,0,70,42,0,2],[0,21,88,9,0,2])
  for(let s of [-1,1]){
   shaft(24*s)
   for(let [u,z,w,d,n] of [[56,1,30,26,6],[74,0,21,42,5]]){
    let x=u*s
    blocks.push([x,z,w,d,0,2]);box(x,14,z,w-.15,28,d-.15,lead)
    for(let f of [0,1])facade(x,z,w,d,0,7,f?n+1:n,f,4)
    for(let y of [1,20,28]){
      box(x,y,z,w+1.92,.64,d+1.92,ivory,stone);box(x,y-.52,z,w+1.3,.34,d+1.3,cream)
    }
    box(x,28.4,z,w-.4,.4,d-.4,0x797573)
    box(x,29.7,z-3,12,2.8,8,cream)
    for(let k=-2;k<=2;k++){box(x+k*3,29.3,z+8,2.5,1.6,2.2,silver);post(x+k*3,30.2,z+8,.94,.12,lead)}
    for(let i of [-1,1])for(let j of [-1,1])box(x+i*(w/2-.38),14,z+j*(d/2-.38),1.42,28,1.42,white,stone)
   }
   for(let z of [-19,19]){
    box(23*s,6,z,33,10,1,0x344858,glass)
    for(let k=-14;k<=14;k++)box(23*s+k,6,z+.53,.11,10,.16,silver,metal)
   }
  }
  box(0,35,0,17,70,29,0x334453,glass)
  for(let y=3;y<70;y+=3.86)for(let s of [-1,1])box(0,y,s*14.6,17,.17,.27,0x777f87)
  for(let s of [-1,1])for(let k=-8;k<=8;k++)box(k,35,s*14.58,k%4===0?.54:.07,70,k%4===0?.8:.22,k%4===0?ivory:0x989f9f)
  for(let y of [49,62,69])box(0,y,0,18,1.65,31,ivory,stone)
  box(0,122,0,18,10,23,0x3c535e,glass)
  for(let i=-7;i<=7;i++)box(i,122,11.6,.19,10,.25,cream)
  box(0,127,0,18,1,24,0xd1cbbc)
  land(0,25,183,59,.08,0xfff2e3,paver)
  for(let s of [-1,1])land(s*89,0,18,49,.075,white,granite)
  for(let j=0;j<14;j++)box(0,1.24-j*.084,28+j*.415,83+j,.36+(13-j)*.168,.447,white,paver)
  box(0,1.22,21,84,2.45,14,white,paver)
  for(let s of [-1,1])for(let x of [17,41]){
   beam(v(s*(x+1),.45,33.67),v(s*x,2.72,27.8),.66,cream,stone,B,.48)
  }
  for(let i=-8;i<=8;i++){
   let x=i*4.95
   for(let z of [21.6,26.6]){
    post(x,6.3,z,.64,7.8,white,stone)
    for(let y of [2.72,9.91]){box(x,y,z,1.64,.51,1.67,cream);post(x,y+.26,z,.78,.29,ivory)}
   }
  }
  box(0,10.53,23.9,83,1.08,10,white,stone);box(0,11.14,24,84,.37,10.7,ivory)
  for(let i=-9;i<=9;i++)box(i*4.3,9.75,24,.42,.36,9,cream)
  for(let s of [-1,1]){
   for(let x of [45,75]){
    land(x*s,30,5,12,.18,ivory,granite)
    for(let k=0;k<6;k++)box(x*s,.85-.111*k,27+k*.58,4.96,1.2-.17*k,.69,cream)
   }
  }
  shade(0,27,115,28,.09)
 }
 guanghua()
// 教学楼窗扇、过梁、窗台及坡屋面
 function office(distant){
  const t=draw(1024,1024,g=>{
   g.fillStyle='#283038';g.fillRect(0,0,1024,1024)
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    let x=i*128,y=j*128
    g.fillStyle=pick(['#38516a','#2f455a','#44556b','#5c6c80','#435971'])
    g.fillRect(x+5,y+6,118,116);g.fillStyle=pick(['#b7ae9f','#899298','#aab4b9'])
    if(rnd()<.44)g.fillRect(x+5,y+6,118,R(10,98))
    g.fillStyle='#a9aaa2';for(let k of [0,42,84,124])g.fillRect(x+k,y,4,128)
    g.fillRect(x,y+30,128,5);g.fillRect(x,y,128,5)
    if(distant){g.fillStyle='#c4bdb4';g.fillRect(x,y+83,128,45);g.fillRect(x,y,29,128)}
   }
  })
  t.wrapS=t.wrapT=T.RepeatWrapping
  let m=mat({map:t})
  m.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=uv*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))/vec2(23.,29.);')
  return m
 }
 const officeM=office(false),cityM=office(true)
 function building(u,vv,W,D,f=5,red=false,a=0,type=0){
   const x=X(u),z=Z(vv),w=W/2,d=D/2,H=f*3.7,c=red?0xffd7ba:pick([white,ivory,sand,0xecd9bf])
   blocks.push([x,z,w,d,a,red?1:0,H])
   function part(dx,y,dz,w,h,d,c,m=plain,rx=0){
     box(x+dx*cos(a)+dz*sin(a),y,z+dz*cos(a)-dx*sin(a),w,h,d,c,m,a,rx)
   }
   part(0,H/2,0,w,H,d,c,red?brick:stone)
   for(let s of [-1,1]){
    for(let j=0;j<f;j++){
      let y=2.04+j*3.7
      for(let k of [0,1]){
       const len=k?d:w,dep=k?w:d,A=a+(k?pi/2:0)+(s<0?pi:0)
       inst(plane,officeM,white,x+sin(A)*(dep*.5+.035),y,z+cos(A)*(dep*.5+.035),len-1.4,2.19,1,A)
      }
      part(0,y-1.16,s*d*.5,w+.3,.19,.51,cream)
      if(type===1)part(0,y+1.08,s*d*.5,w+.48,.16,.89,white)
    }
    for(let i=0,n=Math.max(2,Math.round(w/3.5));i<=n;i++)part((w-1.12)*(.5-i/n),H*.5,s*d*.5,red?.91:.54,H,.39,c,red?brick:stone)
    for(let i=0,n=Math.round(d/3.65);i<=n;i++)part(s*w*.5,H*.5,(d-1)*(.5-i/n),.4,H,.8,c,red?brick:stone)
   }
   for(let y of [.45,H-.35,H])part(0,y,0,w+1,.37,d+.94,y===H?white:cream)
   if(red){
     part(0,H+.51,0,w,1.05,d*.75,c,brick)
     const sl=d*.52
     for(let s of [-1,1])part(0,H+sl*.168,s*sl*.5,w+1.18,.36,sl*1.1,0xff8254,tile,s*.32)
     part(0,H+sl*.33,0,w+1.15,.42,.37,0x87392b)
   }else{
    part(0,H+.17,0,w-.7,.11,d-.7,0x817d79)
    part(-w*.22,H+1.1,0,5.3,2.2,4.3,cream)
    for(let i=0;i<min(5,w/6);i++)part(2.2*i-w*.04,H+.78,0,1.8,1.24,2.35,0xb5b4ac)
   }
   if(w>19){
    part(0,1.55,d/2,5,3,.51,lead);part(0,3.42,d/2+.9,7.1,.4,2.55,white)
    for(let s of [-1,1])part(2.9*s,1.63,d/2+1.6,.42,3.26,.48,cream)
    part(0,.15,d/2+1.25,7,.31,3.51,0xb2a393)
   }
   shade(x,z,w*1.63,d*2,.034)
 }
 for(let row of [
 [1095,818,146,27,5,false,0,1],[1163,848,24,46,5],[1093,915,139,29],[1041,876,22,52],
 [800,915,146,28,6],[734,874,21,66,5],[861,874,21,66,5],[800,850,60,23,5],[800,885,24,38,4],
 [660,568,96,32],[520,585,120,56,7,false,.096,1],[632,809,112,20,4,true,.19],[599,778,17,47,4,true,.19],[661,769,17,44,4,true,.19],[628,756,78,14,4,true,.19],
 [635,878,95,23,5,true,.18],[618,943,63,21,4,true,.18],[118,800,48,107,4,true,.18],[141,851,65,24,4,true,.18],
 [268,637,85,33,4,true,.19],[249,569,74,99,3,true,.19],[405,730,96,23,4,true,.16],[400,684,92,20,3,true,.16],[402,709,27,38,3,true,.16],
 [952,573,235,32,6],[950,413,155,26,6],[1135,468,89,64,7],[1140,575,74,27,5],[751,432,98,55,9],
 [536,698,52,24,4,false,.19],[616,692,98,26,5,false,.19],[443,911,65,26,4,true,.19],[521,896,53,34,3,true,.19],[485,952,51,27,2,true,.19],
 [1629,639,121,22,5],[1629,741,121,22,5],[1638,385,121,59,3],[843,358,155,20],[640,360,124,33,7],
 [1096,356,125,28],[467,372,131,23],[533,500,65,27],[361,519,78,26],[164,519,124,31,4,true,.18],
 [1312,390,79,27],[1378,382,70,23],[143,401,118,45],[172,705,29,51,3,true,.18],
 [909,1432,125,30,5],[858,1400,26,53,5],[957,1400,26,50,5],[927,1328,164,30,5],[947,1255,151,36,5],[1096,1231,35,100,6],[1145,1185,81,23,6],[1145,1283,81,23,6],[764,1223,77,64,5],[1317,1193,112,28,6],[1331,1291,130,27,5],[1392,1230,37,62,5],[1726,996,35,64,5]
 ])building(...row)
 for(let u of [800,1103]){
   building(u,683,108,27,6);for(let s of [-1,1])building(u+s*60,683,25,78,6)
 }
 for(let u of [1298,1451,1637])for(let j of [828,907])building(u,j,128,24,5,false,0,1)
 // 大礼堂入口
 for(let i=-3;i<=3;i++)post(-559+i*2.7,4.4,70.7-i*.52,.45,8.8,ivory,stone)
 box(-559,9.1,70.7,20,1.35,2.4,cream,stone,.19);sign('相 輝 堂',5,.96,-558.64,9.1,72.05,'#5b3425','#ffe4a5',.19)
 function gate(){
  let x=X(398),z=Z(954),color=0x362a26
  for(let s of [-1,1]){
   for(let u of [2.24,4.15])for(let p of [-1,1])box(x+s*u,2.7,z+.85*p,.37,5.4,.42,color)
   box(x+s*5.78,2.26,z,2.95,4.52,1.5,white,stone)
   for(let y of [.34,1.05,4.1,4.72])box(x+s*5.78,y,z,3.12,.33,1.8,0xa29d98)
   for(let j=0;j<9;j++)post(x+s*(2.4+j*.19),1.44,z,.035,2.48+.26*sin(j*pi/8),lead)
   for(let y of [.4,2.22])box(x+s*3.15,y,z,1.78,.09,.086,lead)
   box(x+s*5.8,4.91,z,3.3,.26,2.2,lead)
  }
  for(let j=0;j<4;j++)box(x,.06+j*.096,z+2-j*.47,13.9,.15,3,color===0?0:0xaba399)
  for(let y of [4.34,5.48,5.78])box(x,y,z,8.67,.25,2.25,color)
  box(x,4.93,z,8.46,1.26,1.93,0x241e1d)
  sign('學 大 旦 復',4.4,.94,x,4.94,z+1.15,'#221b1b','#e8be78')
  for(let i=-33;i<=33;i++){
   let xx=x+i*.25,up=Math.pow(Math.abs(i)/33,7)
   for(let s of [-1,1]){
    let pt=v(xx,7.1+up*.47,z)
    for(let j=1;j<=6;j++){
     let t=j/6,to=v(xx,6.02+1.08*(1-t)**2+up*(.47+.73*t),z+s*t*(2.46+.59*up))
     beam(pt,to,.299,0x353738,plain,B,.29);beam(pt.clone().add(v(0,.14,0)),to.clone().add(v(0,.14,0)),.082,0x666664)
     pt=to
    }
   }
  }
  box(x,7.44,z,16,.32,.35,lead);blocks.push([x,z,15,4,0,1])
 }
 gate()
 // 校园以外仅作为城市天际线和环境遮挡
 for(let i=0;i<(mobile?360:780);i++){
  let x=R(-1310,760),z=R(-850,1100)
  if(x>-748&&x<221&&z>-142&&z<550)continue
  const w=R(18,60),h=R(11,66),d=R(14,35),c=pick([0xddd4c2,0xb4bbc0,0xd1c7c2,0xd6d2ce,0xd0cfcc])
  box(x,h/2,z,w,h,d,c,plain,0,0,0,'far')
  for(let j=0;j<4;j++){
   let a=j*pi*.5
   inst(plane,cityM,c,x+sin(a)*(w/2+.1),h/2,z+cos(a)*(d/2+.1),j%2?d-1:w-1,h-1,1,a,0,0,'far')
  }
  box(x,h+1,z,w*.65,2,d*.51,c,plain,0,0,0,'far')
 }
// 程序绘制小枝与叶片，分叉的朝向、叶距和受光各自变化。
 function foliage(kind){
   const bloom=kind==='花',willow=kind==='柳'
   const map=draw(512,512,g=>{
    const stroke=(x,y,u,w,r,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.lineWidth=r;g.strokeStyle=c;g.stroke()}
    for(let i=0;i<(willow?19:37);i++){
      const a=i*2.4,len=R(.36,1),cx=willow?R(20,492):256+sin(a)*len*177,cy=willow?R(312,464):239+cos(a)*len*157
      let x=willow?cx+R(-51,51):256+(cx-256)*.28,y=willow?R(0,115):350+(cy-300)*.37
      stroke(x,y,cx,cy,R(1,3),willow?'#8b844f':'#61533b')
      let bright=R(55,85)
      for(let j=0;j<(willow?35:21);j++){
       let f=R(.17,1.12),r=willow?R(7,28):R(5,57),theta=R(0,TAU)
       let px=x+(cx-x)*f+cos(theta)*r,py=y+(cy-y)*f+sin(theta)*r
       g.save();g.translate(px,py);g.rotate(willow?R(-.56,.56):theta)
       let tone=clamp(bright+R(-22,21),32,99)
       if(kind==='枫'){
        g.fillStyle='hsl(10 12% '+tone+'%)'
        g.beginPath()
        for(let n=-3;n<=3;n++){
         const a=n*.69,len=29-3*Math.abs(n),pt=(t,r)=>g.lineTo(sin(t)*r,-cos(t)*r)
         pt(a-.345,6);pt(a-.19,len*.56);pt(a,len);pt(a+.19,len*.56);pt(a+.345,6)
        }
        g.fill()
        for(let n=-3;n<=3;n++)stroke(0,0,sin(n*.69)*17,-cos(n*.69)*17,.8,'#fff1c866')
       }else if(kind==='杉'){
        stroke(0,22,0,-22,1.6,'#87623b')
        g.fillStyle='hsl(35 10% '+tone+'%)'
        for(let n=-4;n<=4;n++)for(let side of [-1,1]){
         g.beginPath();g.ellipse(side*6,4*n,10-Math.abs(n),1.6,-side*.46,0,TAU);g.fill()
        }
       }else if(bloom){
        g.fillStyle='hsl('+R(334,357)+' 85% '+clamp(tone+19,75,99)+'%)'
        for(let k=0;k<5;k++){g.rotate(TAU/5);g.beginPath();g.ellipse(6,0,7,5,0,0,TAU);g.fill()}
        g.fillStyle='#bf585b';g.fillRect(-2,-2,4,4)
       }else{
        const l=willow?R(13,34):R(9,25),b=willow?R(2,5):R(5,13)
        g.fillStyle='hsl(63 20% '+tone+'%)'
        g.beginPath();g.moveTo(0,-l);g.quadraticCurveTo(b*1.95,l*.1,0,l);g.quadraticCurveTo(-b*1.88,0,0,-l);g.fill()
        stroke(0,-l*.85,0,l,.9,'#fdfce768')
       }
       g.restore()
      }
    }
   })
   return map
 }
 const broad=foliage('叶'),pink=foliage('花'),willow=foliage('柳')
 // 额外的叶形纹理使用独立的随机序列，保持原有校园布局。
 const layoutSeed=seed,leafMaps={枫:foliage('枫'),杉:foliage('杉')}
 seed=layoutSeed
 const leaves={},palette={
  '紫':[0xa14b66,0x843c56,0xa14346,0x824742],
  '樟':[0x569348,0x426c39,0x758641,0x53673c],'梧':[0x9ec456,0x648d39,0xd88932,0x9a7349],
  '樱':[0xffe5eb,0x568239,0xd77947,0x936342],'杉':[0x688e4c,0x39653a,0xbc5d28,0x784631],
  '杏':[0xace451,0x789338,0xffcb29,0xc1953e],'柳':[0x99b73d,0x7c9d40,0xb7a143,0xab7e48],
  '枫':[0xb26937,0x799136,0xdf391a,0xaf4517],'丛':[0x759738,0x527834,0x777928,0x656d42]
 }
 for(let k of Object.keys(palette)){
  let m=mat({map:leafMaps[k]||(k==='柳'?willow:k==='樱'?pink:broad),side:T.DoubleSide,alphaTest:.39})
  m.shadowSide=T.DoubleSide;m.userData.leaf=k;m.forceSinglePass=true
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal*.48+mat3(viewMatrix)*vec3(.1,.82,.07));')
  }
  leaves[k]=m
 }
 function tint(m){
   season=m;fallen.color.set(m===10||m===11?0xe99e2c:m<5?0xffe3ec:0x87a543)
   for(let k of Object.keys(leaves)){
    const flower=k==='樱'&&m>=3&&m<=4
    const mt=leaves[k]
    mt.color.set(flower?0xfff4f3:k==='樱'&&m===2?0xffe3d6:palette[k][m===10||m===11?2:m===12||m<=2?3:m<=5?(k==='樱'?1:0):1])
    if(m===12&&k==='枫')mt.color.set(0xff3022)
    if(m===12&&k==='杉')mt.color.set(0xe27633)
    if(k==='樱')mt.map=flower||m===2?pink:broad
    mt.alphaTest=(m===1||m===12)&&!['樟','丛','枫','杉'].includes(k)?.84:.39
   }
   for(let b of summer)b.visible=b.material.userData.months?.includes(m)??(m>=5&&m<=9)
   renderer.shadowMap.needsUpdate=dirty=true
 }
 function tuft(x,y,z,w,h,kind,lum,a=R(0,TAU),rx=R(-.81,.65),rz=R(-.64,.64),cell=''){
  let q=clamp(lum,.28,1.32);col.setRGB(q*R(.92,1.09),q,q*R(.86,1.1))
  inst(plane,leaves[kind],col,x,y,z,w,h,1,a,rx,rz,cell)
 }
 const specimens=[]
 // 图书馆近景水杉的轮生枝沿主干逐层收窄，叶片贴着枝条排列。
 function redwood(x,z,h,code,c){
  beam(v(x,0,z),v(x,h*.65,z),h*.019,c,bark,cone,h*.019,code)
  beam(v(x,h*.65,z),v(x,h*.99,z),h*.010,c,bark,cone,h*.010,code)
  for(let level=0;level<19;level++){
   const t=level/19,y=h*(.18+.81*t),radius=h*(.205-.188*t)*R(.87,1.09)
   for(let j=0;j<7;j++){
    const a=level*2.4+j*TAU/7,l=radius*R(.76,1.14)
    const tip=v(x+sin(a)*l,y+l*(t*.54+R(-.10,.13)),z+cos(a)*l)
    beam(v(x,y,z),tip,l*.023,c,bark,cone,l*.023,code)
    for(let i=0;i<3;i++){
     const q=tip.clone().lerp(v(x,y,z),.25*i),w=h*.046+l*.46
     tuft(q.x,q.y+w*.13,q.z,w,w*.69,'杉',R(.72,1.12)+t*.19,a+R(-.6,.6),R(-1.28,-.3),R(-.64,.64),code)
    }
   }
  }
  shade(x,z,h*.45,h*.38,.035)
 }
 function tree(x,z,h,k='樟',quality=1,accent=null,detail=false){
  if(paths.some(([a,b,c,d,w,k])=>{
    if(k!==1)return false
    let t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
    return Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t)<w/2+.3
  }))return
  let isShrub=k==='丛',isPine=k==='杉',isWillow=k==='柳',isCherry=k==='樱'
  const code=Math.floor(x/120)+','+Math.floor(z/120),width=h*(isShrub?.84:isPine?.15:isCherry?.57:isWillow?.46:.397)*R(.86,1.13)
  const trunk=h*(isShrub?.2:isPine?.84:isCherry?.36:.47),size=h*(isShrub?.032:isCherry?.029:.021)
  const barkM=isCherry?darkBark:bark,c=pick([0xf1eadd,0xb3ada4,0xa9947e,0xb8a999])
  skipTree=blocks.some(([a,b,w,d,t])=>Math.abs((x-a)*cos(t)-(z-b)*sin(t))<w*.5+1.4&&Math.abs((z-b)*cos(t)+(x-a)*sin(t))<d*.5+1.4)
  let top=v(x+R(-.48,.48)*size*4,trunk,z+R(-1,1)*size)
  if(!skipTree&&!isShrub&&quality)specimens.push([x,z,h,k])
  if(!skipTree&&!isShrub&&quality)groves.push([x,z,width*.86])
  if(detail&&isPine&&!skipTree)return redwood(x,z,h,code,c)
  if(!isShrub){
   let p=v(x,0,z),mid=top.clone().lerp(p,.54);mid.x+=size*.49
   beam(p,mid,size*1.34,c,barkM,cone,size*1.34,code);beam(mid,top,size,c,barkM,cone,size,code)
   if(quality>1)for(let j=0;j<5;j++)beam(v(x,.85,z),v(x+cos(j*2)*size*3,.05,z+sin(j*2)*size*3),size*.82,c,barkM,cone,size*.82,code)
   if(quality)shade(x,z,width*2.1,width*1.73,.035)
  }
  let light=R(.73,1.17),n=isShrub?6:isPine?14:quality===2?13:quality===1?8:5
  let offset=R(0,TAU)
  for(let j=0;j<n;j++){
   let t=(j+rnd())/n,a=offset+2.4*j,l=width*(isPine?1-t*.83:sqrt(1-t*t))*R(.63,1.06)
   let b=v(x+sin(a)*l,h*(isShrub?.27+t*.46:isPine?.25+t*.71:.54+t*.39)+h*R(-.065,.06),z+cos(a)*l)
   let p=top.clone().lerp(v(x,0,z),isPine?1-t*.82-.18:R(.02,.28)),q=p.clone().lerp(b,R(.38,.65))
   q.y-=l*.14;q.x+=size*R(-2,2)
   if(!isShrub&&!isPine&&quality){
    beam(p,q,size*.68,c,barkM,cone,size*.68,code);beam(q,b,size*.39,c,barkM,cone,size*.39,code)
   }
   let w=isPine?width*(1.59-t*.73):isShrub?width*1.28:width*(quality>1?.86:quality?1.41:1.87)
   let cnt=isShrub?2:isPine?3:quality>1?7:quality?4:3
   for(let i=0;i<cnt;i++){
    const ang=a+i*2.4,s=i===0?0:R(.15,.49)*w,dx=cos(ang)*s,dz=sin(ang)*s,y=b.y+w*R(-.23,.17)
    let br=(.59+t*.53+max(0,y-b.y)/w)*light*R(.78,1.23)
    if(quality>1&&!isPine&&!isShrub&&i%2===1)beam(q,v(b.x+dx,y,b.z+dz),size*.17,c,barkM,cone,size*.17,code)
    if(accent&&i%2===0){
     const r=min(.13,h*.027)
     for(let n=0;n<6;n++){
      const angle=TAU*n/5,mid=n===5
      inst(ell,accent,mid?0xffcf73:0xffffff,b.x+dx+r*cos(angle)*(mid?0:1),y+r*sin(angle)*(mid?0:1),b.z+dz,mid?r*.44:r*.86,r*.84,r*.66,ang)
     }
    }
    if(isWillow){
     let len=R(.25,.54)*h
     tuft(b.x+dx,b.y-len*.38,b.z+dz,w*.53,len,k,br,ang,.04,R(-.21,.21),code)
     if(i%2)continue
    }
    tuft(b.x+dx,y,b.z+dz,w*R(.85,1.27),w*(isPine?1.19:.89),isWillow?'梧':k,br,ang,i%3===2?-1.28:R(-.75,.62),R(-.83,.83),code)
   }
  }
  skipTree=false
 }
 function row(u,v0,u2,v1,n,h,k,detail=1,j=.8){
  for(let i=0;i<n;i++){
   let t=i/max(1,n-1),x=X(u+(u2-u)*t)+R(-j,j),z=Z(v0+(v1-v0)*t)+R(-j,j)
   tree(x,z,h*R(.85,1.15),Array.isArray(k)?pick(k):k,detail)
  }
 }
// 道路与步道。导航图直接读取模型中的道路端点。
 land(-150,40,3400,3200,.005,0xb6ec93,lawn)
 function road(u,j,U,J,w,main=0){
  let x=X(u),z=Z(j),dx=(U-u)*.5,dz=(J-j)*.5,a=Math.atan2(dx,dz),l=Math.hypot(dx,dz)
  paths.push([x,z,x+dx,z+dz,w,main])
  function strip(r,b,h,c,m){land(x+dx/2+cos(a)*r,z+dz/2-sin(a)*r,b,l+.15,h,c,m,a)}
  strip(0,w,main?.062:.052,main?0xe4e2df:0xfffaf4,main?tarmac:paver)
  if(main){
   for(let s of [-1,1]){
    strip((w/2+1.3)*s,2.52,.147,0xf4f0df,paver)
    strip(w*s/2,.23,.176,white,stone)
    strip((w/2-.42)*s,.095,.069,white,plain)
   }
   if(w>12)for(let i=3;i<l-2;i+=5)land(x+sin(a)*i,z+cos(a)*i,.12,2.8,.075,0xffdf9d,plain,a)
  }
 }
 for(let r of [
 [195,676,591,609,6,1],[591,609,1713,615,7,1],[749,781,1713,786,7,1],[709,952,1722,953,7,1],
 [317,911,709,835,5,1],[302,557,398,954,5,1],[398,954,406,1059,5,1],[428,518,519,936,4,1],[456,749,739,696,3.4],[382,958,714,918,3],
 [31,1064,1782,1110,22,1],[27,343,1554,297,6,1],[32,249,1596,228,14,1],[1751,302,1812,1065,6,1],[1703,230,1750,302,6,1],
 [1195,316,1196,1075,6,1],[1196,1110,1227,1499,7,1],[1542,597,1541,953,5,1],[1710,442,1713,953,6,1],[826,348,820,607,5,1],[832,441,1200,426,3],
 [573,528,1277,532,4],[1082,536,1073,429,3],[571,546,535,331,4],[721,611,720,348,3],[720,613,710,836,4],[710,836,711,952,4],
 [614,1074,670,1460,7,1],[1008,618,1005,954,6,1],[898,616,896,953,6,1],[712,952,616,969,3],[948,951,948,1091,6],
 [1540,682,1714,682,3],[938,1060,940,965,4],[957,1060,957,965,4],[911,1041,981,1041,4],[897,874,1004,874,3],
 [948,810,948,952,4],[722,782,744,781,4],[357,833,461,811,2],[325,744,465,722,2],
 [1299,597,1298,785,3.6],[1477,596,1477,784,3.6],[1299,763,1477,763,4],[1260,535,1256,630,3],[1518,554,1518,614,3],
 [1119,950,1111,980,2],[1111,980,1162,984,2],[1162,984,1171,1050,2],[1110,980,1053,1010,2],[1156,1049,1122,1062,2],[1121,1062,1072,1061,2],
 [684,1190,1223,1130,6,1],[1043,1133,1051,1472,6,1],[819,1162,825,1460,5,1],[684,1367,1465,1351,6,1],[1046,1300,830,1299,3],[832,1210,1046,1199,3],
 [768,955,888,1044,2],[948,980,746,1037,2],[901,969,763,978,2],[391,976,535,981,2.6],
 [391,977,444,1057,2],[454,1054,594,1052,2],[490,978,465,1023,2],[594,1054,571,936,2],
 [237,609,250,495,2],[103,495,668,482,2],[166,481,201,936,3],[1095,835,1095,902,2.8],[725,819,879,820,2]
 ])road(...r)

 for(let [x,z,xx,zz,w,k] of paths){
   if(k!==1)continue
   for(let [a,b,c,d,j,t] of paths){
    if(t!==1||Math.abs(x-xx)>Math.abs(z-zz)||Math.abs(a-c)<Math.abs(b-d))continue
    let dx=xx-x,dz=zz-z,sx=c-a,sz=d-b
    let det=dx*sz-dz*sx,p=((a-x)*sz-(b-z)*sx)/det,q=((a-x)*dz-(b-z)*dx)/det
    if(p<-.012||p>1.012||q<-.012||q>1.012)continue
    land(x+dx*p,z+dz*p,w+5.4,j+5.4,.183,0xe4e2df,tarmac,Math.atan2(dx,dz))
   }
 }
 function bench(x,z,a){
  for(let i=0;i<6;i++)box(x,.47,z+(i-2.5)*.095,2.14,.065,.084,0xb6784d)
  for(let i=0;i<3;i++)box(x,.65+i*.13,z-.27,2.14,.115,.078,0xc1895a)
  for(let s of [-1,1]){box(x+s*.81,.26,z,.087,.52,.48,lead);box(x+s*.81,.67,z-.32,.075,.53,.075,lead)}
 }
 function lamp(x,z){
   post(x,1.85,z,.064,3.7,0x343c3c);post(x,.4,z,.117,.8,lead)
   post(x,3.82,z,.18,.5,0xfff9d7);post(x,4.13,z,.26,.14,lead);post(x,3.55,z,.2,.09,lead)
 }
 for(let k=0;k<26;k++){
   let x=X(753)+17*k
   lamp(x,Z(770.5)+k*.092);lamp(x,Z(628))
   if(k%2===0)bench(x,Z(767)+k*.092)
 }
 for(let s of [-1,1]){
  for(let i=0;i<6;i++){bench(s*47,59+i*11);lamp(s*49,57+i*11)}
  for(let j=0;j<7;j++)land(s*18+j*.74,131,.41,6.54,.081,0xe3e1d6,plain)
 }
 for(let y of [646,776,947])for(let u of [897,1005,1197]){
  for(let i=-3;i<=3;i++)land(X(u)+i*.72,Z(y)+8,.38,3.5,.094,0xf5f1e9,plain)
 }
 // 宿舍南侧本部篮排球场，东侧排球、西侧篮球
 land(-5,250,115,44,.057,0xbd8b76,paver)
 const ring=new T.TorusGeometry(.225,.023,6,24),court=new T.TorusGeometry(1,.014,6,48)
 for(let i=0;i<6;i++){
  let x=-52+18.6*i,bb=i<4,l=bb?14:9,half=bb?7.5:4.5
  land(x,250,17.9,34,.085,bb?0x48736d:0x994636,plain)
  for(let s of [-1,1]){
   land(x+s*half,250,.093,l*2,.105,white,plain)
   land(x,250+s*l,half*2,.093,.105,white,plain)
   if(bb){
    land(x,250+s*11.1,4.9,5.76,.091,0xae5f4a,plain)
    for(let j of [-1,1])land(x+j*2.45,250+s*11.1,.1,5.76,.105,white,plain)
    land(x,250+s*8.2,4.9,.1,.105,white,plain)
    inst(court,plain,white,x,.113,250+s*8.2,1.8,1.8,1,0,pi/2)
    post(x,1.86,250+s*14.73,.102,3.72,0x245849)
    box(x,3.31,250+s*14,.1,.14,2,0x245849)
    box(x,3.6,250+s*12.85,1.8,1.08,.08,0xedf2ee)
    inst(ring,metal,0xe04924,x,3.14,250+s*12.54,1,1,1,0,pi/2)
    for(let j=0;j<8;j++)post(x+.2*cos(j*pi/4),2.96,250+s*12.54+.2*sin(j*pi/4),.012,.36,white)
   }else{
    land(x,250+s*3,9,.09,.105,white,plain)
    post(x+s*5,1.32,250,.076,2.64,lead)
   }
  }
  land(x,250,half*2,.09,.107,white,plain)
  if(bb)inst(court,plain,white,x,.111,250,1.8,1.8,1,0,pi/2)
  else for(let j=0;j<10;j++)box(x,2.5-.12*j,250,10,.031,.015,j?lead:white)
 }
 // 根据校图补入曦园与球场之间的学生活动中心、叶耀珍楼。
 {
  const rng=seed
  building(1238,1036,41,24,4,true)
  post(-76,6.4,239,9.6,12.8,0xc3ad9e,stone)
  blocks.push([-76,239,19,19,0,0,12.8])
  for(let j=0;j<3;j++){
   post(-76,3.2+j*4,239,9.68,2.2,slate,glass)
   post(-76,4.4+j*4,239,10,.32,cream)
  }
  for(let j=0;j<24;j++)post(-76+cos(j*pi/12)*9.6,6.43,239+sin(j*pi/12)*9.6,.18,12.86,white)
  seed=rng
 }
 for(let i=0;i<22;i++)post(-69+i*5.9,2.34,272,.062,4.68,lead)
 for(let j=1;j<8;j++)box(-7,.61*j,272,124,.029,.04,lead)
 // 校门及校训墙
 for(let s of [-1,1]){
   box(-221+s*15,2.25,262,16,4.5,3,ivory,stone)
   box(-221+s*15,4.75,262,17,.63,4.44,white)
   box(-221+s*7,2.8,262,1,5.6,4,cream)
 }
 sign('复 旦 大 学',11,2.1,-236,2.68,263.51,'#ded6ce','#7a2326')
 box(X(754),1.18,Z(773),13,2.36,.81,0x743b32);sign('博学而笃志　切问而近思',12,1.42,X(754),1.31,Z(773)+.42,'#743b32')
 // 乔木层、花带与地被
 for(let s of [-1,1]){
  const dx=s>0?8:0
  row(1386+s*96,647,1386+s*96,754,9,7.6,'樱',2)
  row(1386+s*118,637,1386+s*118,766,8,12.4,['梧','樟'],1)
  row(1386+s*138,643,1386+s*138,761,8,19,'杉')
  row(1390+s*98,641,1390+s*98,754,29,1.41,'丛')
  row(1390+s*55,608,1390+s*159,606,8,6.7,'樱',2)
  row(1385+s*103,771,1385+s*143,772,4,8,'枫',2)
  row(951+s*42,636,951+s*42,767,8,17.9,'杉')
  row(951+s*42,799,951+s*42,939,9,16,'杉')
  for(let [u,U] of [[764,879],[1021,1172],[1214,1527],[1562,1702]]){
   let z=781+s*14+(u-730)*.005
   row(u,z,U,z,Math.ceil((U-u)/15),13,'杏',2)
   row(u,z+5*s,U,z+5*s,Math.ceil((U-u)/5),1.45,'丛')
  }
  row(718,964-24*dx/8,1176,964-24*dx/8,28,13.6,['樟','梧'])
  if(s===1)row(1208,805,1208,939,10,15,'梧')
  row(128,1090+s*38,593,1101+s*38,27,13,['樟','梧'],0)
 }
 for(let [u,z,U,J,n,h,k,q] of [
 [415,976,437,1042,6,11,'梧',2],[326,660,377,923,19,12,'杉',2],[282,670,338,936,17,11,'樟',2],
 [445,619,568,598,9,7,'樱',2],[504,650,657,624,12,14,'梧'],[734,628,1180,632,26,12,'樟'],
 [606,594,1180,594,27,12,'梧'],[937,890,938,932,4,9,'樱'],[962,890,964,936,4,9,'樱'],
 [1206,540,1206,760,14,15,'梧'],[1184,560,1183,932,26,15,'杉'],[1232,887,1525,887,16,11,'梧'],
 [724,807,876,808,9,10,'樱'],[708,536,706,764,14,11,'樟'],[1044,896,1159,893,8,8,'樱'],
 [818,965,771,1017,6,9,'樱'],[743,991,900,1014,11,10,'樟'],[987,1036,1058,1041,6,8,'樱'],
 [1019,628,1018,768,9,13,'梧'],[876,628,875,768,8,14,'梧'],[508,839,693,802,13,12,'杉'],
 [1250,967,1677,966,25,14,'杉'],[1210,1060,1638,1074,24,12,'樟'],[1555,610,1555,933,20,14,'杉'],
 [605,1220,608,1448,15,12,'樟'],[851,1459,982,1459,9,9,'樱'],[1233,481,1217,340,9,13,'樟'],
 [87,326,1647,282,86,16,'梧',0],[52,246,1623,229,84,14,'樟',0],[103,456,536,439,22,16,'樟',0],
 [218,1134,1693,1181,73,15,'梧',0],[692,1215,1142,1173,24,10,'樟',0]
 ])row(u,z,U,J,n,h,k,q)
 // 远处林带
 for(let i=0;i<(mobile?340:870);i++){
  let x=R(-797,234),z=R(-173,551)
  if(x>-675&&x<177&&z>-139&&z<293)continue
  tree(x,z,R(10,24),pick(['樟','梧','杉']),0)
 }
// 水面在同一标高，近景共用一次镜像渲染
 const mirror=new T.WebGLRenderTarget(mobile?512:1024,mobile?320:640),refcam=cam.clone(),summer=[],pools=[]
 const water=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{pic:{value:mirror.texture},time:{value:0},live:{value:0}},
 vertexShader:'varying vec4 screen; varying vec3 wp;void main(){wp=position; screen=projectionMatrix*viewMatrix*vec4(position,1.);gl_Position=screen;}',
 fragmentShader:'varying vec4 screen;varying vec3 wp;uniform sampler2D pic;uniform float time;uniform float live;void main(){vec2 uv=screen.xy/screen.w*.5+.5;float x=wp.x,z=wp.z;float r=sin(31.*z+sin(6.*x-time)+time*1.7)+.65*sin(16.*z+sin(2.*x+time*1.4))+.65*sin(11.*x+z*57.+time);vec2 q=vec2(uv.x,1.-uv.y)+vec2(.002,.006)*r;vec3 refl=texture2D(pic,q).rgb;float f=clamp(1.-normalize(cameraPosition-wp).y,0.,1.);vec3 rgb=mix(vec3(.052,.139,.113)+vec3(.009)*r,refl,(.28+.53*f)*live);gl_FragColor=vec4(rgb+vec3(.09)*smoothstep(2.12,2.3,r),1.);\n#include <colorspace_fragment>\n}'})
 const rocks=[]
 for(let k=0;k<7;k++){
  let g=new T.DodecahedronGeometry(1,1),p=g.attributes.position
  for(let j=0;j<p.count;j++){
   let x=p.getX(j),y=p.getY(j),z=p.getZ(j),s=1+.22*sin(x*9+y*3+k)*cos(z*7-k)
   p.setXYZ(j,x*s,y*s,z*s)
  }
  g.computeVertexNormals();rocks.push(g)
 }
 function pool(outline,isXi){
  let line=new T.CatmullRomCurve3(outline.map(([a,b])=>v(X(a),.17,Z(b))),true)
  const pts=line.getSpacedPoints(240).slice(0,-1),geom=new T.BufferGeometry().setFromPoints(pts)
  geom.setIndex(T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(p.x,p.z)),[]).flat())
  let mesh=new T.Mesh(geom,water);scene.add(mesh);pools.push(mesh);waters.push(pts)
  for(let p of pts){
   let s=R(.18,.63),h=isXi?s*.68:s*R(.73,1.85)
   inst(pick(rocks),plain,pick([0x827869,0x796c57,0x4f5241,0x606051,0xa99988]),p.x,.13,p.z,s*1.26,h,s,R(0,6),.13,.16)
   if(rnd()<.29){
    for(let i=0;i<16;i++)tuft(p.x+R(-.5,.5),h*.7+.36,p.z+R(-.5,.5),.34,R(.3,.77),'丛',R(.6,1.13))
   }
  }
 }
 pool([[1085,1031],[1099,1027],[1108,1007],[1119,1005],[1128,995],[1141,1005],[1143,1021],[1134,1034],[1119,1033],[1104,1051],[1092,1054],[1083,1046]],true)
 pool([[474,1027],[487,1020],[506,1028],[531,1024],[541,1007],[540,991],[532,979],[526,948],[544,941],[558,954],[550,976],[562,990],[554,1017],[568,1038],[558,1049],[543,1039],[525,1036],[505,1035],[489,1038]],false)
 function bridge(x,z,n,a=0){
  const c=0x5e3728
  function pt(u,y,w){return v(x+u*cos(a)+w*sin(a),y,z+w*cos(a)-u*sin(a))}
  function block(u,y,w,b,h,d,c){let p=pt(u,y,w);box(p.x,p.y,p.z,b,h,d,0xaea7af,wood,a)}
  const l=n*1.36
  paths.push([pt(0,0,-l/2).x,pt(0,0,-l/2).z,pt(0,0,l/2).x,pt(0,0,l/2).z,2.6,2])
  for(let i=0;i<6*n;i++)block(0,.49,(i+.5)*1.36/6-l/2,2.48,.16,.217,pick([0x996a4a,0x865539,0x83513c,0x7a5039]))
  for(let s of [-1,1]){
   let u=s*1.11
   block(u,1.47,0,.127,.129,l,c);block(u,.698,0,.115,.123,l,c);block(u,.32,0,.24,.21,l,c)
   for(let j=0;j<=n;j++){
    let w=j*1.36-l/2
    block(u,.885,w,.155,1.48,.155,c);block(u,1.639,w,.186,.064,.187,0x715143)
    if(j<n)for(let k of [0,1])beam(pt(u,.75,w+1.36*k),pt(u,1.43,w+1.36*(1-k)),.092,c,plain,B,.096)
   }
  }
 }
 bridge(-134.3,249.65,12,.27)
 // 曦园白色亭廊
 const px=-134,pz=238
 for(let s of [-1,1]){
  box(px+s*3,1.63,pz,.37,3.26,4.68,white,stone)
  box(px+s*5.25,1.22,pz-2,4.55,2.44,.31,white,stone)
  box(px+s*3.72,.51,pz-1,1.57,.2,1.12,cream)
 }
 box(px,3.49,pz,7.45,.44,5.66,white,stone);box(px,3.78,pz,7.65,.16,5.82,0x98816b)
 land(px,pz,7,5,.25,white,paver);blocks.push([px,pz,7.6,5.8,0,0])
 // 荷叶和花瓣是独立的三维网格
 const leafDisk=new T.CircleGeometry(1,17,.18,TAU-.32),lp=leafDisk.attributes.position
 for(let i=1;i<lp.count;i++)lp.setZ(i,R(.08,.31))
 leafDisk.computeVertexNormals()
 const lily=mat({side:T.DoubleSide}),lotus=mat({side:T.DoubleSide})
 for(let j=0;j<520;j++){
  let x=R(-142,-125),z=R(243,256)
  if(((x+132)/8)**2+((z-249)/6.1)**2>1||Math.abs(x+134.3-(z-249.65)*.27)<1.82)continue
  let h=R(.22,.96),w=R(.19,.51)
  post(x,h*.5,z,.017,h,0x576d2c,lily)
  inst(leafDisk,lily,pick([0x769842,0x91af45,0x628540,0x488045]),x,h,z,w,w,w,R(0,TAU),-pi/2+R(-.44,.44))
  if(rnd()<.103){
   post(x,h+.21,z,.014,.42,0x759935,lily)
   for(let k=0;k<15;k++){
    let a=k*2.4,l=k*.006
    inst(ell,lotus,k<7?0xffc6cf:0xe9769d,x+l*sin(a),h+.39,z+l*cos(a),.049,.144,.028,a,.15+k*.077)
   }
  }
 }
 for(let [u,j,h,k] of [[1105,990,11,'柳'],[1141,994,11,'柳'],[1151,1022,12,'樟'],[1100,1009,10,'樱'],[1116,1049,9,'柳'],[1072,1034,12,'樟'],[1086,1056,10,'樱'],[1130,1050,7,'枫'],[513,1009,14,'梧'],[529,990,12,'枫'],[546,1053,11,'柳'],[571,1014,16,'樟'],[510,1048,10,'枫'],[491,1047,14,'樟'],[562,977,13,'梧'],[519,1019,8,'枫'],[532,1050,15,'樟'],[449,1012,13,'樟'],[476,1012,14,'梧']])tree(X(u),Z(j),h,k,2)
 for(let [u,z,U,J,n,h,k] of [[1065,972,1169,967,11,18,'杉'],[1179,979,1184,1050,7,12,'樟'],[1089,981,1047,1034,6,8,'樱'],[418,990,462,994,6,12,'樟'],[415,1049,498,1053,9,14,'杉'],[493,996,511,994,4,8,'樱'],[577,983,580,1048,6,16,'杉'],[494,1015,526,1017,9,1.75,'丛'],[1084,1002,1104,989,7,2,'丛'],[1096,1059,1169,1043,12,1.7,'丛']])row(u,z,U,J,n,h,k,2)
 // 近岸小径、栏杆、坐凳
 for(let i=0;i<=11;i++){
  let a=i*.18-.88,x=-410+4.4*cos(a),z=255+sin(a)*5.7
  post(x,.45,z,.085,.86,0x504033)
  if(i<11)beam(v(x,.87,z),v(-410+4.4*cos(a+.18),.87,255+sin(a+.18)*5.7),.066,0x453229)
 }
 bench(-406,258);bench(-431,240);bench(-125,262)
// 校园近景细部
 const tyre=new T.TorusGeometry(.32,.023,6,22),wheel=new T.TorusGeometry(.293,.009,5,18)
 function bicycle(x,z,a){
  let coat=pick([0x307b99,0x23788b,0x238491,0x303c3e,0xeaa82a]),grey=0x364249
  const pt=(u,y,w=0)=>v(x+cos(a)*u+sin(a)*w,y,z-sin(a)*u+cos(a)*w)
  const edge=(a,b,c,r=.018)=>beam(pt(...a),pt(...b),r,c,metal)
  for(let u of [-.51,.51]){
   let p=pt(u,.49)
   inst(tyre,plain,0x292624,p.x,p.y,p.z,1,1,1,a);inst(wheel,metal,silver,p.x,p.y,p.z,1,1,1,a)
   for(let i=0;i<6;i++)edge([u,.49],[u+cos(i*1.0472)*.29,.49+sin(i*1.0472)*.29],silver,.005)
   edge([u,.49],[0,.46],coat)
  }
  edge([-.51,.49],[-.14,.94],coat)
  edge([-.14,.94],[0,.46],grey,.025)
  edge([.38,.88],[0,.46],coat,.034)
  edge([.39,.77],[-.08,.65],coat)
  edge([.51,.49],[.36,1.15],coat,.021)
  edge([.36,1.15,-.23],[.36,1.15,.23],grey)
  let p=pt(-.14,.99)
  box(p.x,.99,p.z,.24,.08,.15,grey,plain,a)
  shade(x,z,2,.77,.18)
 }
 for(let [u,z] of [[1280,758],[1328,801],[1104,801],[1057,805],[886,727],[1412,800],[1048,903],[1272,577],[1174,608],[639,597],[774,943]]){
  for(let i=0;i<8;i++)if(rnd()>.14)bicycle(X(u)+i*.82,Z(z)+R(-.12,.12),R(1.05,1.45))
 }
 // 旧校门侧墙、花坛、檐下梁枋
 for(let s of [-1,1]){
  let x=-496+s*11.5
  box(x,1.36,217,9.2,2.72,.39,white,stone)
  box(x,2.78,217,9.6,.29,.86,lead)
  for(let y of [.4,2.45])box(x,y,217,9.3,.22,.58,0xb5ae9a)
  tree(x,218.9,12,'樟',2)
  box(x,.26,219.6,10.2,.52,1.33,0x947771,rock)
  for(let i=0;i<13;i++)tree(x+i*.73-4.5,219.5,1.15,'丛')
  for(let i=0;i<4;i++)box(-496+s*(1.95+i*.6),5.34,217,.29,.31,3.63,0x302829)
 }
 // 近处的花带、路缘小草与落叶
 const turfMap=draw(256,128,g=>{
  for(let j=0;j<280;j++){
    const x=R(12,244),y=R(6,108),s=R(-25,25)
    g.fillStyle='hsl('+R(63,94)+' 43% '+R(34,73)+'%)'
    g.beginPath();g.moveTo(x,128);g.lineTo(x+s,y);g.lineTo(x+R(1,6),128);g.fill()
  }
 })
 const blades=mat({map:turfMap,side:T.DoubleSide,alphaTest:.41});blades.userData.flat=true
 function turf(x,z,w,d,n){
  for(let i=0;i<n;i++){
   let X=x+R(-w/2,w/2),Z=z+R(-d/2,d/2),h=R(.11,.34)
   inst(plane,blades,0xdbefb6,X,h*.47,Z,R(.46,1.18),h,1,R(0,pi),-.14,0,'G'+Math.floor(x/100))
  }
 }
 for(let s of [-1,1]){
  turf(s*39,85,5.4,55,1400);turf(s*51,87,4.15,54,1080)
  turf(-73,132+s*7.8,165,2.7,2500);turf(-152,154+s*6,38,2,600)
  turf(-134+s*13,248,3,17,710);turf(-421,255+s*5.5,25,4,1100)
 }
 turf(-130,240,19,3,550);turf(-488,221,2.3,6,220)
 const fallen=mat({side:T.DoubleSide}),petal=new T.CircleGeometry(1,5)
 for(let i=0;i<4300;i++){
  const av=i%2===0,side=pick([-1,1])
  let x=av?R(-169,6):side*R(38,49),z=av?131.9+side*R(1.4,5.86):R(60,118)
  let y=av?Math.abs(z-131.9)>3.65?.183:.091:Math.abs(x)>44?.14:.044
  let w=R(.031,.094)
  inst(petal,fallen,0xf0dcb2,x,y,z,w,w*.51,w,R(0,TAU),-1.4)
 }
 function hedge(x,z,n,dx,dz,flowers){
  for(let i=0;i<n;i++){
   let a=x+dx*i,b=z+dz*i
   tree(a,b,R(.77,1.26),'丛')
   if(flowers)for(let j=0;j<4;j++)tuft(a+R(-.4,.4),R(.86,1.19),b+R(-.4,.4),.53,.29,'樱',R(.9,1.22))
  }
 }
 for(let s of [-1,1]){
  hedge(s*7,39,25,s*1.14,0,true)
  hedge(s*10-152,159,12,s,0,true)
  hedge(s*6-134,239,6,s,0,false)
  hedge(s*8-221,264.6,10,s,0,true)
  hedge(s*5-378,152,19,s,-s*.18,true)
  hedge(s*7-437,51,19,s,0,true)
  hedge(s*8-495,215,16,0,-1,false)
  hedge(s*7-220,217,33,s*.91,0,false)
 }
 for(let [x,z,w] of [[-147.5,169,2.8],[-220,88,3.2],[-373,156,1.8],[-132,244,1.6],[-219,221,1.9],[-430,82,3]]){
  land(x,z,w,19,.055,ivory,paver)
 }
 for(let [name,u,z,a] of [['第二教学楼',1095,835,0],['第三教学楼',1093,933,0],['理科图书馆',800,932,0],['逸夫科技楼',523,617,.096],['第六教学楼',909,1450,0],['第四教学楼',660,588,0],['第一教学楼',634,822,.19],['综合楼',639,894,.18]]){
  sign(name,5.5,1.03,X(u),4.14,Z(z)+.02,'#5f392b','#ffedbd',a)
 }
 for(let [u,z,n] of [[1290,766,'光华大道'],[1484,678,'光华楼'],[1119,1056,'曦　园'],[479,1020,'燕　园'],[904,792,'光华大道']]){
  let x=X(u),y=Z(z)
  box(x,1.02,y,.096,2.01,.096,lead)
  box(x,1.85,y,1.74,.45,.093,0x194435)
  sign(n,1.71,.43,x,1.85,y+.06)
 }
 // 历史建筑周边及城市林带
 for(let [u,z,U,J,n,h,k] of [
 [235,712,294,710,6,10,'樟'],[280,756,308,906,11,14,'梧'],[460,994,495,1004,5,10,'枫'],
 [504,878,542,862,5,7,'樱'],[570,713,684,683,9,10,'梧'],[563,840,681,818,9,8,'樱'],
 [79,657,127,653,7,12,'樟'],[169,756,184,879,10,14,'梧'],[72,800,99,903,8,10,'樟'],
 [729,450,727,517,6,11,'杏'],[846,468,1062,466,16,11,'樟'],[844,523,1040,523,13,13,'杉'],
 [566,390,1182,395,34,11,'樟'],[1112,522,1165,522,6,12,'梧'],[1115,847,1122,877,3,7,'樱'],
 [1070,855,1071,877,3,7,'枫'],[431,608,591,583,9,8,'梧'],[1157,1226,1150,1297,7,13,'梧'],
 [1021,1160,1002,1450,20,14,'樟'],[835,1400,835,1475,6,12,'杏'],[744,1455,809,1433,7,11,'梧']
 ])row(u,z,U,J,n,h,k,1)
 for(let j=0;j<(mobile?4:10);j++)row(-50,182-j*26,1830,180-j*26,55,17,['樟','梧','杉'],0,4)
 for(let i=0;i<5;i++)row(1800+25*i,260,1800+25*i,1200,29,17,['樟','梧'],0,4)
 // 地图中的正门门垛
 for(let s of [-1,1])blocks.push([-221+s*15,262,16,3,0,0])
 // 近看取景使用模型内的植株坐标，非实测点位。复用行道树时匹配实际生成位置，
 // 避免不同设备上种植抖动让镜头落到相邻的树上。最后两列为建议观察方向。
 const portraits=new Map()
 function frame(id,place,x,z,h,dx,dz,kind){
   const fir=kind==='杉',d=h*(fir?1.24:kind==='枫'?1.42:1.23),scale=d/Math.hypot(dx,dz)
   portraits.set(id+'/'+place,[x+dx*scale,max(1.55,h*(fir?.29:.4)),z+dz*scale,x,h*(fir?.54:.60),z,fir?49:48])
 }
 for(const [id,place,k,u,j,dx,dz] of [
  [72,'曦园','枫',-130,265,1,-5],[58,'燕园','枫',-440,264,-2,-5],
  [3,'曦园','樱',-145,244,4,3],[3,'光华楼','樱',46,71,-5,1],[3,'六教','樱',-237,469,1,5],
  [68,'光华大道','杏',-41,139,3,-4],[68,'二教','杏',-154,125,-5,3],
  [71,'相辉堂','樟',-552,84,-5,1],[71,'理科图书馆','樟',-285,222,4,4]
 ]){
   let closest=Infinity
   for(const [x,z,h,type] of specimens){
    const d=Math.hypot(x-u,z-j)
    if(type===k&&d<closest){closest=d;frame(id,place,x,z,h,dx,dz,k)}
   }
 }
 // 补全导览中的示意植株。花果按图鉴月份显示，换站或拖动镜头后仍在原处。
 const accents=new Map()
 function flowering(id,color){
   if(!accents.has(id)){
    const m=mat({color})
    m.userData.months=DATA.plants[id-1].months
    accents.set(id,m)
   }
   return accents.get(id)
 }
 for(const [id,k,h,color,sites] of [
  [50,'杉',17,0,[['理科图书馆',-284,154,5,.6]]],
  [68,'杏',11,0,[['校史馆',-616,181,2,5]]],
  [20,'梧',14,0,[['光华大道',-217,141,5,-3]]],
  [58,'枫',7,0,[['曦园',-116,257,-5,-2],['逸夫科技楼',-469,34,-4,1]]],
  [37,'樟',5,0xffbf38,[['燕园',-435,264,1,5],['曦园',-114,243,2,5],['光华楼',28,52,-3,4],['四教',-354,39,-4,3]]],
  [18,'樟',6,0xfff4cc,[['一教',-373,160,2,5]]],
  [15,'梧',4,0xff8da7,[['光华楼',-27,53,1,5],['曦园',-151,249,4,2]]],
  [41,'梧',4,0xf85782,[['燕园',-437,232,-4,-1],['曦园',-149,240,4,2]]],
  [53,'梧',7,0xfffafa,[['逸夫科技楼',-455,59,4,3]]],
  [57,'紫',5,0xffcdd8,[['逸夫科技楼',-401,39,1,4],['曦园',-119,233,3,5]]],
  [86,'樟',2.6,0xd31339,[['逸夫科技楼',-418,54,1,5],['曦园',-123,259,-1,-5],['燕园',-447,260,3,-4]]],
  [102,'梧',5,0xea67b3,[['光华楼',20,53,-2,5]]],
  [109,'樟',2.3,0xff6a91,[['光华楼',-16,41,2,5],['曦园',-126,262,1,-5],['逸夫科技楼',-444,57,-1,5]]],
  [249,'丛',1.4,0xfffcec,[['光华楼',21,-30,1,-5],['曦园',-140,261,3,-5]]],
  [304,'梧',3.4,0xffc830,[['理科图书馆',-276,157,1,-4],['燕园',-433,245,-4,-2],['曦园',-117,248,-1,4]]],
  [5,'枫',8,0,[['燕园',-459,258,-5,-1],['曦园',-112,262,1,-5]]],
  [10,'梧',8,0xff97bb,[['曦园',-154,261,-3,4]]],
  [19,'樟',9,0xfffbe7,[['校史馆',-635,181,-2,5]]],
  [73,'杏',10,0,[['燕园',-432,226,5,1]]],
  [83,'丛',1.5,0xe82216,[['燕园',-443,261,2,-5],['曦园',-132,262,1,-4]]]
 ]){
  for(const [place,x,z,dx,dz] of sites){
   tree(x,z,h,k,2,color?flowering(id,color):null,id===50)
   frame(id,place,x,z,h,dx,dz,k)
  }
 }
 tree(-294,154,14,'杉',2,null,true);tree(-301,154,16,'杉',2,null,true)
 // 水生植物的焦点低于人眼。燕园池塘和综合楼水池使用独立花丛。
 portraits.set('187/曦园',[-126,2.4,254,-128.3,1,251.9,39])
 for(const [id,place,x,z,floating] of [[187,'燕园',-420,253,false],[185,'综合行政楼',-376,193,true]]){
  if(floating){
   post(x,.18,z,3.3,.36,0xbeb9a3,stone)
   post(x,.37,z,3.05,.04,0x669594)
  }
  for(let i=0;i<55;i++){
   const a=i*2.4,r=.28*sqrt(i),u=x+r*cos(a),j=z+r*sin(a),y=floating?.41+R(0,.02):R(.48,.96)
   inst(leafDisk,lily,pick([0x508848,0x70a642,0x468353]),u,y,j,.29,.29,.29,a,-pi/2)
   if(!floating)post(u,y/2,j,.014,y,0x598736,lily)
   if(i%6)continue
   if(!floating)post(u,y+.15,j,.012,.3,0x598736,lily)
   for(let b=0;b<16;b++){
    const t=b*2.4,l=b*.008
    inst(ell,lotus,b<5?0xffc654:floating?0xfff7eb:0xf08aaa,u+l*sin(t),y+(floating?.085:.32),j+l*cos(t),.048,.14,.029,t,b*.084)
   }
  }
  portraits.set(id+'/'+place,[x+1,2.6,z+2.4,x,floating?.45:1,z,43])
 }

 finish()
 scene.children.forEach(m=>{if(m.material===fallen)m.material.color.set(0xffe8ed);if(m.material?.userData.months||m.material===lily||m.material===lotus)summer.push(m)})
 tint(4)
// 从图上坐标解算地标的三维锚点
 const labels=document.getElementById('labels'),items={},anchor={}
 for(let [name,[x,z]] of Object.entries(landmarks)){
   let b=document.createElement('button');b.innerHTML='<i></i>'+name;b.onclick=()=>go(name);labels.append(b);items[name]=b
   anchor[name]=v(x,campusPlan[name][2],z)
 }
 function go(name){
  if(!document.getElementById('modal').open&&typeof route!=='undefined'){
   let found=route.findIndex(r=>r.place===name)
   if(found>=0)return window.tour(found)
  }
  if(typeof F!=='undefined'&&F.some(p=>p.places.includes(name))){window.visit(name);return}
  home();document.body.classList.add('explore');fly(name,false,false,false,true)
 }

 // 标签射线穿过其他建筑时隐藏。保留锚点的屏幕坐标，仅移动文字。
 const hulls=blocks.map(([x,z,w,d,a,t,h])=>[x,z,w*.5,d*.5,cos(a),sin(a),h||(t===2?(w===70?130:27):4)])
 function blocked(p){
  for(let [x,z,w,d,c,s,h] of hulls){
   if(h<min(eye.y,p.y))continue
   let u=(p.x-x)*c-(p.z-z)*s,j=(p.z-z)*c+(p.x-x)*s
   if(Math.abs(u)<=w+.5&&Math.abs(j)<=d+.5)continue
   let du=(eye.x-p.x)*c-(eye.z-p.z)*s||.00001,dj=(eye.z-p.z)*c+(eye.x-p.x)*s||.00001
   let a=(-w-u)/du,b=(w-u)/du,l=(-d-j)/dj,r=(d-j)/dj
   let start=max(0,min(a,b),min(l,r)),end=min(1,max(a,b),max(l,r))
   if(end>start&&p.y+(eye.y-p.y)*(eye.y>p.y?start:end)<h)return true
  }
  return false
 }
 let eye=v(),focus=v(),dist=340,yaw=.23,pitch=.44,fov=46,shift=0,pose=null,active='',last=0,drag=null,nearby=false
 const shots={
 '光华楼':[35,9,111,0,68,0,76],
 '光华大道':[-61,2.54,132,-192,3.6,131,55],
 '曦园':[-128,4,258,-134,1.4,246,57],
 '燕园':[-411,2.45,258,-425,1.7,255.7,56],
 '校史馆':[-585,35,191,-626,9,142,60],
 '一教':[-350,36,197,-376,8,140,61],
 '四教':[-344,28,72,-365,8,25,54],
 '理科图书馆':[-275,36,257,-295,10,193,53],
 '综合行政楼':[-345,27,217,-376,8,177,60],
 '六教':[-221,15,501,-238,9,456,58],
 '老校门':[-493,2.08,230,-496,3.3,217,58],
 '正大门':[-216,3.5,283,-221,2.7,262,59],
 '南草坪':[-25,3,120,0,57,0,67],
 '望道园':[-254,10,259,-273,2,240,58],
 '相辉堂':[-562,3.2,90,-560,6.3,64,61],
 '二教':[-151,7,178,-149,8.9,149,62],
 '逸夫科技楼':[-417,29,73,-436,10,33,61]
 }
 function poseAt(arr,off=0){
   let [x,y,z,u,h,j,f]=arr,p=v(u,h,j),d=v(x,y,z).sub(p)
   return {target:p,dist:d.length(),yaw:Math.atan2(d.x,d.z),pitch:Math.asin(d.y/d.length()),fov:f,shift:off}
 }
 function currentPose(){return {target:focus.clone(),dist,yaw,pitch,fov,shift}}
 function to(p,snap=false){
   let a=currentPose();a.yaw=p.yaw+Math.atan2(sin(yaw-p.yaw),cos(yaw-p.yaw))
   pose={a,b:p,start:performance.now()-(snap||reduced.matches?2500:0),arc:min(136,p.target.distanceTo(focus)*.28)}
   dirty=true
 }
 function fly(place,snap=false,plantId=0,lecture=false,free=false){
   active=place||''
   const portrait=portraits.get(plantId+'/'+place)
   nearby=!!portrait
   let [x,z]=landmarks[place]||[0,0]
   let arr=portrait||shots[place]||[x+24,25,z+58,x,8,z,55]
   if(!place)arr=innerWidth<760?[132,200,480,-19,95,82,54]:[89,199,434,-126,23,89,44]
   let p=poseAt(arr,free?0:lecture?1.13:place?1:0)
   to(p,snap)
 }
 function checkpoint(){
   const saved=pose?.b||currentPose(),place=active,close=nearby
   return ()=>{active=place;nearby=close;to(saved)}
 }
 function paint(t){
   dirty=false
   if(pose){
    let f=clamp((t-pose.start)/1460,0,1),k=f*f*(3-2*f)
    const blend=s=>pose.a[s]+k*(pose.b[s]-pose.a[s])
    focus.lerpVectors(pose.a.target,pose.b.target,k);focus.y+=pose.arc*sin(pi*k)
    dist=blend('dist');pitch=blend('pitch');yaw=blend('yaw');shift=blend('shift');fov=blend('fov')
    if(f>=1)pose=null
   }
   let w=root.clientWidth,h=root.clientHeight
   eye.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(dist).add(focus)
   eye.y=max(1.13,eye.y)
   cam.position.copy(eye);cam.lookAt(focus);// 近看时以讲解卡以外的可视区域为中心。窄屏优先容纳横向展开的树冠。
   // 课堂共用原画布，把取景中心移到讲解板外。按窗口宽高缩放，保留树冠和地标。
   const frame=document.querySelector('#stage:not([hidden]) .km-window')?.getBoundingClientRect()
   if(frame?.width&&frame.height){
    const visible=min(frame.height*.91,frame.width/(nearby?.8:.72))
    cam.fov=2*Math.atan(Math.tan(fov*pi/360)*h/visible)*180/pi
    cam.setViewOffset(w,h,w/2-frame.left-frame.width*.5,h/2-frame.top-frame.height*.45,w,h)
   }else{
    const side=w>800?(nearby?213+w*.0135:min(213,w*.17))*shift:0
    cam.fov=nearby?min(85,2*Math.atan(Math.tan(fov*pi/360)*max(1,h*.77/(w-2*side)))*180/pi):fov
    cam.setViewOffset(w,h,side,w<=800&&!nearby?.135*h*shift:0,w,h)
   }
   cam.updateMatrixWorld()
   let occupied=[]
   const introBottom=document.querySelector('#intro').getBoundingClientRect().bottom+48
   const introRight=document.querySelector('#intro').getBoundingClientRect().right+45
   for(let name of [active,...Object.keys(landmarks).filter(n=>n!==active)]){
    if(!name)continue
    let b=items[name],q=anchor[name].clone().project(cam),u=(q.x+1)*w/2,l=(1-q.y)*h/2
    let hide=(!active&&l<introBottom&&u<introRight)||(active?name!==active||nearby||name==="南草坪":!['光华楼','光华大道','燕园','曦园','相辉堂','二教','逸夫科技楼','理科图书馆','老校门','正大门'].includes(name))||q.z>1||q.z<0||l<127||l>h-119||l>h-(w<760?120:153)&&Math.abs(u-w*.5)<350||u<61||u>w-56
    if(!hide&&!active&&blocked(anchor[name]))hide=true
    let dx=0,dy=17
    if(!hide){
     const slot=[[0,17],[52,25],[-52,25],[73,42],[-73,42],[0,76],[58,78],[-58,78]].find(([i,j])=>u+i>56&&u+i<w-55&&l-j>106&&!occupied.some(([x,y])=>Math.abs(u+i-x)<103&&Math.abs(l-j-y)<47))
     if(slot){[dx,dy]=slot}else hide=true
    }
    b.hidden=hide;b.className=active===name?'lit':''
    if(!hide){
     b.style.setProperty('--stem',dy+'px');b.style.setProperty('--offset',dx+'px')
     b.style.setProperty('--rule',Math.hypot(dx,dy)+'px');b.style.setProperty('--slope',Math.atan2(dx,dy)+'rad')
     b.style.transform='translate(-50%,-100%) translate('+(u+dx).toFixed(2)+'px,'+(l-dy+1).toFixed(2)+'px)'
     occupied.push([u+dx,l-dy])
    }
   }
   let radius=dist>210?390:dist>89?167:dist>38?93:57
   if(!pose&&(radius!==sun.shadow.camera.right||Math.hypot(focus.x-sun.target.position.x,focus.z-sun.target.position.z)>radius*.34))
     shadow(radius===390?-185:focus.x,radius===390?105:focus.z,radius)
   let reflect=eye.y<62&&[anchor.曦园,anchor.燕园].some(p=>eye.distanceTo(p)<78)
   water.uniforms.time.value=t*.001;water.uniforms.live.value=reflect?1:0
   if(reflect){
    refcam.copy(cam);refcam.position.y=.34-eye.y;refcam.lookAt(focus.x,.34-focus.y,focus.z)
    for(let a of [...pools,...ground])a.visible=false
    renderer.setRenderTarget(mirror);renderer.render(scene,refcam);renderer.setRenderTarget(null)
    for(let a of [...pools,...ground])a.visible=true
   }
   dome.position.copy(eye);renderer.render(scene,cam)
 }
 const canvas=renderer.domElement
 function loop(t){
  if(stopped)return
  requestAnimationFrame(loop)
  if(!document.getElementById('real').hidden||document.getElementById('modal').open)return
  if(!dirty&&!pose&&(reduced.matches||!water.uniforms.live.value||t-last<(mobile?112:65)))return
  last=t;paint(t)
 }
 function pan(dx,dy){
   pose=null;dirty=true
   focus.x+=cos(yaw)*dx+sin(yaw)*dy;focus.z+=-sin(yaw)*dx+cos(yaw)*dy
 }
  const touches=new Map()
 let pinch=0
 const span=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2)pinch=span()}})
 canvas.addEventListener('pointermove',e=>{
  if(!touches.has(e.pointerId))return
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(touches.size===2){let d=span();if(d>4&&pinch>4)zoom(pinch/d);pinch=d;drag=null}
 })
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>touches.delete(e.pointerId))
 

 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{pose=null;drag=[e.clientX,e.clientY,yaw,pitch,e.button===2||e.shiftKey];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
   if(!drag||touches.size>1)return
   let x=e.clientX-drag[0],y=e.clientY-drag[1]
   if(drag[4]){let s=dist*.00125;pan(-x*s,-y*s);drag[0]=e.clientX;drag[1]=e.clientY}
   else{yaw=drag[2]-x*.004;pitch=clamp(drag[3]+y*.004,-Math.asin(min(.95,max(0,(focus.y-1)/dist))),1.55)}
   dirty=true
 }
 canvas.onpointerup=canvas.onpointercancel=()=>drag=null
 const zoom=d=>{pose=null;dist=clamp(dist*d,nearby?1:4.2,1100);dirty=true}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(.001*e.deltaY))}
 window.addEventListener('keydown',e=>{
   if(!document.getElementById('real').hidden||document.getElementById('modal').open||e.ctrlKey||e.altKey||e.metaKey||/input|textarea|select/i.test(e.target.tagName))return
   let m={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[e.key.toLowerCase()]
   if(m){let speed=clamp(dist*.021,.64,8);pan(m[0]*speed,m[1]*speed)}
 })
 function size(){renderer.setSize(root.clientWidth,root.clientHeight);dirty=true}
 window.addEventListener('resize',size);size();fly('',true);loop(performance.now())
 return {fly,checkpoint,zoom,month:tint,canvas,project:name=>{let q=anchor[name].clone().project(cam);return [(q.x+1)*root.clientWidth/2,(1-q.y)*root.clientHeight/2]},view:()=>({dist,yaw,pitch,focus,eye,loaded,stats:renderer.info.render}),render:()=>paint(performance.now()),
   camera:(p,snap=true)=>{active='';to(poseAt(p),snap);paint(performance.now())},model:{blocks,paths,waters,trees:groves},go}
}