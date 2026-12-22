/* 俯视索引与 WebGL 共用地标、建筑、道路和水岸坐标。 */
function campusMap(){
 if(!world)return
 const {blocks,paths,waters,trees}=world.model||window.PLAN
 let r=route.map(s=>s.place)
 const line=([x,y,u,v,w,t])=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="'+(t===2?'#aa7b53':t?'#fffdf2':'#f5f4df')+'" stroke-width="'+(t===1?w+2:w)+'"/>'
 let artwork='<rect width="955" height="650" x="-708" y="-164" fill="#e2ecd9"/>'
 artwork+='<path d="M-695 -130L160 -145L196 278L-502 265L-680 170Z" fill="#d3e6c7"/><rect x="-62" y="228" width="115" height="46" fill="#82ba9a"/>'
 artwork+=paths.filter(p=>p[5]!==2).map(line).join('')
 artwork+=trees.map(([x,y,w])=>'<circle cx="'+x+'" cy="'+y+'" r="'+w+'" fill="#76ab76" opacity=".45"/>').join('')
 artwork+=waters.map(pts=>'<polygon points="'+pts.map(p=>p.x.toFixed(1)+','+p.z.toFixed(1)).join(' ')+'" fill="#76bcc0" stroke="#529e9c"/>').join('')+paths.filter(p=>p[5]===2).map(line).join('')
 artwork+=blocks.map(([x,y,w,h,a,t])=>'<g transform="translate('+x+' '+y+') rotate('+(-a*180/Math.PI)+')"><rect x="'+(-w/2)+'" y="'+(2-h/2)+'" width="'+w+'" height="'+h+'" fill="#899480"/><rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="'+['#c6c9b8','#d9a58b','#91b0b3'][t]+'" stroke="#fff7e9" stroke-width="1.3"/></g>').join('')
 artwork+='<g fill="#647766" font-size="11" text-anchor="middle" font-weight="600"><text x="-575" y="281" transform="rotate(1.5 -575 281)">邯 郸 路</text><text x="-279" y="-136">政 民 路</text><text transform="translate(201 42) rotate(82)">国 定 路</text><text x="-128" y="393">文科图书馆</text><text x="-257" y="409">五教</text><text x="-4" y="252" fill="#23594a">本部篮排球场</text></g>'
 artwork+='<g transform="translate(194 -100) rotate(20)"><path d="M-8 18L0 -12L8 18L0 11Z" fill="#163f37"/><text y="-18" text-anchor="middle" fill="#163f37" font-size="13">北</text></g>'
 const points=r.map(name=>landmarks[name].join(',')).join(' ')
 if(r.length>1)artwork+='<g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="'+points+'" stroke="#fffdf4" stroke-width="7"/><polyline points="'+points+'" stroke="#a74821" stroke-width="3.6" stroke-dasharray="8 6"/></g>'
 const offsets={'一教':[-20,-19],'综合行政楼':[8,21],'老校门':[-21,18],'子彬院':[-16,-16],'二教':[28,-20],'光华大道':[-20,-18],'理科图书馆':[-9,-18],'望道园':[-16,19],'曦园':[22,19],'燕园':[0,19],'正大门':[9,17],'四教':[9,20],'逸夫科技楼':[-14,-21],'三教':[19,-17],'六教':[29,-19]}
 artwork+=Object.entries(landmarks).map(([n,[x,y]])=>{
  let [dx,dy]=offsets[n]||[0,-19],i=r.indexOf(n),w=14+n.length*12+(i>=0?16:0),bg=i>=0?'#174e40':'#fffef7'
  return '<g class="mapPin" tabindex="0" role="button" aria-label="'+n+'" transform="translate('+x+' '+y+')" onclick="mapVisit(\''+n+'\')" onkeydown="if(event.key===\'Enter\')this.dispatchEvent(new MouseEvent(\'click\'))"><line x2="'+dx+'" y2="'+dy+'" stroke="#285544" stroke-width="1.4"/><circle r="3.9" fill="#135c47" stroke="#fff" stroke-width="1.6"/><g transform="translate('+dx+' '+dy+')"><rect x="'+(-w/2)+'" y="-10" width="'+w+'" height="20" rx="8" fill="'+bg+'" stroke="#769381"/><text y="4" font-size="11.4" text-anchor="middle" font-weight="600" fill="'+(i<0?'#244f41':'#fff')+'">'+(i>=0?(i+1)+' · ':'')+n+'</text></g></g>'
 }).join('')
 dialog('邯郸校区 · 导览地图','<div class="atlasKey">'+month+' 月 · 游览顺序 <button class="chip" onclick="planner()">编辑路线</button>'+route.map(({p,place},j)=>'<button class="chip" onclick="tour('+j+')">'+(j+1)+'　'+place+' · '+p.name+'</button>').join('')+'</div><div class="scrollMap"><svg viewBox="-690 -158 924 637" role="group" aria-label="复旦校园地标">'+artwork+'</svg></div><div class="mapNote"><span>点地标查看。虚线表示游览顺序，不代表步行路径。</span><a target="_blank" rel="noopener" href="https://jijian.fudan.edu.cn/c9/cd/c43607a641485/page.htm">复旦大学基建处校图 ↗</a></div>','home','campusMap')
 const view=$('.scrollMap')
 const [x,y]=landmarks[r[0]]
 view.scrollLeft=(x+690)/924*view.scrollWidth-view.clientWidth/2
 view.scrollTop=(y+158)/637*view.scrollHeight-view.clientHeight/2
}
function mapVisit(n){
 let i=route.findIndex(s=>s.place===n)
 if(i>=0)tour(i)
 else world.go(n)
}


