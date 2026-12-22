// Plan a round trip for an existing dancer. Times are seconds on the room
// clock, so a late join needs neither a replay nor per-frame NPC packets.
function clubOutings(venue){
 const {guests,barStaff,drinks,ground}=venue
 const {PI,hypot,atan2,cos,sin}=Math
 const trips=new Map(),rests=new Map()
 const spot=(name,x,y)=>venue.seats.find(b=>b.name===name&&hypot(b.x-x,b.y-y)<.2)
 const pipe=spot('Pipe',-9.68,-3.6)
 const breaks={
  4:[1,spot('Lounge',-21.54,-8.39),8,[-16.7,-6.42,4]],
  6:[6,spot('Klobar',-11.82,-12.47),10],
  7:[1,spot('Picnic',27.32,-4.79),11]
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
 plan([4.3,.69,0],5,[
  [3,-.88,0],[3,-6,0],[6.1,-6,0],[6.1,-8.22,0],[5.92,-8.22,0],[-1.3,-8.22,4],
  [-15.7,-8.22,4],[-15.7,.42,4,18],[-14.47,2.7,4]
 ],49,120,1.31)
 plan([-15.76,1.85,4],2,[
  [-16.11,-8.98,4],[-1.3,-8.98,4],[5.92,-8.98,0],[6.28,-8.98,0],
  [6.28,-5.85,0],[3.32,-5.85,0],[3.32,-.69,0],[5.49,.53,0,17],[6.02,-1.98,0],
  [9.18,-2.02,0],[12.96,-2.14,0]
 ],61.5,120,1.36)
 plan([4.8,3.7,0],3,[[6.1,4.46,0],[8.46,4.48,0],[12,4.49,0],[12.97,3.54,0]],4,40,1.18)
 plan([-16.39,-4.12,4],4,[[-15.72,-5.7,4],[-14.49,-1.2,4]],15,48,1.08)
 plan([.73,.61,0],0,[[0,7.53,0],[-14.1,7.53,0],[-14.1,6,0],[-14.1,-3.02,-5],[-14.1,-10.51,-5],[4.82,-10.51,-5],[6,-8.47,-5],[8.27,-8,-5]],31,160,1.24)
 plan([-4.61,1.3,0],6,[[-5.63,.32,0],[-5.85,-1.94,0],[-7.96,-2.21,0],[-7.96,-8.49,0],[-9.55,-8.77,0],[-9.55,-11.99,0],[-6.3,-13.45,0],[-3.94,-13.31,0]],6,80,1.13)
 plan([29.01,-3.87,-5],7,[[28.85,-2.04,-5],[29.87,-1.26,-5]],1,40,1.02)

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
  const kind=(cycle+i)%drinks.length,walk=action==='walk',order=action==='order'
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

 // The lower-floor regular stops at the second Säule bartender.
 function local(i,time,visitor){
  const h=venue.walkGuest(i,time,visitor)
  const {server,duration,leg,offset}=venue.walkers[i]
  if(server==null)return h
  h.z=guests[i][2]
  const t=(time+offset)%(leg*2),pause=t-leg-duration
  if(t>=duration&&t<leg){
   h.social=false
   orderAt(h,server,t-duration)
  }
  if(t>=duration+2.6&&pause<leg-duration){
   h.cup={kind:Math.floor((time+offset)/(leg*2))%drinks.length,left:3}
   if(pause>=0)rest(h,pipe,pause,leg-duration)
  }
  return h
 }
 const regular=venue.walkers.find(w=>w?.server!=null)
 rests.set(pipe.id,t=>(t+regular.offset)%(2*regular.leg)>=regular.leg+regular.duration)
 const resting=(id,t)=>!!rests.get(id)?.(t)
 return {trips,sample,local,resting}
}
if(typeof module!=='undefined')module.exports=clubOutings
