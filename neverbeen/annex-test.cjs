const assert=require('node:assert/strict')
const fs=require('node:fs'),zlib=require('node:zlib')
const B=require('./berlin.js')
const raw=require('./geometry.js')(zlib.gunzipSync(fs.readFileSync(__dirname+'/berlin.bin')),14)
const mesh=require('./annex.js')(raw,B.annex)
assert.equal(mesh.length%42,0)
const materials=new Set()
for(let i=9;i<mesh.length;i+=42)materials.add(mesh[i])
for(let i=74;i<=84;i++)assert.ok(materials.has(i))
function route(points){
 for(const path of [points,points.slice().reverse()]){
  let [x,y,z]=path[0]
  assert.equal(B.ground(x,y,z),z)
  for(const [a,b,h] of path.slice(1)){
   const count=Math.ceil(Math.hypot(a-x,b-y)/.059)
   const dx=(a-x)/count,dy=(b-y)/count
   for(let i=0;i<count;i++){
    const [X,Y,Z]=B.walk(x,y,z,dx,dy)
    assert.ok(Math.hypot(X-x-dx,Y-y-dy)<.00001,'Blocked at '+[x,y,z]+' to '+[a,b,h])
    assert.equal(B.ground(X,Y,Z),Z)
    assert.ok(Math.abs(Z-z)<=.181)
    x=X;y=Y;z=Z
   }
   assert.equal(z,h)
  }
 }
}
route([[0,-34,-5],[0,-28,-5],[-9.2,-28,-5],[-9.2,-9.4,0]])
assert.ok(Number.isNaN(B.ground(-5.4,-25,-5)))
route([[7.99,-2.36,0],[12.35,-2.36,0],[12.35,-7.65,0],[20.26,-7.65,4.45],
 [20.26,-5.27,4.45],[18.08,-5.27,4.45],[18.08,-2.25,4.45]])
route([[8.22,4.32,0],[9.36,4.32,0],[9.36,13.18,0],[1.28,13.18,4],
 [1.28,15.61,4],[9.42,15.61,8],[9.42,11.06,8],[5.74,11.06,8],[5.74,9.1,8],
 [2.83,9.1,8],[2.83,2,8]])
for(const x of B.annex.podiums){
 route([[x,-2.2,0],[x,-.86,.54],[x,.62,0]])
 route([[x-1.42,-.86,0],[x,-.86,.54],[x+1.42,-.86,0]])
 assert.equal(B.deckHall({x,y:-.86,z:.54}),0)
}
for(const i of [4,10,11]){
 const [name,,x,y,z]=B.stops[i]
 assert.equal(B.zone(x,y,z),i,name)
 assert.equal(B.ground(x,y,z),z)
 assert.equal(B.deckHall({x,y,z}),-1)
}
for(const [x,y,z] of [[6,13,1.5],[1,15,4],[8.65,15,8],[5.75,11.1,8],[18,-2.25,4.45]]){
 const [cut,gain]=B.acoustics(x,y,z)
 assert.ok(cut<=1200&&gain<.25)
}
assert.equal(B.blend(1,14,4),.5)
assert.equal(B.blend(15,-3,4.45),0)
assert.equal(B.barAt({x:18.08,y:-2.25,z:4.45}),'Eisbar')
assert.equal(B.barAt({x:12.45,y:-2.25,z:0}),'Glasbar')
assert.equal(B.barAt({x:18.08,y:-7.65,z:4.45}),null)
assert.ok(!B.walkable(6,11.1,6,13.1,8))
assert.ok(!B.walkable(11.98,-7.65,11.98,-5.27,4.45))
assert.ok(!B.walkable(6,13.07,6,15.61,1.5))
console.log('PASS packed openings, round trips, gallery café, podiums, stair landings and sound zones')
