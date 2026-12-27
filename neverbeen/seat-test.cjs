const assert=require('node:assert/strict')
const B=require('./berlin'),Room=require('./room'),rig=require('./rig'),outings=require('./outings')(B)
let t=0
B.ground.resting=outings.resting
const venue=Room.authority(require('./tracks'),B.ground,()=>t)
let state
const join=()=>venue.join({},m=>{if(m.people)state=structuredClone(m.people)})
const a=join(),b=join(),person=id=>state.find(p=>p.id===id)
const sit=(id,seat)=>venue.recv(id,{t:'seat',id:seat})
const move=(id,x,y,z)=>venue.recv(id,{t:'move',x,y,z,yaw:0})
sit(a,0);assert.equal(person(a).seat,undefined)
move(a,12.6,-2.14,0);venue.recv(a,{t:'order',kind:1})
assert.equal(person(a).cup.left,3)
assert.equal(B.seats.length,89)
for(const [name,count] of [['Main Floor',15],['Garderobe',9],['Swing',3],['Sunroom',9],['Upstairs',3]]){
 const added=B.seats.filter(s=>s.name===name)
 assert.equal(added.length,count)
 for(const {x,y,X,Y,z,yaw} of added){
  assert.ok(Number.isNaN(B.ground(x,y,z)))
  assert.ok(B.walkable(X,Y,X+Math.sin(yaw)*.65,Y+Math.cos(yaw)*.65,z))
 }
}
for(const s of B.seats){
 t+=1300
 while(outings.resting(s.id,t/1000))t+=1000
 const {X,Y,z}=s
 assert.equal(B.ground(X,Y,z),z)
 for(const id of [a,b]){move(id,X,Y,z);sit(id,s.id)}
 assert.equal(person(a).seat,s.id)
 assert.equal(person(b).seat,undefined)
 move(a,0,-50.5,-5);venue.recv(a,{t:'dance',d:1});venue.tick()
 assert.equal(person(a).x,X);assert.equal(person(a).dance,0)
 if(s.id===0){venue.recv(a,{t:'sip'});assert.equal(person(a).cup.left,2)}
 const h={...person(a),x:s.x,y:s.y,beat:1,sit:1,height:s.height}
 const bones=rig.pose(h,0,rig.weights(h),new Float32Array(rig.count*16))
 assert.ok(bones.every(Number.isFinite))
 sit(a,null);assert.equal(person(a).seat,undefined)
}
// The three friends share the ride but reserve and release places independently.
const swing=B.seats.slice(70,73),c=join()
const props=require('node:zlib').gunzipSync(require('node:fs').readFileSync(__dirname+'/berlin-props.bin'))
const sofa=require('./haven').find(p=>p.model==='sofa_02')
const mesh=Buffer.from(require('./swing')(props,sofa,B.swing))
// Verify the actual transformed cushion triangles under all three riders.
function onCushion(seat){
 for(let i=0;i<mesh.length;i+=42){
  if(mesh[i+9]!==128+40||mesh.readInt8(i+8)<110)continue
  const pts=[i,i+14,i+28].map(j=>[mesh.readInt16LE(j)/480-seat.x,
   mesh.readInt16LE(j+2)/480-seat.y,mesh.readInt16LE(j+4)/480-seat.height])
  if(pts.some(p=>Math.abs(p[2])>.025))continue
  const cross=pts.map(([a,d],k)=>a*pts[(k+1)%3][1]-d*pts[(k+1)%3][0])
  if(cross.every(t=>t>=-1e-8)&&cross.some(t=>t>1e-8))return true
 }
 return false
}
for(const [i,id] of [a,b,c].entries()){
 const s=swing[i]
 assert.equal(s.name,'Swing')
 assert.ok(onCushion(s))
 move(id,s.X,s.Y,0);sit(id,s.id)
}
const guest=join()
assert.deepEqual([a,b,c].map(id=>person(id).seat),[70,71,72])
move(guest,swing[1].X,swing[1].Y,0);sit(guest,71)
assert.equal(person(guest).seat,undefined)
venue.leave(b);sit(guest,71)
assert.deepEqual([a,guest,c].map(id=>person(id).seat),[70,71,72])
for(const id of [a,guest,c])sit(id,null)
const {x,y,top,bottom,amplitude}=B.swing
const peak=B.swing.motion(Math.PI/2*Math.sqrt((top-bottom)/9.81))
assert.ok(Math.abs(peak.x-amplitude)<1e-8&&peak.z>0)
for(let i=0;i<240;i++){
 const motion=B.swing.motion(i/60)
 assert.ok(Math.abs(motion.x)<=amplitude+1e-8)
 assert.ok(Math.abs(Math.hypot(motion.x,top-bottom-motion.z)-(top-bottom))<1e-8)
 for(const end of [-1,1]){
  assert.ok(Number.isNaN(B.ground(x+motion.x+end*.53,y+end*1.48,0)))
  assert.equal(B.ground(x+motion.x,y,4),4)
 }
}
assert.ok(B.walkable(8.35,-2.14,8.35,4.5))
for(const row of [-2.14,4.5])assert.ok(B.walkable(8.35,row,12.5,row))
const seen=new Set()
for(let n=0;n<1200;n++){
 t=n*100
 const actors=[...outings.trips.keys()].map(i=>outings.sample(i,t/1000))
 B.walkers.forEach((v,i)=>actors.push(outings.local(i,t/1000)))
 for(const h of actors)if(h.sit===1&&h.sip>.9&&!seen.has(h.rest)){
  const s=B.seats[h.rest]
  assert.ok(h.cup&&!h.dance&&outings.resting(s.id,t/1000))
  move(a,s.X,s.Y,s.z);sit(a,s.id);venue.tick()
  assert.equal(person(a).seat,undefined)
  seen.add(s.id)
 }
}
assert.equal(seen.size,4)
console.log('PASS 89 seats, shared swing, bar access, sitting with drinks and four NPC breaks')
