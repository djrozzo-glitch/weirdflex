const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const B=require('./berlin.js'),frustum=require('./people.js'),Rig=require('./rig.js')
const {crowd,trips,sample}=require('./outings')(B)
assert.deepEqual(crowd,require('./outings')(B).crowd)
for(let i=B.guests.length;i<crowd.length;i++){
 const [x,y,z]=crowd[i]
 assert.equal(B.ground(x,y,z),z)
 for(const [a,b,h] of crowd.slice(0,i))assert.ok(Math.hypot(x-a,y-b,z-h)>=.69)
}
for(const [id,trip] of trips)for(let t=0;t<trip.period;t+=.2){
 const h=sample(id,t)
 for(let i=B.guests.length;i<crowd.length;i++){
  const [x,y,z]=crowd[i]
  assert.ok(Math.hypot(x-h.x,y-h.y,z-h.z)>.59)
 }
}
const dancers=crowd.filter(([x,y,z,a,still])=>z===0&&!still).map(([x,y,z])=>({x,y,z}))
assert.ok(dancers.length>40)
for(const x of [12.99,13,13.01]){
 const visible=frustum([x,-2.62,1.61,-1.16,-.05],16/9,true)
 assert.equal(B.ground(x,-2.62),0)
 assert.ok(dancers.every(h=>visible(h)&2),'Eisbar line of sight')
}
for(const [,,x,y,z] of [...B.stops,['stairs','',9.2,-17.2,4]]){
 for(const h of dancers){
  const yaw=Math.atan2(h.x-x,h.y-y)
  const pitch=Math.atan2(h.z+1-z-1.61,Math.hypot(h.x-x,h.y-y))
  for(const ratio of [16/9,9/16])
   assert.ok(frustum([x,y,z+1.61,yaw,pitch],ratio,false)(h)&2)
 }
}
assert.equal(B.barStaff.length,6)
assert.equal(new Set(B.barStaff.map(row=>row[0])).size,4)
for(const [i,[bar,x,y,z,style]] of B.barStaff.entries()){
 assert.ok(!Number.isFinite(B.ground(x,y,z)),bar)
 const h={id:-300-i,x,y,z,style,staff:true,npc:true,beat:0,yaw:0}
 const poses=[0,1].map(t=>{
  const bones=new Float32Array(240)
  Rig.pose(h,t,Rig.weights(h),bones)
  assert.ok(bones.every(Number.isFinite))
  return bones
 })
 assert.notDeepEqual(...poses)
}
// Exercise the real render loop with a recording WebGL stub.
let draws=0
const batches=[],tints=[]
const gl=new Proxy({
 getUniformLocation(obj,name){return name},
 uniform1f(name,v){if(name==='tint')tints.push(v)},
 drawElements(){draws++},
 drawArraysInstanced(mode,first,num,n){batches.push(n)},
 uniform3fv(loc,feet,start,length){assert.ok(length<=feet.length)}
},{get:(t,k)=>t[k]??(()=>{})})
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/main-light.js','utf8')+';'+fs.readFileSync(__dirname+'/people.js','utf8')+'\nclubPeople',{ClubRig:Rig,Berlin:B})
const renderer=make(gl,()=>({}),Buffer.from(require('./geometry.js')(require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/cast.bin')),16)))
renderer.prepare(Array.from({length:225},(_,i)=>({id:i,x:0,y:7+i*.01,z:0,style:1,yaw:0,beat:0,dance:1,npc:true})),[0,0,1.61,0,0],1,1,16/9,0,new Float32Array(8))
renderer.draw(2,1280,720)
assert.equal(draws,225)
assert.deepEqual(batches,[112,112,1])
for(const z of [0,8]){
 tints.length=0
 const list=crowd.flatMap(([x,y,h,yaw,still],i)=>h>=0&&!still?
  [{id:-i-1,x,y,z:h,homeFloor:h,yaw,style:i%6,dance:1,npc:true,beat:0}]:[])
 renderer.prepare(list,[0,-9,z+1.6,0,0],2,1,16/9,0,new Float32Array(8))
 renderer.draw(2,1280,720)
 assert.equal(tints.length,z===0?92:44)
 const black=tints.filter(v=>v<0).length
 assert.ok(Math.abs(black/tints.length-(z===0?.9:.7))<.06)
 console.log('Floor',z,'black outfits',black,'of',tints.length)
}
console.log('Crowd view, shadow batches and bar staff OK')

const lower=B.guests.filter(([x,y,z])=>z===-5&&y>=-38&&x<11&&x> -11.54)
assert.ok(lower.length<=8)
assert.equal(crowd.filter(g=>g[2]===8&&!g[4]).length,44)
assert.equal(dancers.length,92)
assert.ok(B.walkers.some(w=>w.x<0&&w.X>0))
B.walkers.forEach((w,i)=>{
 for(let t=0;t<2*w.leg;t+=.1){
  const guest=B.walkGuest(i,t)
  const {x,y,yaw,stride}=guest
  assert.ok([x,y,yaw,stride].every(Number.isFinite))
  assert.equal(B.ground(x,y,guest.z),guest.z)
  B.guests.forEach(([a,b,z],j)=>{
   if(i===j||z!==-5)return
   if(B.walkers[j])({x:a,y:b}=B.walkGuest(j,t))
   assert.ok(Math.hypot(a-x,b-y)>.7,'Guest overlap on route '+i)
  })
 }
})
console.log('PASS dance floor density and walkable NPC routes')
const crossing=B.walkers.findIndex(w=>w&&w.x<0&&w.X>0)
const path=B.walkers[crossing]
const mid=path.duration/2-path.offset
const guest=B.walkGuest(crossing,mid)
const passing=B.walkGuest(crossing,mid,{...guest,z:-5})
assert.ok(Math.abs(guest.y-passing.y)>.9)
assert.equal(B.ground(passing.x,passing.y,-5),-5)
assert.deepEqual(B.walkGuest(crossing,mid,{...guest,z:-2}),guest)
const upperMirror=frustum([0,-6,9.6,0,-.4],16/9,true)
assert.ok(upperMirror({x:0,y:-1,z:8})&1)
assert.equal(upperMirror({x:0,y:-1,z:0})&1,0)
