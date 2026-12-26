const assert=require('node:assert/strict')
const b=require('./berlin.js'),room=require('./room.js'),tracks=require('./tracks.js')
const {readFileSync}=require('node:fs'),{gunzipSync}=require('node:zlib')
const mesh=Buffer.from(require('./geometry.js')(gunzipSync(readFileSync(__dirname+'/berlin.bin')),14))
assert.equal(mesh.length%42,0)
const tops=[],gallery=[]
for(let i=0;i<mesh.length;i+=42){
 assert(mesh[i+9]<=39)
 if(mesh.readInt8(i+8)!==126)continue
 const a=[0,14,28].map(k=>mesh.readInt16LE(i+k)/480)
 const c=[0,14,28].map(k=>mesh.readInt16LE(i+k+2)/480)
 if(Math.max(...c)-Math.min(...c)>2&&Math.abs(Math.max(...a)-Math.min(...a)-.3)<.003)
  gallery.push([Math.max(...a),(Math.max(...c)+Math.min(...c))/2,mesh.readInt16LE(i+4)/480])
 if(Math.max(...a)-Math.min(...a)<1||Math.max(...c)-Math.min(...c)<.28)continue
 tops.push([(Math.max(...a)+Math.min(...a))/2,Math.min(...c),mesh.readInt16LE(i+4)/480])
}
for(const [x,y,z,steps,rise] of [[-9.2,-19,-5,30,1/6],[-10.2,-6,0,24,1/6],[-3.9,-17.2,4,24,1/6],[6.6,8.71,0,4,.17],[-6.6,8.71,0,4,.17]]){
 for(let i=0;i<steps;i++){
  const front=y+.3*i,height=z+rise*(i+1)
  assert(Math.abs(b.ground(x,front+.16,height)-height)<1e-6)
  assert(tops.some(([a,c,h])=>Math.abs(a-x)<.021&&Math.abs(c-front)<.002&&Math.abs(h-height)<.002),'No mesh for '+[x,front,height])
 }
}
function route(steps){
 for(const path of [steps,[...steps].reverse()]){
  let p=path[0]
  for(const [x,y,z] of path.slice(1)){
   p=b.walk(...p,x-p[0],y-p[1])
   assert(Math.hypot(p[0]-x,p[1]-y,p[2]-z)<1e-6,'Blocked at '+p+' heading to '+[x,y,z])
  }
 }
}
for(let i=0;i<24;i++){
 const y=-10-.3*(i+1),z=(i+1)/6
 assert.equal(b.ground(9.2,y+.15,z),z)
 assert(tops.some(([a,c,h])=>Math.abs(a-9.2)<.002&&Math.abs(c-y)<.002&&Math.abs(h-z)<.002))
}
for(const x of [8.22,9.2,9.97])route([[0,-30,-5],[-x,-30,-5],[-x,-8.55,0],[x,-8.55,0],[x,-19,4],[5.3-x,-19,4],[5.3-x,-8,8],[0,-8,8],[0,5,8]])
route([[-9.2,-8,0],[-10.2,-8,0],[-10.2,2,4],[-8.65,2,4],[-8.65,-9,4],[9.7,-9,4],[9.7,10.7,4],[-8.65,10.7,4],[-8.65,2,4]])
assert.equal(b.zone(-8.65,2,4),9)
assert.equal(b.blend(-8.65,2,4),0)
assert.equal(b.deckHall({x:-8.65,y:2,z:4}),-1)
assert.ok(b.walk(-8.65,2,4,5,0)[0]<-8.25)
assert.ok(b.walk(-8.65,-3,4,-3,0)[0]>-9.14)
for(const x of [6.5,6.6,6.93])route([[0,7.2,0],[x,7.2,0],[x,10.14,.68],[0,10.14,.68],[-x,10.14,.68],[-x,7.2,0],[0,7.2,0]])
route([[0,4.35,0],[12.25,4.35,0],[12.25,-2,0],[8.46,-2,0]])
route([[0,-50,-5],[0,-30,-5],[13.3,-30,-5],[13.3,-28,-5],[17.1,-28,-5],[17.1,-17.35,-5]])
for(const [name,,x,y,z] of b.stops)assert.equal(b.ground(x,y,z),z,name)
assert.equal(b.ground(0,2,0),0)
assert.equal(b.ground(0,2,8),8)
assert.ok(b.walk(9.2,-13,1.83,-4,0)[0]>7.94)
assert.ok(b.walk(0,7,0,0,3)[1]<8.11)
assert.ok(b.acoustics(0,-50,-5)[0]<b.acoustics(0,-30,-5)[0])
assert.ok(b.acoustics(0,-30,-5)[0]<b.acoustics(0,4,0)[0])
let state
const hub=room.authority(tracks,b.ground)
for(let i=0;i<15;i++)hub.join({name:'Test'+i},m=>{if(m.t==='state')state={people:m.people,stages:m.stages,...m.stages[0]}})
assert.equal(state.people.length,15)
for(const p of state.people){
 assert.equal(p.z,-5)
 assert.equal(b.ground(p.x,p.y,p.z),-5)
 route([[p.x,p.y,p.z],[p.x,-30,-5],[-9.2,-30,-5],[-9.2,-8.4,0],[0,-8.4,0]])
}
for(const [i,[name,,x,y,z]] of b.stops.entries()){
 const hall=i===3?0:i===5?1:i===6?2:-1
 assert.equal(b.deckHall({x,y,z}),hall,name)
 if(hall===-1){
  hub.recv(1,{t:'move',x,y,z,yaw:0})
  hub.recv(1,{t:'booth'})
  assert.ok(state.stages.every(s=>s.dj===null),name)
 }
}
for(let id=1;id<=15;id++){
 hub.recv(id,{t:'move',x:0,y:2,z:0,yaw:0})
 hub.recv(id,{t:'booth'})
}
assert.equal(state.dj,1)
assert.equal(state.queue.length,14)
for(const {x,y,z} of state.people)assert.equal(b.ground(x,y,z),.68)
hub.recv(1,{t:'release'})
assert.equal(state.dj,2)
assert.equal(state.people[1].yaw,Math.PI)
console.log('PASS Berlin • 62 tread/landing surfaces, round trips to all rooms, both DJ stairs, 15 guests, DJ queue and handoff')

// Verify every prop range has a placement in the club.
const Haven=require('./haven.js')
const props=gunzipSync(readFileSync(__dirname+'/berlin-props.bin'))
let end=0
for(const {model,first,count,places} of b.props(Haven)){
 assert.equal(first,end)
 assert(count>0 && count%3===0 && places.length>0)
 for(const row of places)assert(row.length===5&&row.every(Number.isFinite)&&Math.hypot(row[3],row[4])>0)
 end+=count
 for(let p=first*14;p<end*14;p+=42){
  const id=props[p+9]
  assert(id>=40&&id<=70&&id!==55&&id!==58)
  assert.equal(id,props[p+23]);assert.equal(id,props[p+37])
 }
}
assert.equal(props.length,end*14)

const levels=room.authority(tracks,b.ground)
let poses
levels.join({},msg=>{if(msg.t==='poses')poses=msg.people})
levels.join({},()=>{})
const stairZ=b.ground(0,2,8)
for(const [id,z] of [[1,0],[2,stairZ]])levels.recv(id,{t:'move',x:0,y:2,z,yaw:0})
levels.tick()
assert.deepEqual(poses.map(p=>p.z),[0,stairZ])
// Compare the exported poster corners with the actual light strip on every pillar.
const columns=[]
for(const side of [-1,1]){
 for(const y of [-6.87,-3.6,1.6,6])columns.push({x:7.12*side,y:y-.45,base:0})
}
for(const c of columns){c.ink=[];c.light=[]}
for(let i=0;i<mesh.length;i+=14){
 const m=mesh[i+9]
 if(![16,28,30,36].includes(m))continue
 const [x,y,z]=[0,2,4].map(d=>mesh.readInt16LE(i+d)/480)
 for(const c of columns){
  if(Math.abs(x-c.x)>.31||Math.abs(y-c.y)>.05||z<c.base||z>c.base+3.99)continue
  if(m===36&&z<c.base+2.6)c.ink.push([y,z])
  else if(m!==36&&Math.abs(x-c.x)<.04)c.light.push([y,z])
 }
}
for(const c of columns){
 assert.equal(c.ink.length,c.base?6:18)
 assert.ok(c.light.length)
 for(const k of [0,1])assert.ok(Math.max(...c.ink.map(a=>a[k]))<Math.min(...c.light.map(a=>a[k])))
}
console.log('PASS posters in front of and below the strips on all 8 columns')

// A sit target must land on a real seat surface in the instanced or procedurally built mesh.
const furniture=b.props(Haven).filter(p=>['painted_wooden_bench','wooden_picnic_table','sofa_02'].includes(p.model))
const sitting=b.seats.filter(s=>['Klobar','Upstairs','Picnic','Garderobe','Main Floor','Sunroom'].includes(s.name))
assert.equal(sitting.length,49)
const expanded=Buffer.from(require('./annex.js')(mesh,b.annex)),cushions=[]
for(let i=0;i<expanded.length;i+=42){
 if(expanded[i+9]!==85||Math.abs(expanded.readInt8(i+8))<124)continue
 cushions.push([i,i+14,i+28].map(j=>[0,2,4].map(k=>expanded.readInt16LE(j+k)/480)))
}
let precast=0
for(const seat of sitting){
 let supported=cushions.some(tri=>{
  if(tri.some(v=>Math.abs(v[2]-seat.z-seat.height)>.005))return false
  const cross=tri.map(([x,y],j)=>{
   const [u,v]=tri[(j+1)%3]
   return (x-seat.x)*(v-seat.y)-(y-seat.y)*(u-seat.x)
  })
  return cross.every(v=>v>=-1e-6)||cross.every(v=>v<=1e-6)
 })
 if(supported)precast++
 for(const {first,count,places} of furniture)for(const [x,y,z,u,v] of places){
  if(seat.z!==z||Math.hypot(seat.x-x,seat.y-y)>2)continue
  const scale=Math.hypot(u,v)
  for(let i=14*first;i<14*(first+count);i+=42){
   if(props.readInt8(i+8)<110)continue
   const pts=[i,i+14,i+28].map(j=>{
    const [a,d,h]=[0,2,4].map(k=>props.readInt16LE(j+k)/4096)
    return [x+u*a-v*d-seat.x,y+v*a+u*d-seat.y,h*scale]
   })
   if(pts.some(p=>Math.abs(p[2]-seat.height)>.025))continue
   const cross=pts.map(([a,d],k)=>a*pts[(k+1)%3][1]-d*pts[(k+1)%3][0])
   if(cross.every(t=>t>=-1e-8)&&cross.some(t=>t>1e-8)){supported=true;break}
  }
 }
 assert.ok(supported,'No seat surface at '+seat.name+' '+seat.id)
}
assert.equal(precast,27)
console.log('PASS 49 seat anchors on benches, picnic tables and added sofas')

for(const [i,[name,,x,y,z]] of b.stops.entries())assert.equal(b.zone(x,y,z),i,name)

// Check the exported wall faces above the three changes of ceiling height.
for(const [x,y,z] of [[-3.9,-17.2,10.65],[-9.2,-19,1.73],[9.2,-10,8.05]]){
 let covered=false
 for(let i=0;i<mesh.length;i+=42){
  if(Math.abs(mesh.readInt16LE(i+2)/480-y)>.11||Math.abs(mesh.readInt8(i+7))<125)continue
  const p=[0,14,28].map(k=>[mesh.readInt16LE(i+k)/480-x,mesh.readInt16LE(i+k+4)/480-z])
  const edges=p.map(([a,b],k)=>a*p[(k+1)%3][1]-b*p[(k+1)%3][0])
  if(edges.every(e=>e>=-1e-6)||edges.every(e=>e<=1e-6)){covered=true;break}
 }
 assert.ok(covered,'Missing stair header at '+[x,y,z])
}

// Each bank of internal mirrors should be directly above its WebGL beam origin.
const banks=new Set()
for(let i=0;i<mesh.length;i+=14){
 const j=mesh[i+9]-22
 if(j<0||j>3)continue
 const [x,y,z]=[0,2,4].map(d=>mesh.readInt16LE(i+d)/480)
 assert.ok(Math.abs(x-(j%2?2:-2))<.35&&Math.abs(y-(j<2?-3.86:3.86))<.35)
 assert.ok(z>=11.93&&z<12.36)
 banks.add(j)
}
assert.equal(banks.size,4)
