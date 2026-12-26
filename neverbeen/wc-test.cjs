const assert=require('node:assert/strict')
const B=require('./berlin.js'),Room=require('./room.js'),tracks=require('./tracks.js')
const {rooms,cubicles,travel,stall}=B.wc
const {readFileSync}=require('node:fs'),{gunzipSync}=require('node:zlib')
// Test the final render mesh. The packed file still contains the retired cubicles.
const shell=require('./geometry.js')(gunzipSync(readFileSync(__dirname+'/berlin.bin')),14)
const mesh=Buffer.from(require('./annex.js')(shell,B.annex))
const finish=rooms.map(()=>new Set())
const gear=[new Set(),new Set()]
const panels=cubicles.map(()=>new Set()),stairs=new Set()
for(let i=0;i<mesh.length;i+=14){
 const x=mesh.readInt16LE(i)/480,y=mesh.readInt16LE(i+2)/480,z=mesh.readInt16LE(i+4)/480
 if(Math.abs(x-9.2)<1.64&&y<-10&&y>-17.21&&mesh.readInt8(i+8)===126)stairs.add(z)
 const m=mesh[i+9]
 if(m>=102&&m<=117){
  const r=rooms[+(z>4)]
  assert.ok(x>=r.lo-.001&&x<=r.hi+.001&&y< -10&&y> -17.2&&z>=r.z-.005&&z<r.z+3.4)
  finish[r.index].add(m)
 }
 if(m===36||m===58||!mesh.readUInt16LE(i+10))continue
 // The first door starts at 1/32. Smaller tags belong to the two DJ booths.
 if(mesh.readUInt16LE(i+10)/65535<.02){
  const tag=mesh.readUInt16LE(i+10)/256,level=mesh.readUInt16LE(i+12)/65535
  const hall=Number(z>4),localX=x
  assert.ok([1,2,3].includes(tag))
  assert.ok(Math.abs(y-(hall?7.86:9.21))<.32&&Math.abs(z-(hall?9.23:1.9))<.08)
  if(tag===1){
   assert.ok(level===0||level===1)
   assert.ok(Math.abs(localX-.068-(level?1.222:-1.222))<.065)
   gear[hall].add('label'+level)
  }else{
   assert.ok(Math.abs(localX)<.183)
   gear[hall].add(tag+':'+Math.floor(level*13))
  }
  continue
 }
 const id=Math.round(mesh.readUInt16LE(i+10)*32/65535)-1
 const c=cubicles[id]
 assert.ok(m>=102&&m<=117,'Retired door or decal left in mesh')
 assert.ok(Math.abs(c.y-y)<.20&&Math.abs(z-c.z)<2.48&&Math.abs(c.x-x)<.62)
 panels[id].add(Math.round((mesh.readUInt16LE(i+12)/65535-.5)*300*c.s))
}
for(const set of finish)for(const id of [102,103,106,107,108,113,116,117])assert.ok(set.has(id))
assert.ok(finish[1].has(109)&&!finish[0].has(109))
for(const booth of gear)assert.equal(booth.size,2+2*13)
for(const p of panels)assert.deepEqual([...p].sort((a,b)=>a-b),[-118,-59])
for(let n=1;n<=24;n++)assert.ok(stairs.has(n/6))
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
function route(steps){
 for(const path of [steps,[...steps].reverse()]){
  let p=path[0]
  assert.equal(B.ground(...p),p[2])
  for(const a of path.slice(1)){
   const q=B.walk(...p,a[0]-p[0],a[1]-p[1])
   assert(dist(q,a)<.00001,'Blocked at '+q+' on '+p+' to '+a)
   p=q
  }
 }
}
const main=[-4.05,-12,0],pano=[.64,-12,8]
route([[0,-8.25,0],[-4.05,-8.25,0],main])
route([[-3.9,-8,8],[.64,-8,8],pano])
const {island}=B.wc
assert.ok(Number.isNaN(B.ground(island.x,-10-island.d,8)))
route([pano,[1.95,-12,8],[1.95,-10.85,8],[4.58,-10.85,8]])
route([pano,[1.95,-12,8],[1.95,-13.22,8],[4.58,-13.22,8]])
for(const {X,Y,z} of B.seats.filter(s=>s.name==='Upstairs'))route([pano,[pano[0],Y,z],[X,Y,z]])
for(const [i,r] of rooms.entries()){
 const start=[main,pano][i]
 assert.equal(B.zone(...start),7+i)
 assert.equal(B.hallAt({x:r.x,y:start[1],z:r.z}),+(i===1))
 const music=B.acoustics(...start),outside=B.acoustics(r.entry,r.y+r.s*.6,r.z)
 assert(music[0]<outside[0]&&music[1]<outside[1])
 for(const c of cubicles.filter(c=>c.room===i)){
  const hall=[c.x,c.y+c.s*1.07,c.z],inside=[c.x,c.y-c.s*1.06,c.z]
  travel[c.id]=0
  route([start,[start[0],hall[1],r.z],hall])
  assert.equal(B.wc.nearDoor({x:hall[0],y:hall[1],z:r.z}),c)
  assert.ok(Number.isNaN(B.ground(c.x,c.y,c.z)))
  assert(!B.walkable(c.x,hall[1],c.x,inside[1],c.z))
  assert(!B.walkable(c.x,inside[1],c.x,hall[1],c.z))
  assert.equal(stall({x:c.x,y:inside[1],z:r.z}),c.id)
  const shut=B.acoustics(...inside)
  travel[c.id]=1
  const open=B.acoustics(...inside)
  assert(shut[0]<open[0]&&shut[1]<open[1])
  route([hall,inside])
  assert.equal(B.hallAt({x:c.x,y:c.y,z:c.z}),+(i===1))
  assert(!B.walkable(c.x,inside[1],c.x+1.85,inside[1],c.z))
  travel[c.id]=+c.initial
 }
}
let now=1000
const hub=Room.authority(tracks,B.ground,()=>now)
function join(){
 const log=[]
 const id=hub.join({},m=>log.push(structuredClone(m)))
 return {id,last:()=>log.at(-1),move:(c,d)=>hub.recv(id,{t:'move',x:c.x,y:c.y+c.s*d,z:c.z,yaw:0}),
  slide:(c,open)=>{now+=500;hub.recv(id,{t:'slide',id:c.id,open})}}
}
const a=join(),b=join(),c=cubicles[1]
a.slide(c,true)
assert.equal(b.last().doors[c.id],false)
a.move(c,1);a.slide(c,true)
assert.equal(b.last().doors[c.id],true)
a.move(c,0);a.slide(c,false)
assert.equal(a.last().t,'blocked')
a.move(c,-1);a.slide(c,false)
assert.equal(b.last().doors[c.id],false)
const late=join()
assert.equal(late.last().doors[c.id],false)
b.move(c,1);b.slide(c,true)
assert.equal(b.last().t,'blocked')
a.move(c,-.35)
a.slide(c,true)
assert.equal(b.last().doors[c.id],true)
hub.leave(a.id)
b.slide(c,false)
assert.equal(late.last().doors[c.id],false)
console.log('PASS · two WC routes, Panorama stair, 9 paired doors, occupancy, late join and muffling')
