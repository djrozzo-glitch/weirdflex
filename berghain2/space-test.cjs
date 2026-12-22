const assert=require('node:assert/strict')
const {speakerField,bearing}=require('node:vm').runInNewContext(
 require('node:fs').readFileSync('space.js','utf8')+';({speakerField,bearing})')
assert.ok(bearing(0,0,0,4,0)>.9)
assert.ok(bearing(0,0,Math.PI/2,0,4)<-.9)
for(const [hall,x,y,z] of [[0,3,8,0],[1,8.5,-35,4]]){
 const near=speakerField(hall,x,y,z,0),far=speakerField(hall,x,0,z,0)
 assert.ok(near.gain>far.gain&&near.send<far.send)
 assert.ok(near.pan>.1)
 assert.ok(Math.abs(near.pan+speakerField(hall,x,y,z,Math.PI).pan)<1e-8)
}
for(const hall of [0,1])for(const x of [9.67,0,4.05,15])for(const y of [-20,-35.21,8.91]){
 const f=speakerField(hall,x,y,1,1)
 assert.ok(Math.abs(f.pan)<1&&f.gain>0&&f.gain<1.2&&f.send<=.15)
}
