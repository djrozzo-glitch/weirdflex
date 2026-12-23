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
assert.equal(B.seats.length,70)
for(const [name,count] of [['Main Floor',15],['Garderobe',9]]){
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
 const bones=rig.pose(h,0,rig.weights(h),new Float32Array(240))
 assert.ok(bones.every(Number.isFinite))
 sit(a,null);assert.equal(person(a).seat,undefined)
}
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
assert.equal(seen.size,3)
console.log('PASS 70 seats, exclusive occupancy, sitting with drinks and three NPC breaks')
