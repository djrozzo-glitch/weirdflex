// Coordinates are in Blender metres. In the overlap, level is the last supported foot height.
const Berlin=(()=>{
 const door=Object.freeze({x:-25.56,y:-3.86,z:-5,angle:.552-Math.PI/2,scale:1.035})
 const spawn=i=>({x:-36.7+Math.floor(i/5)*1.14,y:-5.5+[0,-.52,.52,-1.03,1.03][i%5],z:-5,yaw:Math.PI/2})
 const inside=(x,y,a,b,w,d)=>Math.abs(x-a)<w/2+.24&&Math.abs(y-b)<d/2+.24
 // Parsed by berlin.py as well. Local +depth goes in through each doorway.
 const rooms=[{"name":"Berghain","x":-7.5,"y":-10,"z":0,"s":1,"n":5,"entry":-9.55},{"name":"Panorama","x":-19.75,"y":-10,"z":4,"s":1,"n":4,"entry":-18.54},{"name":"Säule","x":5.56,"y":-1,"z":-5,"s":-1,"n":3,"entry":5.56}]
 const cubicles=[]
 const bay=1.86,front=4.34
 const steps={x:-13.24,start:1.55,run:4.2}
 for(const [i,r] of rooms.entries()){
  r.index=i;r.lo=r.x-r.n*bay/2;r.hi=r.x+r.n*bay/2
  r.left=r.lo;r.right=i===1?-14.33:r.hi
  r.first=cubicles.length
  for(let k=0;k<r.n;k++)cubicles.push({
   id:cubicles.length,room:i,x:r.x+r.s*((k-(r.n-1)/2)*bay+.275),
   y:r.y-r.s*front,z:r.z,s:r.s,initial:k===0
  })
 }
 const travel=new Float32Array(cubicles.map(c=>+c.initial))
 const closing=cubicles.map(()=>false)
 const depth=(r,y)=>r.s*(r.y-y)
 const link=(x,y)=>x> -14.33&&x< -12.15&&y<=-10&&y>=-17.24
 function washroom(x,y,z){
  if(z< -2.5)return y> -1&&y<6.3&&x>rooms[2].left&&x<rooms[2].right?rooms[2]:null
  if(y> -10||y< -17.25)return null
  const r=rooms[z>2?1:0]
  return x>=r.left&&x<=r.right&&Math.abs(z-r.z)<.25?r:null
 }
 function bayAt(r,x){
  const k=Math.floor((r.s*(x-r.x))/bay+r.n/2)
  return k>=0&&k<r.n?cubicles[r.first+k]:null
 }
 function stall(p){
  const r=washroom(p.x,p.y,p.z)
  return r&&depth(r,p.y)>front+.08?bayAt(r,p.x)?.id??-1:-1
 }
 function nearDoor(p){
  const r=washroom(p.x,p.y,p.z)
  if(!r)return null
  const c=bayAt(r,p.x)
  return c&&Math.abs(p.y-c.y)<=2.38?c:null
 }
 function threshold(c,p){
  return Math.abs(c.z-p.z)<.25&&Math.abs(c.y-p.y)<.39&&Math.abs(c.x-p.x)<.88
 }
 function landing(d,z){
  return (z===0?d>.35&&d<1.38:d>5.99&&d<6.88)
 }
 function wcFloor(x,y,level,open){
  const d=-10-y
  if(level> -2.5&&d>=0&&x> -14.33&&x< -12.15){
   if(d<.33||d>6.9)return NaN
   const z=d<steps.start?0:Math.min(4,(1+Math.floor((d-steps.start)/.21))*.2)
   if(x< -14.01&&!landing(d,4)||x> -12.47&&!landing(d,0))return NaN
   return z
  }
  for(const r of rooms){
   const a=depth(r,y)
   if(Math.abs(level-r.z)>.26||a<-.4||x<r.left-.01||x>r.right+.01)continue
   if(a<.37)return Math.abs(x-r.entry)<=.78?r.z:NaN
   if(a>6.9)return NaN
   if(x<r.left+.32&&!(r.index===0&&landing(a,0)))return NaN
   if(x>r.right-.32&&!(r.index===1&&landing(a,4)))return NaN
   const u=(x-r.x)*r.s
   // Sink row, Klobar, bench and bin.
   if(a<1.16&&x>r.entry+1.04&&x<r.right-.1)return NaN
   if(r.index===0&&u>2.65&&a<3.09)return NaN
   if(r.index===1&&x<r.entry-1.08&&a<.94)return NaN
   if(r.index===2&&x<r.entry-1.08&&a<1.16)return NaN
   if(r.index===0&&x<r.left+.91&&a>1.82&&a<3.86)return NaN
   if(r.index===1&&x>=r.hi-.28&&x<r.hi+.28&&a>=front-.25)return NaN
   if(a<front-.30)return r.z
   const c=bayAt(r,x)
   if(!c)return r.index===1?r.z:NaN
   const off=r.s*(x-c.x)
   if(Math.abs(off+.275)>.674)return NaN
   // Two telescoping leaves slide behind the fixed return. Match the moving edge.
   if(a<front+.33&&((open===travel&&closing[c.id])||off>.34||off<.84-1.18*open[c.id]))return NaN
   if(a>6.56&&Math.abs(off+.275)<.637||a>6.08&&Math.abs(off+.275)<.493)return NaN
   return r.z
  }
  return undefined
 }
 function hush(x,y,z){
  const r=washroom(x,y,z)
  if(!r)return link(x,y)&&z>=0?[720,.235]:null
  const d=depth(r,y)
  const c=bayAt(r,x)
  const sealed=d>front&&c?1-travel[c.id]:0
  const t=Math.min(1,Math.max(0,d/2.5))
  const cutoff=[2200,14700,800][r.index],gain=[.457,.57,.31][r.index]
  const low=[540,820,350][r.index]
  const dark=[.21,.237,.147][r.index]
  return [cutoff*Math.pow(low/cutoff,t)*(1-.56*sealed),(gain+(dark-gain)*t)*(1-.35*sealed)]
 }
 const wc={rooms,cubicles,travel,closing,nearDoor,threshold,stall,washroom,link}

 function ground(x,y,level=0,open=travel){
  if(x< -23.55&&level< -4.7){
   if(x< -48.8||Math.abs(y+5.5)>(x< -27.74?3.12:x< -24.84?3.12:1.32))return NaN
   if(Math.hypot(x-door.x,y-door.y)<.58||inside(x,Math.abs(y+5.5),-25.86,2.4,.08,.08))return NaN
   return -5
  }
  // The entry flight, its landing and Panorama overlap in plan.
  if(x< -10.75&&level<.25&&y>=-9.61&&y<10.55){
   if(x> -11.65&&y>6.58&&y<8.72&&level>-.25)return 0
   if(Math.abs(x+14.4)<1.29&&y>=-3&&y<6&&!(level===-5&&y>1.8))
    return -5+(1+Math.floor((y+3)/.3))/6
   if(level>-.25&&x<=-11.65){
    if(x< -17.43||y< -9.19||y>10.38||y> -3.27&&y<6.27&&Math.abs(x+14.4)<1.88&&(y<6||Math.abs(x+14.4)>1.29))return NaN
    return 0
   }
  }
  if(x< -11.03&&level< -4.74){
   if(x< -23.55||y< -17.45||y>31.73)return NaN
   if(x> -12.06&&!(y> -12.08&&y< -10.12))return NaN
   if(y>10.4){
    if(y<11.23)return Math.abs(x+20.3)<.88?-5:NaN
    if(x> -12.25||x> -15.47&&y>20.27)return NaN
    if(y>20.58&&x< -16.78){
     if(y<21.42&&Math.abs(x+20.5)>1.05||x> -17.66||x< -23.39||y>28.28)return NaN
    }
    for(const a of [-19.05,-15.86])if(inside(x,y,a,15.56,2,2.92))return NaN
    if(Math.hypot(x+22.9,y-15.4)<.94||Math.hypot(x+12.95,y-15.3)<.94)return NaN
    return -5
   }
   if(y< -12.76||inside(x,y,-20.98,-8.41,1.12,2.84))return NaN
   for(const a of [-10,-1,4,9])if(inside(x,y,-18.27,a,.74,.84))return NaN
   if(Math.abs(x+14.4)<1.88&&y>=-3&&y<=1.8)return NaN
   return -5
  }
  if(y>11.05){
   // Shared plan with the two stair flights and three guarded light wells.
   const u=Math.abs(x)
   if(y<12.54)return level>-.23&&x>8.67&&x<10.33?0:NaN
   if(u>10.9||y>37.45||level>0.23)return NaN
   if(y>=16&&y<25&&Math.abs(u-9.5)<.9)return -Math.floor((y-16)/.3)/6
   if(level< -4.75){
    if(y<25&&u>8.09)return NaN
    for(const Y of [15,26,32,37])for(const X of [2.5,7.5])
     if(inside(u,y,X,Y,.68,.8))return NaN
    return -5
   }
   if(y>15.73&&y<25.27){
    if(u<1.78||Math.abs(u-5)<1.78||u>8.07&&Math.abs(u-9.5)>=.9)return NaN
   }
   return 0
  }
  const wet=wcFloor(x,y,level,open)
  if(wet!==undefined)return wet
  const u=Math.abs(x)
  if(x>11.03&&level< -2.5){
   if(x<24.43)return y> -15.44&&y< -12.56?-5:NaN
   if(x>35.38||y< -16.42||y>.38||inside(x,y,30,-.06,5.83,1.29)||
      inside(x,y,26.5,-5.7,2,2.92)||inside(x,y,33.6,-10.07,2,2.92))return NaN
   for(const [a,b] of [[26.3,-9.41],[33.7,-5.21],[33.7,-14.5],[26.3,-1.5]])
    if(Math.hypot(x-a,y-b)<1.76)return NaN
   return -5
  }
  if(y< -42.6||y>11.05||x< -23||x>15.5)return NaN
  if(y< -17.46)return NaN
  // Two surfaces share the same XY. At the side beams, reserve 2 m of
  // headroom, 0.35 m of steel and the player's 0.24 m footprint.
  // Only a visitor already on the lower slab can enter from the side.
  if(level< -4.9&&u<2.53&&y>=-5.45&&y<=-1.32)return -5
  // 30 risers and the guard rails around the opening on the main level.
  if(y>=-10&&y< -1&&u<2.53){
   if(u>1.92)return NaN
   return -5+(1+Math.floor((y+10)/.30))/6
  }
  if(y< -10||level< -2.5){
   if(u>11.03||y> -1.32)return NaN
   if(inside(u,y,2.15,-15,.94,2)||inside(x,y,-7.3,-13.35,7.22,1.1)||
      inside(x,y,-7.55,-16.88,7.2,.6)||inside(x,y,9.82,-6,2.45,7.1)||
      inside(x,y,-10.22,-3.6,1.72,2.58)||inside(x,y,-10.22,-7.3,1.72,2.58))return NaN
   for(const a of [3.68,7.36])for(const b of [-16,-11.4,-7.3,-3.3])if(inside(u,y,a,b,.75,.81))return NaN
   return -5
  }
  // The Panorama landing is overhead here. Only the main floor can
  // enter below the stringers, with clearance for the head and shoulders.
  if(level===0&&x>=-11.04&&x<=-8&&y>=-2.36&&y<3.54)return 0
  if(x<=-8){
   if(x< -11.65){
    if(y< -9.61||y>9.6||inside(x,y,-13,-4.75,2.3,8.05)||inside(x,y,-15.53,-8.29,3.46,1)||
       inside(x,y,-18.2,7.64,4.23,1.39)||inside(x,y,-21.54,-8.62,2.75,1.04)||
       inside(x,y,-22.57,8.01,1.19,1.4)||inside(x,y,-13.93,8.01,1.19,1.4)||
       inside(x,y,-12.4,6.63,1.25,3)||Math.hypot(x+14.19,y-6.6)<.85)return NaN
    return 4
   }
   if(x< -10.76)return y>.46&&y<2.96?4:NaN
   if(y>=-7&&y<3.54){
    if(x> -8.49||y>2.96)return NaN
    return y>=.2?4:Math.min(4,(1+Math.floor((y+7)/.30))/6)
   }
  }
  if(y< -9.67)return NaN
  if(x>10.77){
   if(x<11.68)return (y> -3.09&&y< -1.31)||(y>3.74&&y<5.43)?0:NaN
   if(y< -6.13||y>7.12||inside(x,y,14.73,.54,2.92,9.92))return NaN
  }
  for(const a of [-6.87,-3.6,1.6,6])if(inside(u,y,7.12,a,.86,.94))return NaN
  if(inside(u,y,5.42,-4.14,2.59,2.04)||inside(u,y,4.05,8.91,2.42,1.37)||
     inside(x,y,0,9.21,4.61,1.15))return NaN
  if(u<=6)return y>=8.1?.68:0
  if(u>6.98&&u<7.38&&y>=8.6)return NaN
  if(u>=7.17||y<8.71)return 0
  return y<9.01?.17:y<9.31?.34:y<9.61?.51:.68
 }
 function walk(x,y,z,dx,dy){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.067))
  for(let i=0;i<n;i++){
   const a=ground(x+dx/n,y,z)
   if(Math.abs(a-z)<.23){x+=dx/n;z=a}
   const b=ground(x,y+dy/n,z)
   if(Math.abs(b-z)<.23){y+=dy/n;z=b}
  }
  return [x,y,z]
 }
 function walkable(x,y,X,Y,z=0){
  const [a,b]=walk(x,y,z,X-x,Y-y)
  return Math.hypot(a-X,b-Y)<.0001
 }
 const stops=[
  ['Hof','Queue and entrance',-36.7,-5.5,-5,Math.PI/2,.21],
  ['Garderobe','Desk, coat check and steel stairs',-22.81,-5.51,-5,1.55,.02],
  ['Säule','Lower bar between the columns',4.79,-9.6,-5,.73,0],
  ['Berghain','Main dance floor',0,-.53,0,0,.19],
  ['Eisbar','Right of the dance floor',12.23,-4.74,0,.16,.03],
  ['Panorama Bar','Above the entry · stairs by Klobar',-12.31,1.64,4,-.92,.1],
  ['Garten','Past Säule through the east passage',29.6,-14,-5,0,.12],
  ...rooms.map((r,i)=>['WC · '+r.name,['Behind Klobar, by the stairs to Panorama Bar','By the second staircase, facing the street','Behind the bar at the back of Säule'][i],
   cubicles[r.first+1].x,r.y-2.03*r.s,r.z,r.s<0?0:Math.PI,-.105]),
  ['Halle am Berghain','Behind the stage · upper gallery',9.5,14.4,0,-.71,.32],
  ['Halle · Ground','Concrete stairs on either side',8.9,29,-5,-2.16,.19],
  ['Steel stairs','Turn left after the desk',-14.4,-5.6,-5,0,.32],
  ['Bierhof','West yard beyond the foyer',-20.32,11.86,-5,.24,.1],
  ['Kantine','Through the beer garden',-20.5,22.26,-5,0,.04]
 ]
 function zone(x,y,z){
  if(x< -23.94&&z<0)return 0
  if(x< -11.04&&z<0){
   if(y>10.8)return y>21&&x< -17.2?14:13
   if(y>=-6&&y<6&&Math.abs(x+14.4)<1.6&&(z> -5||y< -3))return 12
   return 1
  }
  if(x< -11.04&&z===0&&y> -9.61)return 12
  if(y>12.26)return z< -2.5?11:10
  const wcRoom=washroom(x,y,z)
  if(wcRoom)return 7+wcRoom.index
  if(z>=0&&link(x,y))return z>=2?8:7
  if(x>11.33&&z< -2.5)return 6
  if(y< -18)return 0
  if(z<-.01)return y< -10||(z> -4.9&&Math.abs(x)<2.53)?1:2
  if(x< -8&&z>0)return 5
  return x>11?4:3
 }
 function deckHall({x,y,z}){
  const area=zone(x,y,z)
  if(area===5&&z===4&&x< -11.65)return 1
  if(area===3&&y<=11.05&&z>=0&&x<=10.77&&!(Math.abs(x)<2.53&&y< -1))return 0
  return -1
 }
 function wall(a,b){
  if((a.x< -24.2)!==(b.x< -24.2)){
   const y=a.y+(b.y-a.y)*(-24.2-a.x)/(b.x-a.x)
   return Math.abs(y+5.5)>1.56
  }
  if(a.x< -11.54&&b.x< -11.54&&a.z<0&&b.z<0){
   for(const d of [10.8,21])if((a.y>d)!==(b.y>d)){
    const x=a.x+(b.x-a.x)*(d-a.y)/(b.y-a.y)
    if(d===10.8?Math.abs(x+20.3)>1.2:x< -16.9&&Math.abs(x+20.5)>1.25)return true
   }
   return Math.abs(a.z-b.z)>2.35
  }
  if((a.y>12.12)!==(b.y>12.12)){
   const x=a.x+(b.x-a.x)*(12.12-a.y)/(b.y-a.y)
   if(x<8.4||x>10.6)return true
  }
  const A=washroom(a.x,a.y,a.z),B=washroom(b.x,b.y,b.z)
  if(A||B){
   const ia=stall(a),ib=stall(b)
   if(ia!==ib&&((ia>=0&&travel[ia]<.7)||(ib>=0&&travel[ib]<.7)))return true
   if(A!==B){
    const outside=A?b:a
    if(link(outside.x,outside.y)&&outside.z>=0)return Math.abs(outside.z-(A||B).z)>.8
    const r=A||B
    if(a.y===b.y||Math.abs(a.x+(b.x-a.x)*(r.y-a.y)/(b.y-a.y)-r.entry)>1.03)return true
   }
   return Math.abs(a.z-b.z)>2.35
  }
  if(Math.abs(a.z-b.z)>2.35&&!(Math.abs(a.x)<2.2&&Math.abs(b.x)<2.2&&a.y<=-.5&&b.y<=-.5))return true
  if(a.z< -2.5&&b.z< -2.5&&(a.x>11.54)!==(b.x>11.54)){
   const y=a.y+(b.y-a.y)*(11.54-a.x)/(b.x-a.x)
   return y< -15.72||y> -12.28
  }
  if(a.z< -4.7&&b.z< -4.7&&(a.x< -11.54)!==(b.x< -11.54)){
   const y=a.y+(b.y-a.y)*(-11.54-a.x)/(b.x-a.x)
   return y< -12.4||y> -9.8
  }
  if((a.x< -11.25)!==(b.x< -11.25)){
   const y=a.y+(b.y-a.y)*(-11.25-a.x)/(b.x-a.x)
   return a.z<1&&b.z<1?y<6.3||y>9:y<.2||y>3.25
  }
  return false
 }
 // The flight and the rooms below it share XY. Use the supported level first.
 function blend(x,y,z){
  if(link(x,y)&&z>=0){
   const u=Math.max(0,Math.min(1,(-y-10-steps.start)/steps.run))
   return u*u*(3-2*u)
  }
  if(x> -8||z<=0)return 0
  if(x< -10.76)return 1
  const t=Math.max(0,Math.min(1,(y+7)/7.2))
  return t*t*(3-2*t)
 }
 const hallAt=p=>blend(p.x,p.y,p.z)>=.5?1:0
 function acoustics(x,y,z){
  if(x< -11.04&&z<0){
   if(x< -24.2)return [190+220*Math.exp((x+24.2)/2),.14]
   if(y>10.8)return y>21&&x< -17.2?[830,.18]:[490,.13]
   return [14500*Math.pow(.045,-z/5),.57+.064*z]
  }
  if(y>11.05){
   const leak=Math.exp(-(y-11.05)*.35)
   return [410+17000*leak,.12+.78*leak]
  }
  const indoor=hush(x,y,z)
  if(indoor)return indoor
  const depth=Math.min(1,Math.max(0,-z/5))
  if(z< -2.5&&x>11.33)return [x>24?1330:650,x>24?.25:.2]
  if(z<0)return [14500*Math.pow(.055,depth),.57-.26*depth]
  if(x<=-8&&z>0){
   const q=blend(x,y,z)
   const far=Math.min(1,Math.hypot(x,9-y)/22)
   return [(18600-10200*far)*(1-q)+14700*q,(.69-.21*far)*(1-q)+.57*q]
  }
  if(x>11.2)return [4600,.39]
  const far=Math.min(1,Math.hypot(x,9-y)/22)
  return [18600-10200*far,.69-.21*far]
 }
 // name, foot position, wardrobe. Shared with the Blender build.
 const barStaff=[["Säule",10.18,-8,-5,1],["Säule",10.18,-4.24,-5,4],["Eisbar",14.82,-2.14,0,3],["Eisbar",14.82,3.38,0,0],["Panorama Bar",-12.56,-6.48,4,5],["Panorama Bar",-12.56,-2.58,4,2],["Klobar",-3.94,-11.33,0,4],["Garten",30,0.09,-5,3]]
 const guests=[]
 const add=(x,y,z,yaw,still=false)=>{
  if(ground(x,y,z)===z)guests.push([x,y,z,yaw,still])
 }
 // Keep the approach to the entrance and the centre of Säule clear.
 for(let i=0;i<12;i++){
  add(-27.95-1.12*i,-7.53-.21*Math.cos(11*i),-5,Math.PI/2+.43*Math.sin(6.7*i),true)
  if(i%3===1)add(-28.3-1.12*i,-3.19,-5,2.09,true)
 }
 add(-26.6,-6.92,-5,.17,true)
 // Small groups face each other at the pipes and the bar.
 add(-8.38,-7.07,-5,.91*Math.PI,true)
 add(-8.14,-8.19,-5,-.21,true)
 add(7.76,-6.61,-5,.44,true)
 add(8.06,-5.52,-5,2.85,true)
 for(let j=0;j<7;j++)for(let i=0;i<10;i++){
  const x=(i-4.5)*1.02+.22*Math.cos(i*13.8+j*4.6)
  const y=.38+j*1.03+Math.sin(j*3.51+8*i)*(j===0||j===3?.1:.31)
  if((i*7+j)%9&&Math.abs(x)>.56)add(x,y,0,.69*Math.sin(i+j*3)-x*.074)
 }
 for(let i=0;i<25;i++)add(-21.7+(i*3.69%6.84),-4.75+(i*4.718%10.8),4,Math.sin(i*37))
 add(12.72,-3.96,0,1.53,true)
 add(12.56,1.1,0,.24,true)
 add(12.79,2.32,0,-2.92,true)
 for(let i=0;i<14;i+=3)add(27.5+i*2.39%5,-12.7+i*3.47%11.2,-5,i*4.32)
 add(31.52,-10.07,-5,.21,true)
 add(31.74,-8.91,-5,-2.97,true)

 // Paths are clear, straight stretches. Use the room clock so late arrivals
 // see the same movement without sending NPC updates over the network.
 const walkers=[]
 function stroll(x,y,X,Y,speed,pause,offset,server,flight=false){
  const z=-5,heading=Math.atan2(X-x,Y-y),length=Math.hypot(X-x,Y-y)
  const duration=length/speed,leg=duration+pause
  const i=guests.length
  guests.push([x,y,z,heading,true])
  walkers[i]={x,y,X,Y,duration,leg,offset,heading,length,server,flight}
 }
 stroll(-8.52,-4.21,8.04,-4.21,1.17,5.7,3,1)
 stroll(-5.84,-5.95,-5.84,-12.21,1.02,6.1,8)
 stroll(6.63,-13.21,6.63,-9.65,1.25,3.8,1.5)
 stroll(30.72,-12.1,30.72,-5.7,1.08,4.7,6)
 function walkGuest(i,time,visitor){
  const {x,y,X,Y,duration,leg,heading,offset,length,server}=walkers[i]
  const cycle=(time+offset)%(leg*2),back=cycle>=leg,t=cycle%leg
  const u=Math.min(1,t/duration),f=back?1-u:u
  const turn=Math.min(1,Math.max(0,(t-leg+.85)/.85))
  const yaw=heading+Math.PI*((back?1:0)+turn*turn*(3-2*turn))
  const px=x+(X-x)*f
  let py=y+(Y-y)*f
  // Leave the central lane to the visitor. The strip between the two
  // rows of columns has room for a sidestep on the low side.
  if(visitor&&Y===y&&visitor.z===-5){
   const gap=Math.abs(visitor.x-px)
   const ease=Math.min(1,Math.max(0,(2.3-gap)/1.6))
   const shift=1.04*ease*ease*(3-2*ease)*Math.min(1,(1-f)*length)
   if(visitor.y>py-.52&&visitor.y<py+1&&walkable(px,py,px,py-shift,-5))py-=shift
  }
  const z=walkers[i].flight?ground(px,py,Math.min(0,Math.max(-5,(py-6)*5/9))):-5
  return {x:px,y:py,z,yaw,walk:t<duration,
   stride:u*length*4.2}
 }
 stroll(-14.97,-7.7,-14.97,7.37,1.19,3.7,5,null,true)
 stroll(-20.67,1,-20.67,18.3,1.13,5,3.8)
 stroll(-22.15,23,-22.15,27,1.06,5,1)
 const places={
  wooden_picnic_table:[[-19.05,15.56,-5,1,0],[-15.86,15.56,-5,1,0],[26.5,-5.7,-5,1,0],[33.6,-10.07,-5,1,0]],
  painted_wooden_bench:[[-11.84,-12.83,0,0,1],[-22.42,-10.57,4,1.05,0],[-20.78,-10.57,4,1.05,0]],
  sofa_02:[[-12.4,6.63,4,0,-1],[-21.54,-8.62,4,-1,0]],
  coffee_table_round_01:[[-14.19,6.6,4,.9,0]],
  metal_trash_can:[[-25.64,-2.69,-5,1,-1.571],[10.61,-9,0,1,0]],
  trashbag:[[-25.56,-2.27,-5,.82,-1.22]],
  wall_clock:[[-5.34,-10+0.36,2.71,-1.84,0]],
  hanging_industrial_lamp:[[-14,-3,6.47,1,0],[-14,-6,6.47,1,0],[13,.1,2.51,.94,0],[9,-4,-2.61,.94,0]],
  industrial_caged_sconce:[[-24.65,-3.55,-2.61,1,-1.571],[-24.65,-7.45,-2.61,1,-1.571]],
  wine_bottles_01:[[13.88,1.7,1.17,.91,.17],[9.22,-6,-3.83,.77,0],[-13.55,-4.32,5.17,.87,0]]
 }
 const props=assets=>assets.filter(a=>places[a.model]).map(a=>({...a,places:places[a.model]}))
 const lobby=(time,aspect)=>aspect<1?[-53,-3.5,-2.83,1.63,.12]:
  [-56.35,4.5-.49*Math.cos(time*.073),-2.81,1.69+.008*Math.sin(time*.098),.185]
 // Guest side only. Measure across the counter separately from along it.
 const drinks=[
  ['Water','Sparkling mineral water','#55cfff'],
  ['Mate','Cold yerba mate','#f18543'],
  ['Pils','Pale lager','#ffcc44']
 ]
 function barAt({x,y,z}){
  for(const [name,bx,by,bz] of barStaff){
   if(Math.abs(z-bz)>.1)continue
   const end=name==='Klobar'||name==='Garten'
   const depth=end?by-y:bx-x,along=Math.abs(end?bx-x:by-y)
   if(depth>.8&&depth<3.31&&along<=(end?1.5:2.86))return name
  }
  return null
 }
 // Each seat has a cushion centre, facing, and a clear point for standing up.
 const seats=[]
 function seat(name,x,y,z,yaw,height,reach,dy=0){
  const X=x+Math.sin(yaw)*reach,Y=y+Math.cos(yaw)*reach+dy
  if(ground(X,Y,z)===z)seats.push({id:seats.length,name,x,y,z,yaw,height,X,Y})
 }
 for(const s of [-1,1]){
  seat('Lounge',-21.54+s*.74,-8.39,4,0,.53,.88)
  seat('Pipe',-9.68,s===1?-3.6:-7.3,-5,Math.PI/2,.68,1.16)
  seat('Klobar',-11.82,-12.83+s*.36,0,Math.PI/2,.53,.85)
 }
 for(const d of [-.73,0,.73])seat('Sofa',-12.61,6.63+d,4,-Math.PI/2,.53,.71,d>0?-.37:0)
 for(const d of [-1.17,-.39,.39,1.17])seat('Panorama',-21.6+d,-10.65,4,Math.PI,.56,.64)
 for(const [x,y] of [[26.5,-5.7],[33.6,-10.07],[-19.05,15.56],[-15.86,15.56]])
  for(const s of [-1,1])for(const d of [-.91,0,.91])
   seat('Picnic',x+s*.82,y+d,-5,-s*Math.PI/2,.504,-.77)
 for(const [x,y] of [[26.3,-9.41],[33.7,-5.21],[33.7,-14.5],[26.3,-1.5]])
  for(let i=0;i<8;i++){
   const yaw=i*Math.PI/4
   seat('Tree',x+1.33*Math.sin(yaw),y+1.33*Math.cos(yaw),-5,yaw,.556,.79)
  }
 seat('Lounge',-21.54,-8.39,4,0,.53,.88)
 function seatDistance(p,b){
  if(!b||Math.abs(p.z-b.z)>.1)return Infinity
  const d=Math.hypot(p.x-b.X,p.y-b.Y)
  return d<1.04&&Math.hypot(p.x-b.x,p.y-b.y)<1.72&&walkable(p.x,p.y,b.X,b.Y,b.z)?d:Infinity
 }
 Object.assign(ground,{deckHall,seats,seatDistance,spawn,wall,hallAt,wc,barAt,drinks})
 return {deckHall,seats,seatDistance,door,wc,blend,hallAt,spawn,ground,walk,walkable,zone,stops,wall,acoustics,barAt,drinks,barStaff,guests,walkers,walkGuest,props,lobby}
})()
if(typeof module!=='undefined')module.exports=Berlin
