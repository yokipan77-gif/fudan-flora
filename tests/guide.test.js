// Run with Node 18+. No packages, real browser state or user notes required.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const root=__dirname+'/../web/'
const read=file=>fs.readFileSync(root+file,'utf8')
const html=read('index.html')
const scripts=Array.from(html.matchAll(/<script src="([^"]+)"><\/script>/g),m=>m[1])
const store=new Map()
const app=vm.createContext({assert,console,localStorage:{
 getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)
}})
app.window=app
for(const name of scripts){
 const file=new vm.Script(read(name),{filename:name})
 if(['scene.js','data.js','guide.js','atlas.js'].includes(name)){
  if(name==='atlas.js')vm.runInContext(`
   const {plants,featured}=DATA,P=i=>plants[i-1],F=featured.map(P)
   const siteNames=p=>DATA.campus.filter(o=>o.ids.includes(p.id)).map(o=>o.name)
   let month=4
  `,app)
  file.runInContext(app)
 }
}
vm.runInContext(`
for(let m=1;m<=12;m++){
 const stops=seasonalRoute(m)
 assert.equal(stops.length,3)
 assert(validRoute(stops))
 assert(stops.every(({p})=>p.months.includes(m)))
 assert.equal(stops[0].p.id,leadPlant[m])
}
const stops=seasonalRoute(11).concat([{p:P(3),place:'六教'},{p:P(71),place:'相辉堂'}])
assert(validRoute(stops))
assert(!validRoute(stops.concat([{p:P(50),place:'理科图书馆'}])))
assert(!validRoute([stops[0],stops[0]]))
assert(!validRoute([{p:P(68),place:'曦园'}]))
assert(!validRoute([]))
const sorted=orderRoute(stops)
assert.equal(sorted[0],stops[0])
assert.equal(new Set(sorted).size,5)
assert(tripLength(sorted)<tripLength(stops))
const reverse=sorted.slice().reverse()
assert.equal(orderRoute(reverse)[0],reverse[0])
function rows(filters){return atlasRows({scope:'all',q:'',...filters})}
assert.equal(rows({}).length,364)
assert.equal(rows({scope:'focus'}).length,25)
assert.equal(rows({scope:'focus',q:'六月雪'}).length,0)
assert.equal(rows({q:'白果 ginkgo'})[0].id,68)
assert.equal(rows({q:'银杏',m:11,event:'叶',place:'二教'})[0].id,68)
assert.equal(rows({q:'银杏',m:4}).length,0)
assert.equal(rows({q:'睡莲',place:'曦园',m:7}).length,0)
favorites.add(37)
assert.deepEqual(rows({scope:'favorites'}).map(p=>p.id),[37])
writeLocal('flora-route-v1',{month:11,stops:[{id:68,place:'二教'}]})
restoreRoute()
assert.equal(month,11)
assert.equal(personalRoute.stops[0].p,P(68))
localStorage.setItem('flora-route-v1','invalid')
personalRoute=null;restoreRoute();assert.equal(personalRoute,null)
writeLocal('flora-route-v1',{month:11,stops:[{id:999,place:'二教'}]})
restoreRoute();assert.equal(personalRoute,null)
console.log('12 routes, stop validation, routing, atlas filters, favorites and recovery OK')
`,app)
