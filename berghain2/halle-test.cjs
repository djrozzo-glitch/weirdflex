const assert=require('node:assert/strict'),B=require('./berlin.js')
for(const sign of [-1,1]){
 let p=[9.5,8,0]
 function go(x,y,z){
  p=B.walk(...p,x-p[0],y-p[1])
  assert.ok(Math.hypot(p[0]-x,p[1]-y,p[2]-z)<.001,p.join(','))
 }
 go(9.5,14,0);go(sign*9.5,14,0);go(sign*9.5,28,-5)
 go(0,28,-5);go(0,17,-5);go(0,28,-5)
 go(sign*9.5,28,-5);go(sign*9.5,14,0);go(9.5,14,0);go(9.5,8,0)
}
for(const x of [-5,0,5]){
 assert.ok(Number.isNaN(B.ground(x,20,0)))
 assert.equal(B.ground(x,20,-5),-5)
 assert.equal(B.wc.washroom(x,20,-5),null)
}
assert.equal(B.zone(9,28,-5),11)
assert.equal(B.zone(9,15,0),10)
assert.ok(B.acoustics(9,30,0)[1]<B.acoustics(9,14,0)[1])
