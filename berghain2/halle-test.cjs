const assert=require('node:assert/strict'),B=require('./berlin.js')
for(const x of [-9.5,0,9.5]){
 for(const y of [14,20,28])for(const z of [0,-5])assert.ok(Number.isNaN(B.ground(x,y,z)))
}
assert.ok(!B.stops.some(([name])=>/Halle|Säule|Kantine/.test(name)))
assert.ok(Number.isNaN(B.ground(0,-6,-5))||B.ground(0,-6,-5)!==-5)
assert.ok(B.wall({x:2,y:-27,z:-5},{x:2,y:-27,z:4}))
assert.equal(B.wall({x:9,y:-30,z:-5},{x:14,y:-30,z:-5}),false)
