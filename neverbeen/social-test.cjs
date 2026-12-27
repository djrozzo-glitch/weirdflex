const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Berlin=require('./berlin'),o=require('./outings')(Berlin)
assert.equal(o.company.size,49)
assert.equal(o.circles.length,17)
let moving=0,smokers=0
for(const [id,{group,smoker}] of o.company){
 const [x,y,z]=o.crowd[id]
 let moved=false,prev
 for(let k=0;k<500;k++){
  const h=o.converse(id,k/10),u=h.x??x,v=h.y??y
  assert.equal(Berlin.ground(u,v,z),z,id)
  assert.equal(Berlin.zone(u,v,z),group.zone)
  if(prev)assert(Math.hypot(u-prev[0],v-prev[1])<.1)
  prev=[u,v]
  if(h.walk)moved=true
  if(h.puff!=null)assert.equal(group.zone,6)
 }
 if(moved)moving++
 if(smoker)smokers++
}
assert.equal(moving,11);assert.equal(smokers,3)
const starts=[]
const param=()=>({setTargetAtTime(v){this.value=v}})
function node(){
 return {gain:param(),pan:param(),frequency:param(),Q:param(),delayTime:param(),playbackRate:param(),
  connect(next){this.next=next;return next},stop(){this.stopped=true},start(t,offset,duration){
   if(this.buffer?.speech)starts.push({t,offset,duration,source:this})
  }}
}
const ac={currentTime:0,createGain:node,createStereoPanner:node,createBiquadFilter:node,
 createBufferSource:node,createBuffer(){return {getChannelData(){return []}}},decodeAudioData:b=>b}
const make=vm.runInNewContext(fs.readFileSync(__dirname+'/space.js','utf8')+';clubSpace',
 {Berlin,fetch:async url=>({arrayBuffer:()=>({speech:url.includes('asides')})})})
const space=make(ac,node(),node(),[])
const visit=(t,x=3,y=-32,z=-5,yaw=0)=>{ac.currentTime=t;space.update(x,y,z,yaw,false,o.circles)}
space.volume(1)
visit(1,3,-32,0);assert.equal(starts.length,0)
visit(2)
setImmediate(()=>{
 visit(3);visit(3.1)
 assert.equal(starts.length,2)
 const src=starts[0].source,pan=src.next.pan
 const right=pan.value
 visit(3.2,3,-32,-5,Math.PI);assert(right*pan.value<0)
 visit(4,3,-32,0);assert(src.stopped)
 visit(15);assert.equal(starts.length,2)
 visit(16,18.55,-19.4);assert.equal(starts.length,4)
 space.volume(0);assert(starts[2].source.stopped)
 visit(90);assert.equal(starts.length,4)
 space.volume(1);visit(91);assert.equal(starts.length,6)
 assert.notEqual(starts[4].offset,starts[0].offset)
 space.stop();assert(starts[5].source.stopped)
 console.log('PASS groups, walks, garden smoking, dialogue proximity, stereo, cooldown and mute')
})
