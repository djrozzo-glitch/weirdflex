const assert=require('node:assert/strict')
const B=require('./berlin'),create=require('./outings')
const {trips,sample,local}=create(B),late=create(B)
const bars=new Set(),visits=new Set(),staff=new Set()
for(const [i,p] of trips){
 const at=t=>sample(i,t-p.offset+p.period)
 const [x,y,z]=B.guests[i]
 assert.ok(!B.guests[i][4])
 for(const step of p.steps){
  const [a,b,c]=step.from,[X,Y,Z]=step.to
  const q=B.walk(a,b,c,X-a,Y-b)
  assert.ok(Math.hypot(q[0]-X,q[1]-Y,q[2]-Z)<.01)
  if(step.action==='visit'){
   const guest=at(step.start+1)
   assert.ok(guest.dance&&guest.cup)
   visits.add(z+'>'+guest.z)
  }
 }
 assert.ok(at(p.pickup-1.8).signal>.9)
 assert.ok(!at(p.pickup-.1).cup)
 const order=at(p.pickup+1.6)
 assert.equal(B.barAt(order),p.bar)
 assert.ok(order.counter&&order.take>0&&order.cup&&order.reach>.9)
 bars.add(p.bar)
 staff.add(order.server)
 const returning=at(p.pickup+3.5)
 assert.ok(returning.walk&&returning.cup)
 const dance=p.steps.at(-1),home=at(dance.start+.17*dance.duration+.8)
 assert.ok(home.dance&&home.sip>.9&&home.cup)
 assert.deepEqual([home.x,home.y,home.z],[x,y,z])
 assert.ok(!at(p.period-.1).cup)
 const t=1798040000+p.pickup-p.offset
 assert.deepEqual(sample(i,t),late.sample(i,t))
}
assert.deepEqual(visits,new Set(['0>4','4>0']))
assert.equal(bars.size,5)
const j=B.walkers.findIndex(w=>w?.server!=null),w=B.walkers[j]
const regular=local(j,w.duration-w.offset+3)
assert.ok(regular.counter&&regular.cup&&regular.serve>.9)
staff.add(regular.server)
assert.equal(staff.size,B.barStaff.length)
// Sample the full common cycle of the seven dance-floor routes.
const last=new Map()
for(let tick=0;tick<4800;tick++){
 const t=tick/10,actors=[]
 for(const i of trips.keys()){
  const h=sample(i,t)
  assert.ok([h.x,h.y,h.z,h.yaw,h.stride].every(Number.isFinite))
  const prev=last.get(i)||h
  assert.ok(Math.hypot(prev.x-h.x,prev.y-h.y,prev.z-h.z)<.25)
  last.set(i,h)
  actors.push(h)
 }
 B.walkers.forEach((v,i)=>actors.push({z:-5,...local(i,t)}))
 for(let a=0;a<trips.size;a++)for(let b=a+1;b<actors.length;b++){
  const h=actors[a],p=actors[b]
  assert.ok(Math.hypot(p.x-h.x,p.y-h.y,p.z-h.z)>.58)
 }
}
console.log('PASS cross-hall visits, five bars, handoffs, return dances, route clearance and shared clock')
