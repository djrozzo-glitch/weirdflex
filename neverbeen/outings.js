// Plan a round trip for an existing dancer. Times are seconds on the room
// clock, so a late join needs neither a replay nor per-frame NPC packets.
function clubOutings(venue){
 const {guests,barStaff,ground}=venue
 const {PI,hypot,atan2,cos,sin}=Math
 const trips=new Map(),rests=new Map()
 const spot=(name,x,y)=>venue.seats.find(b=>b.name===name&&hypot(b.x-x,b.y-y)<.2)
 const breaks={
  2:[1,spot('Lounge',-3.77,-2.4),8],
  4:[3,spot('Klobar',-6.32,-12.47),10],
  6:[8,spot('Eisbar',12.18,-2.6),9],
  5:[1,spot('Picnic',14.82,-20.79),11]
 }
 function rest(h,b,u,duration){
  h.rest=b.id;h.dance=0;h.social=false
  h.sit=ease(Math.min(u,duration-u)/.82)
  const dt=u-duration*.42
  if(dt>0&&dt<1.6)h.sip=sin(PI*dt/1.6)**2
  if(dt>=1.6&&h.cup)h.cup.left=2
 }
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
 const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*ease(t)
 function plan(home,server,waypoints,offset,period,speed){
  // Choose the closest unassigned dancer on this floor.
  let i=-1,best=Infinity
  guests.forEach(([x,y,z,,still],j)=>{
   const d=hypot(x-home[0],y-home[1])
   if(!still&&z===home[2]&&!trips.has(j)&&d<best){i=j;best=d}
  })
  if(i<0)return
  const [x,y,z,yaw]=guests[i]
  const [bar,bx,by]=barStaff[server]
  const path=[[x,y,z],...waypoints]
  const [X,Y]=path.at(-1),face=atan2(bx-X,by-Y)
  let time=0,distance=0
  const steps=[]
  function add(action,duration,from,to,angle,dist=0){
   steps.push({action,start:time,duration,from,to,angle,distance,dist})
   time+=duration;distance+=dist
  }
  function travel(a,b){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const length=hypot(dx,dy,dz)
   add('walk',length/(dz?speed*.79:speed),a,b,atan2(dx,dy),length)
  }
  for(let n=1;n<path.length;n++)travel(path[n-1],path[n])
  const counter=path.at(-1)
  const pickup=time+2.6
  add('order',5.6,counter,counter,face)
  for(let n=path.length-1;n>0;n--){
   travel(path[n],path[n-1])
   const stop=path[n-1]
   if(breaks[server]?.[0]===n-1){
    const [,b,delay,...via]=breaks[server]
    const pathToSeat=[stop,...via,[b.X,b.Y,b.z]]
    for(let k=1;k<pathToSeat.length;k++)travel(pathToSeat[k-1],pathToSeat[k])
    const anchor=pathToSeat.at(-1)
    const start=time
    rests.set(b.id,t=>{const u=(t+offset)%period-start;return u>=0&&u<delay})
    add('rest',delay,anchor,anchor,b.yaw)
    for(let k=pathToSeat.length-1;k>0;k--)travel(pathToSeat[k],pathToSeat[k-1])
   }
   if(stop[3])add('visit',stop[3],stop,stop,0)
  }
  add('dance',period-time,path[0],path[0],yaw)
  const pause=steps.find(s=>s.action==='rest')
  trips.set(i,{steps,period,offset,server,bar,pickup,stood:pause?pause.start+pause.duration:Infinity})
 }
 // Separate lanes to and from Panorama. The fourth coordinate is a dance
 // break in the other hall on the way back from the counter.
 plan([4.3,.69,0],3,[
  [5.8,-2,0],[8.7,-2,0],[8.7,-9.98,0],[8.7,-17.21,4],
  [8.7,-18.05,4],[-3.4,-18.05,4],[-3.4,-17.21,4],[-3.4,-9.98,8],
  [-3.4,-8.2,8],[1.3,-5.2,8],[1.7,.8,8,18],[3.73,2.7,8]
 ],91,240,1.31)
 plan([-1.1,-1.2,8],0,[
  [-1.5,-6.8,8],[-4.3,-8,8],[-4.3,-9.98,8],[-4.3,-17.21,4],
  [-4.3,-18.96,4],[9.6,-18.96,4],[9.6,-17.21,4],[9.6,-9.98,0],
  [9.6,-1.7,0],[6,-1.7,0],[5.49,.53,0,17],[6.02,-1.98,0],
  [9.18,-2.02,0],[12.96,-2.14,0]
 ],61.5,240,1.36)
 plan([4.8,3.7,0],1,[[6.1,4.46,0],[8.46,4.48,0],[12,4.49,0],[12.97,3.54,0]],4,40,1.18)
 plan([1.3,-3.2,8],2,[[-1,-2.4,8],[3.71,-1.2,8]],15,60,1.08)
 plan([-.73,.61,0],4,[[-3.13,-2,0],[-4.05,-7.2,0],[-4.05,-12.47,0],[-2,-13.45,0],[1.56,-13.31,0]],6,80,1.13)
 plan([16.51,-19.87,-5],5,[[16.35,-18.04,-5],[17.37,-17.26,-5]],1,40,1.02)

 plan([4.65,-.86,.54],6,[
  [4.65,-2.39,0],[12.32,-2.39,0],[12.32,-7.62,0],[13.39,-7.62,0],
  [19.42,-7.62,4.45],[20.19,-7.62,4.45],[20.19,-5.23,4.45],[17.71,-4.98,4.45],[18.07,-2.25,4.45]
 ],14,120,1.15)

 function sample(i,clock){
  const {steps,period,offset,server,pickup,stood}=trips.get(i)
  const cycle=Math.floor((clock+offset)/period)
  const t=clock+offset-cycle*period
  const n=steps.findIndex(s=>t<s.start+s.duration)
  const {action,start,duration,from,to,angle,distance,dist}=steps[n]
  const u=t-start,f=u/duration,prev=steps[(n+steps.length-1)%steps.length]
  const x=from[0]+(to[0]-from[0])*f,y=from[1]+(to[1]-from[1])*f
  const z=ground(x,y,from[2]+(to[2]-from[2])*f)
  const yaw=turn(prev.angle,angle,u/Math.min(.38,duration))
  const kind=(cycle+i)%3+(barStaff[server][0]==='Eisbar'?3:0),walk=action==='walk',order=action==='order'
  const h={x,y,z,yaw,walk,stride:(distance+dist*f)*4.2,dance:walk||order?0:1+(cycle+i)%5}
  if(order)orderAt(h,server,u)
  if(t>=pickup){
   let left=3
   if(action==='dance'){
    if(breaks[server])left=2
    for(const at of (left===2?[.17,.65]:[.17,.46,.74])){
     const dt=u-at*duration
     if(dt>=0&&dt<1.6)h.sip=sin(PI*dt/1.6)**2
     if(dt>=1.6)left--
    }
   }
   if(left>0)h.cup={kind,left}
  }
  if(action==='rest')rest(h,breaks[server][1],u,duration)
  if(t>=stood&&walk)h.cup.left=2
  return h
 }
 function orderAt(h,server,u){
   const {x,y,z}=h
   h.server=server
   h.signal=ease(u/.55)*(1-ease((u-1.15)/.6))
   h.reach=ease((u-3.3)/.72)*(1-ease((u-4.45)/.7))
   h.serve=ease((u-1.9)/1.1)*(1-ease((u-3.76)/.72))
   if(u>=2.6&&u<4.55){
    const [,bx,by]=barStaff[server],p=.36+.31*ease((u-2.6)/1.55)
    h.counter=[bx+(x-bx)*p,by+(y-by)*p,z+1.24]
    h.take=ease((u-4.1)/.45)
   }
  }

 const local=(i,time,visitor)=>venue.walkGuest(i,time,visitor)
 const resting=(id,t)=>!!rests.get(id)?.(t)
 // Fill gaps between the regulars deterministically on every client.
 // Keep the rear cross-aisle and the sides of each floor clear.
 const crowd=guests.slice()
 const aisles=[...trips.values()].flatMap(t=>t.steps.filter(s=>s.action==='walk'&&(s.from[2]===s.to[2]||s.from[2]===.54)))
 function onRoute(x,y,z){
  return aisles.some(({from:[a,b,h],to:[u,v]})=>{
   if(h!==z&&!(h===.54&&z===0))return false
   const dx=u-a,dy=v-b
   const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
   return (x-a-t*dx)**2+(y-b-t*dy)**2<.6**2
  })
 }
 function fillFloor(z,count,width,back,front){
  let seed=8127+z
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let n=0;n<2400&&count;n++){
   const x=(random()*2-1)*width,y=back+(front-back)*random()
   if(ground(x,y,z)!==z||Math.abs(x)<.46)continue
   if(onRoute(x,y,z)||crowd.some(([a,b,h])=>h===z&&(x-a)**2+(y-b)**2<.69**2))continue
   crowd.push([x,y,z,Math.atan2(-x,9-y)*.63+(random()-.5)*1.3,false])
   count--
  }
 }
 fillFloor(0,38,5.15,-2.55,7.15)
 fillFloor(8,19,3.05,-4.55,6.35)
 // Friends share a pulse and sometimes turn toward the middle of their group.
 const friends=new Map()
 for(let i=0;i<guests.length;i++){
  const [x,y,z,,still]=crowd[i]
  if(still||z<0||trips.has(i)||friends.has(i)||i%4)continue
  const ids=[i]
  for(let j=i+1;j<guests.length&&ids.length<3;j++){
   const [a,b,h,,quiet]=crowd[j]
   if(!quiet&&h===z&&!friends.has(j)&&!trips.has(j)&&Math.hypot(a-x,b-y)<1.53)ids.push(j)
  }
  if(ids.length<2)continue
  const center=k=>ids.reduce((sum,id)=>sum+crowd[id][k],0)/ids.length
  const X=center(0),Y=center(1)
  for(const id of ids)friends.set(id,{leader:i,angle:Math.atan2(X-crowd[id][0],Y-crowd[id][1])})
 }
 // The courtyard has its own crowd. Preserve the existing trip IDs and
 // leave a clear lane to the kiosk, the tree benches and the coat check.
 const gardenStart=crowd.length
 for(let row=0;row<5;row++)for(let col=0;col<4;col++){
  const x=15.71+col*.99+.15*Math.sin(5*row+col)
  const y=-28.34+row*1.12+.14*Math.cos(3*col-row)
  if(ground(x,y,-5)===-5&&!crowd.some(([a,b,h])=>h===-5&&hypot(x-a,y-b)<.73))
   crowd.push([x,y,-5,PI+(x-17.1)*.19,false])
 }
 // Small groups off the traffic lanes. Keep their IDs independent of the
 // attendance curve, bar trips and the people leaning on the gallery rail.
 const circles=[],company=new Map()
 const locations=[
  [-2.242,-43.221,-5,3,3],[3,-32,-5,4,0],[-3.985,-26.672,-5,3,1],[7,-27,-5,3,7],
  [15.575,-22.771,-5,2,5],[18.548,-19.402,-5,3,7],[20.398,-23.805,-5,3,0],
  [5.588,-6.344,0,4,2],[-6.169,3.015,0,3,6],[12.139,2.61,0,2,1],
  [3,-6,8,4,3],[-3.919,3.912,8,3,2],[6.104,-8.851,4,2,6],
  [15.69,-.144,4.45,3,0],[1.43,-14.071,11.65,3,7],
  [-2,-12,0,2,4],[2.178,-12.175,8,2,4]
 ]
 const detours={0:[-2.889,-46.028],1:[1.09,-35.263],2:[-4.008,-30.453],
  3:[2.682,-27.912],5:[16.354,-21.783],6:[18.118,-21.128],7:[1.851,-8.268],
  8:[-10.338,1.547],10:[1.09,-9.263],11:[-3.942,.131],13:[11.758,.564]}
 for(const [x,y,z,n,line] of locations){
  const zone=venue.zone(x,y,z),group={x,y,z,zone,line,people:[],away:detours[circles.length]}
  circles.push(group)
  for(let seat=0;seat<n;seat++){
   const angle=seat*2*PI/n+.2,r=n===2?.55:.82
   const X=x+r*sin(angle),Y=y+r*cos(angle),i=crowd.length
   const smoker=zone===6&&seat===0
   group.people.push({x:X,y:Y,z})
   company.set(i,{group,seat,smoker,drink:!smoker&&zone!==0&&seat===1})
   crowd.push([X,Y,z,angle+PI,true])
  }
 }
 function converse(i,t){
  const {group,seat,smoker,drink}=company.get(i)
  const n=group.people.length,turn=t*.32+group.x,phase=t+i*3.71
  // A third or fourth friend occasionally leaves and comes back. Keep the
  // two speakers in place and use the shared clock for the round trip.
  if(seat>=2&&seat===n-1&&group.away){
   const [x,y,z,heading]=crowd[i],dx=group.away[0]-x,dy=group.away[1]-y
   const duration=hypot(dx,dy)/.89,cycle=duration+4
   const u=phase%(35+i%13)
   if(u<2*cycle){
    const back=u>=cycle,v=u%cycle,f=Math.min(1,v/duration)
    const angle=atan2(dx,dy)+(back?PI:0)
    const from=back?angle-PI:heading,to=back?heading:angle+PI
    const yaw=angle+atan2(sin(from-angle),cos(from-angle))*(1-ease(v/.45))
      +atan2(sin(to-angle),cos(to-angle))*ease((v-duration)/.64)
    return {x:x+dx*(back?1-f:f),y:y+dy*(back?1-f:f),z,yaw,walk:f<1,
     stride:v*5.7,social:back&&f===1,signal:0}
   }
  }
  // Take turns facing neighbours, then lean back into the circle.
  const facing=.43*sin(turn+seat)*Math.min(1,n-2)+.08*sin(phase)
  const h={yaw:crowd[i][3]+facing,social:true,
   signal:ease(1.3*cos(2*PI*(turn-seat)/n))*(.55+.25*sin(phase*4))}
  if(smoker){
   const cycle=phase%10
   h.cycle=phase
   h.puff=ease(cycle/.86)*ease((2.8-cycle)/.88)
   h.exhale=ease((cycle-2)/.6)*ease((5.4-cycle)/1.8)
   h.signal=0
  }else if(drink){
   h.cup={kind:i%venue.drinks.length,left:2}
   h.sip=ease(12*(cos(phase*.47)-.91))
  }
  return h
 }
 const gallery=[]
 for(const [x,y] of [[-4,-8.55],[-3,-8.55],[2.5,-8.55],[3.6,-8.55],
   [9.28,-2],[9.28,-.85],[9.28,5],[-8.56,4.2],[-8.56,5.25],[-8.56,7.8]]){
  gallery.push([x,y,4,Math.atan2(-x,2-y),true])
 }
 // Only the extra dancers vary by Berlin time. Keep friends and bar routes intact.
 function present(i,hour){
  if(i<guests.length||i>=gardenStart)return true
  const upper=crowd[i][2]===8
  const busy=.5+.5*Math.cos((hour-(upper?9:3))*Math.PI/12)
  return ((i-guests.length)*.61803398875)%1<.52+.48*busy
 }
 return {trips,sample,local,resting,crowd,gallery,friends,present,circles,company,converse}
}
if(typeof module!=='undefined')module.exports=clubOutings
