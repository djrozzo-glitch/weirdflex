const assert=require('node:assert/strict')
const zlib=require('node:zlib'),fs=require('node:fs')
const B=require('./berlin'),Room=require('./room'),tracks=require('./tracks')
const raw=require('./geometry')(zlib.gunzipSync(fs.readFileSync(__dirname+'/berlin.bin')),14)
const mesh=Buffer.from(require('./annex')(raw,B.annex))
function route(points){
 for(const path of [points,points.slice().reverse()]){
  let p=path[0]
  assert.equal(B.ground(...p),p[2])
  for(const [x,y,z] of path.slice(1)){
   const n=Math.ceil(Math.hypot(x-p[0],y-p[1])/.053)
   const dx=(x-p[0])/n,dy=(y-p[1])/n
   for(let i=0;i<n;i++){
    const q=B.walk(...p,dx,dy)
    assert.ok(Math.hypot(q[0]-p[0]-dx,q[1]-p[1]-dy)<1e-5,'Blocked at '+p+' to '+[x,y,z])
    assert.ok(Math.abs(q[2]-p[2])<=.18)
    assert.equal(B.ground(...q),q[2])
    p=q
   }
   assert.equal(p[2],z)
  }
 }
}
// The WC and the lounge share a footprint, but have separate doors.
route([[3,-6,8],[6.22,-6,8],[6.22,-16.13,11.65],[2.62,-16.13,11.65],[2.62,-13.62,11.65]])
route([[0,-50,-5],[0,-30,-5],[3.24,-30,-5],[3.24,-23.32,-5]])
route([[11,-30,-5],[13.3,-30,-5],[13.3,-28,-5],[17,-28,-5],[17,-17.35,-5]])
const stairTops=new Set()
for(let i=0;i<mesh.length;i+=42){
 if(mesh[i+9]!==5||mesh.readInt8(i+8)!==126||mesh.readInt16LE(i)!==Math.round(5.73*480))continue
 stairTops.add(mesh.readInt16LE(i+4))
}
const [a,b,,,z,Z,count]=B.summer.flight
for(let i=1;i<=count;i++){
 const h=z+(Z-z)*(i/count)
 assert.ok(stairTops.has(Math.round(h*480)))
 assert.equal(B.ground(6.22,a+(b-a)*(i-.5)/count,h),h)
}
const stop=B.stops[12]
assert.equal(B.ground(...stop.slice(2,5)),Z)
assert.equal(B.hallAt({x:3,y:-14,z:Z}),1)
assert.equal(B.deckHall({x:3,y:-14,z:Z}),-1)
const gear=require('./summer').gardenGear(mesh)
assert.ok(gear.count>90000&&gear.first>0)
const garden=Room.consoles[2]
assert.equal(garden.waitingSpots.length,14)
for(const p of [garden.booth,...garden.waitingSpots]){
 assert.equal(B.ground(p.x,p.y,p.z),-5)
 assert.equal(B.deckHall(p),2)
 assert.equal(B.hallAt(p),2)
 assert.ok(garden.near(p))
}
assert.equal(garden.booth.yaw,0)
assert.ok(garden.booth.y<B.summer.decks[1])
let state
const hub=Room.authority(tracks,B.ground,()=>1000)
const players=Array.from({length:15},()=>hub.join({},m=>{
 if(m.t==='state'||m.t==='poses')state={...state,...structuredClone(m)}
}))
const move=(id,x,y,z)=>hub.recv(id,{t:'move',x,y,z,yaw:0})
const ticket=id=>state.people.find(p=>p.id===id).ticket
const [main,up,dj,guest]=players
hub.recv(dj,{t:'coat'})
assert.ok(!ticket(dj))
for(const id of [dj,guest]){
 move(id,3.2,-23.4,-5)
 hub.recv(id,{t:'coat'})
 assert.ok(ticket(id))
}
assert.notEqual(ticket(dj),ticket(guest))
hub.recv(guest,{t:'coat'})
assert.ok(!ticket(guest))
for(const [hall,stop] of [3,5,6].entries()){
 move(players[hall],...B.stops[stop].slice(2,5))
 hub.recv(players[hall],{t:'booth',hall})
}
assert.deepEqual(state.stages.map(s=>s.dj),[main,up,dj])
move(guest,17,-22,-5)
hub.recv(guest,{t:'booth',hall:2})
assert.deepEqual(state.stages[2].queue,[guest])
hub.recv(dj,{t:'release',hall:2})
assert.deepEqual(state.stages.map(s=>s.dj),[main,up,guest])
hub.recv(dj,{t:'coat'})
assert.ok(ticket(dj))
move(dj,3.2,-23.4,-5)
hub.recv(dj,{t:'coat'})
assert.ok(!ticket(dj))
console.log('PASS · Sunroom access, 21 treads, cloakroom tickets, garden stage, three DJs and handoff')
