const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const B=require('./berlin.js'),frustum=require('./people.js'),Rig=require('./rig.js')
const dancers=B.guests.filter(([x,y,z,a,still])=>z===0&&!still).map(([x,y,z])=>({x,y,z}))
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
const batches=[]
const gl=new Proxy({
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
console.log('Crowd view, shadow batches and bar staff OK')

const lower=B.guests.filter(([x,y,z])=>z===-5&&y>=-38&&x<11&&x> -11.54)
assert.ok(lower.length<=8)
assert.equal(B.guests.filter(g=>g[2]===4&&!g[4]).length,25)
assert.equal(dancers.length,54)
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
const upperMirror=frustum([5,-21,5.6,Math.PI,-.4],16/9,true)
assert.ok(upperMirror({x:5,y:-26,z:4})&1)
assert.equal(upperMirror({x:5,y:-26,z:0})&1,0)
