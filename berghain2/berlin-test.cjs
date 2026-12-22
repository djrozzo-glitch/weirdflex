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
for(const [x,y,z,steps,rise] of [[-14.4,-3,-5,30,1/6],[6.6,8.71,0,4,.17],[-6.6,8.71,0,4,.17]]){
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
 const x=5.9-.3*i,z=(i+1)/6
 assert.equal(b.ground(x-.15,-8.6,z),z)
 assert(gallery.some(([a,c,h])=>Math.abs(a-x)<.002&&Math.abs(c+8.6)<.002&&Math.abs(h-z)<.002))
}
for(const y of [-9.36,-8.6,-7.84])route([[0,7.4,0],[0,-6,0],[6.18,-6,0],[6.18,y,0],[-17.5,y,4],[-17.5,5,4]])
for(const x of [6.5,6.6,6.93])route([[0,7.2,0],[x,7.2,0],[x,10.14,.68],[0,10.14,.68],[-x,10.14,.68],[-x,7.2,0],[0,7.2,0]])
route([[0,4.35,0],[12.25,4.35,0],[12.25,-2,0],[8.46,-2,0]])
route([[0,-12.63,-5],[5.3,-12.63,-5],[5.3,-9.6,-5],[5.3,-14,-5],[29.6,-14,-5],[29.6,-2,-5]])
for(const [name,,x,y,z] of b.stops)assert.equal(b.ground(x,y,z),z,name)
assert.equal(b.ground(4.79,-9.6,-5),-5)
assert.ok(Number.isNaN(b.ground(4.79,-9.6,0)))
route([[0,7.21,0],[0,-9.41,0]])
assert.ok(b.walk(2,-8.6,2.33,0,4)[1]< -7.68)
assert.ok(b.walk(0,7,0,0,3)[1]<8.11)
assert.ok(b.walk(8.5,-1,-5,0,3)[1]<-.96)
assert.ok(b.acoustics(-36.7,-5.5,-5)[0]<b.acoustics(0,-14,-5)[0])
assert.ok(b.acoustics(0,-14,-5)[0]<b.acoustics(0,4,0)[0])
let state
const hub=room.authority(tracks,b.ground)
for(let i=0;i<15;i++)hub.join({name:'Test'+i},m=>{if(m.t==='state')state={people:m.people,stages:m.stages,...m.stages[0]}})
assert.equal(state.people.length,15)
for(const p of state.people){
 assert.equal(p.z,-5)
 assert.equal(b.ground(p.x,p.y,p.z),-5)
 route([[p.x,p.y,p.z],[-14.4,p.y,-5],[-14.4,7.63,0],[0,7.63,0]])
}
for(const [i,[name,,x,y,z]] of b.stops.entries()){
 const hall=i===3?0:i===5?1:-1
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
console.log('PASS Berlin • 92 tread/landing surfaces, round trips to all rooms, both DJ stairs, 15 guests, DJ queue and handoff')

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

// Cross the high end of the main stairs from both sides, beneath the rails.
for(const y of [-5.4,-4.75,-4.12,-2.36,-1.45]){
 route([[4.79,-9.6,-5],[4.79,y,-5],[0,y,-5],[-5.21,y,-5]])
 assert.equal(b.zone(0,y,-5),2)
 assert.equal(b.ground(2.26,y,-5),-5)
 assert.equal(b.ground(2.26,y,0),0)
}
route([[4,-6,-5],[-2,-6,-5]])
route([[0,-4,-5],[0,-8,-5]])
assert.ok(b.walk(0,-4,-5,0,4)[1]<=-1.32)
const levels=room.authority(tracks,b.ground)
let poses
levels.join({},msg=>{if(msg.t==='poses')poses=msg.people})
levels.join({},()=>{})
const stairZ=b.ground(0,-4.75,0)
for(const [id,z] of [[1,-5],[2,stairZ]])levels.recv(id,{t:'move',x:0,y:-4.75,z,yaw:0})
levels.tick()
assert.deepEqual(poses.map(p=>p.z),[-5,stairZ])
console.log('PASS lower crossing, headroom, railings and simultaneous guests above and below')

// Enter the space under the upper landing from both open sides.
route([[-9.6,5,0],[-9.6,-2.2,0],[-6,-2.2,0]])
route([[-10.6,4.2,0],[-10.6,.7,0],[-6,.7,0]])
route([[-9.6,-2,0],[-9.6,-11,0]])
assert.equal(b.ground(-9.6,-8.6,4),4)
assert.equal(b.deckHall({x:-9.6,y:-8.6,z:4}),-1)
assert.equal(b.deckHall({x:-9.6,y:1,z:0}),0)
assert.equal(b.deckHall({x:2.4,y:-8.6,z:2}),-1)
console.log('PASS Panorama underpass and hall-specific deck access')

// Compare the exported poster corners with the actual light strip on every pillar.
const columns=[]
for(const side of [-1,1]){
 for(const x of [3.68,7.36])for(const y of [-16,-11.4,-7.3,-3.3])
  columns.push({x:x*side,y:y-.39,base:-5})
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
console.log('PASS posters in front of and below the strips on all 24 columns')

// A sit target must land on a real plank in the deployed instanced mesh.
const furniture=b.props(Haven).filter(p=>['painted_wooden_bench','wooden_picnic_table'].includes(p.model))
const sitting=b.seats.filter(s=>['Klobar','Panorama','Picnic'].includes(s.name))
assert.equal(sitting.length,30)
for(const seat of sitting){
 let supported=false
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
console.log('PASS 30 seat anchors on the new Poly Haven benches and picnic tables')

route([[-25,-5.5,-5],[-15.4,-5.5,-5],[-15.4,-33,-5]])
route([[-14.4,-5.5,-5],[-14.4,-10.51,-5],[0,-10.51,-5],[0,-2,-5]])
for(const x of [-15.6,-14.4,-13.2])route([[x,-4,-5],[x,7.35,0],[-10,7.35,0]])
for(const [i,[name,,x,y,z]] of b.stops.entries())assert.equal(b.zone(x,y,z),i,name)
assert.equal(b.ground(-14.4,3,-5),-5)
assert.equal(b.ground(-14.4,3,4),4)
assert.ok(b.ground(-14.4,3,-1.6)>-2)
