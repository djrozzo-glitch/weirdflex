const assert=require('node:assert/strict')
const Room=require('./room.js'),B=require('./berlin.js'),tracks=require('./tracks.js')
let clock=0
const venue=Room.authority(tracks,B.ground,()=>clock)
const inbox=[],guest=[]
const id=venue.join({name:'Tester'},m=>inbox.push(structuredClone(m)))
const send=m=>venue.recv(id,m)
const cup=(messages=inbox)=>messages.findLast(m=>m.people).people.find(p=>p.id===id).cup
const move=(x,y,z)=>send({t:'move',x,y,z,yaw:0})
const order=kind=>send({t:'order',kind})
const sip=()=>send({t:'sip'})
order(0)
assert.equal(inbox.at(-1).t,'blocked')
assert.ok(!cup())
for(const [i,[name,x,y,z]] of B.barStaff.entries()){
 const end=['Klobar','Garten'].includes(name)
 const spot=[x-(end?0:2.2),y-(end?2.2:0),z]
 assert.equal(B.ground(...spot),z,name)
 move(...spot)
 for(const bad of [-1,6,name==='Eisbar'?0:3,'1',.5,null]){order(bad);assert.ok(!cup())}
 const kind=i%3+(name==='Eisbar'?3:0)
 order(kind)
 assert.deepEqual(cup(),{kind,left:3},name)
 if(!i)venue.join({name:'Late guest'},m=>guest.push(structuredClone(m)))
 assert.deepEqual(cup(guest),cup())
 order((kind+1)%3)
 assert.deepEqual(cup(),{kind,left:3})
 move(0,-.53,0)
 send({t:'dance',d:2})
 venue.tick()
 assert.deepEqual(cup(guest),{kind,left:3})
 for(let left=2;left>=0;left--){
  clock+=850;sip();sip()
  assert.deepEqual(cup(guest),left?{kind,left}:null)
  assert.deepEqual(cup(),cup(guest))
 }
}
assert.equal(B.barAt({x:8,y:-8,z:0}),null)
assert.equal(B.barAt({x:30,y:1,z:-5}),null)
global.Berlin=B;global.Tracks=tracks
const solo=[]
const game=Room.connect({profile:{name:'Solo'},event:m=>solo.push(structuredClone(m))})
queueMicrotask(()=>{
 game.send({t:'move',x:12.23,y:-4.74,z:0,yaw:0})
 game.send({t:'order',kind:1})
 assert.deepEqual(cup(solo),{kind:1,left:3})
 game.send({t:'sip'})
 assert.deepEqual(cup(solo),{kind:1,left:2})
 game.stop()
 console.log('PASS five bars, solo order, late join, dance, shared sips and empty cup')
})

// Empty water cups survive the last sip. All outlets share the coordinates used by the mesh.
const refill=()=>send({t:'refill'})
const visit=tap=>{
 const r=B.wc.rooms[tap.room],y=r.y-tap.d-tap.s*.68
 assert.equal(B.ground(tap.x,y,r.z),r.z)
 move(tap.x,y,r.z)
}
const other=venue.join({name:'No water cup'},()=>{})
venue.recv(other,{t:'move',x:-1.177,y:-11.4,z:0,yaw:0})
venue.recv(other,{t:'refill'})
venue.tick()
assert.ok(!guest.findLast(m=>m.people).people.find(p=>p.id===other).cup)
clock+=1000
refill();assert.ok(!cup())
assert.equal(B.wc.taps.length,7)
for(const tap of B.wc.taps){
 visit(tap)
 refill()
 assert.deepEqual(cup(guest),{kind:0,left:3})
 const latest=()=>guest.findLast(m=>m.people).people.find(p=>p.id===id).refill
 assert.deepEqual(latest(),{at:clock,tap:tap.id})
 clock+=1000;refill()
 assert.equal(latest().at,clock-1000)
 sip();refill()
 assert.equal(cup().left,2)
 clock+=1000
}
for(let i=0;i<2;i++){sip();clock+=1000}
move(12.23,-4.74,0);order(1)
visit(B.wc.taps[1]);refill()
assert.deepEqual(cup(guest),{kind:1,left:3})
console.log('PASS seven taps, empty and partial refill, shared stream and drink protection')
