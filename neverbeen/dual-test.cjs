const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const B=require('./berlin.js'),Room=require('./room.js'),tracks=require('./tracks.js')
let now=1000,state,changes=[]
const hub=Room.authority(tracks,B.ground,()=>now)
const join=()=>hub.join({},m=>{
 if(m.t==='state')state=structuredClone(m)
 if(m.t==='mix')changes.push(structuredClone(m))
})
const send=(id,t,hall,data={})=>hub.recv(id,{t,hall,...data})
const upstairs=id=>send(id,'move',1,{x:0,y:3,z:8,yaw:0})
const [main,pano,upper,lower]=Array.from({length:4},join)
for(const id of [main,lower])send(id,'move',0,{x:0,y:2,z:0,yaw:0})
send(main,'booth',0)
send(pano,'booth',1)
upstairs(pano)
upstairs(upper)
send(pano,'booth',1)
send(upper,'booth',1)
send(lower,'booth',0)
assert.deepEqual(state.stages.map(s=>[s.dj,s.queue,tracks[s.mix.decks[0].track].artist]),[[main,[lower],'Sigma Lib'],[pano,[upper],'rozzo'],[null,[],'Velvet 37']])
const mix=(id,hall,key,value,side=0)=>send(id,'mix',hall,{side,key,value})
mix(main,1,'fade',1)
mix(pano,0,'fade',1)
mix(upper,1,'fade',1)
assert.equal(changes.length,0)
mix(pano,1,'fade',.87)
mix(pano,1,'play',1,1)
mix(main,0,'bass',-5)
assert.deepEqual([...new Set(changes.map(m=>m.hall))],[1,0])
now+=6000
join()
const [down,up,garden]=state.stages.map(s=>s.mix)
assert.equal(up.fade,.87)
assert.equal(down.fade,0)
assert.equal(up.decks[0].bass,0)
assert.equal(down.decks[0].bass,-5)
assert.equal(up.decks[1].on,true)
assert.equal(down.decks[1].on,false)
assert.ok(Math.abs(Room.position(up.decks[1],now)-5.88)<1e-6)
send(pano,'release',0)
hub.leave(main)
assert.deepEqual(state.stages.map(s=>s.dj),[lower,pano,null])
send(pano,'release',1)
assert.deepEqual(state.stages.map(s=>s.dj),[lower,upper,null])
assert.deepEqual(state.stages.map(s=>s.mix),[down,up,garden])
upstairs(upper)
assert.equal(state.stages[1].dj,null)
assert.equal(state.stages[0].dj,lower)
const desk=Room.consoles[1]
const spots=[desk.booth,...desk.waitingSpots]
assert.equal(new Set(spots.map(p=>[p.x,p.y].join())).size,Room.limit)
for(const p of spots){
 assert.equal(B.ground(p.x,p.y,p.z),8)
 assert.ok(desk.near(p))
 assert.equal(B.hallAt(p),1)
}
let pos=[0,5,8]
for(const [dx,dy] of [[-3.1,0],[0,3.96],[3.1,0],[-3.1,0],[0,-3.96],[3.1,0]]){
 const [x,y]=pos
 pos=B.walk(...pos,dx,dy)
 assert.ok(Math.hypot(pos[0]-x-dx,pos[1]-y-dy)<1e-6&&pos[2]===8)
}
for(const x of [8.2,9.2,9.98])for(const direction of [1,-1]){
 let prev=direction>0?0:1
 for(let i=0;i<=144;i++){
  const j=direction>0?i:144-i,y=-17.2+Math.abs(j-72)/10,z=B.ground(j<72?x:5.3-x,y,j/18)
  const q=B.blend(j<72?x:5.3-x,y,z)
  assert.ok(Number.isFinite(z)&&(q-prev)*direction>=0&&Math.abs(q-prev)<.022)
  if(i===72)assert.ok(Math.abs(q-.5)<1e-6)
  prev=q
 }
 assert.equal(prev,direction>0?1:0)
}
assert.ok(Number.isNaN(B.ground(B.door.x,B.door.y,-5)))
assert.equal(B.ground(0,B.door.y,-5),-5)
const bundle=readFileSync(__dirname+'/club.js','utf8')
assert.ok(bundle.includes('x:entrance.x,y:entrance.y,z:entrance.z'))
assert.deepEqual(Room.consoles.map(c=>c.name),['Main Floor','Upstairs','Garten'])
console.log('PASS · simultaneous DJs, queues, late join, takeover, Upstairs access and entrance')
