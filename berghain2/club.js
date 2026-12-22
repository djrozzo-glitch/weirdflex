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

;
// Linear-light material response for the three rooms and the yard.
const BerlinLight=`
 {
  float t=show.x,beat=show.y,opacity=1.;
  vec3 ray=reflect(D,n);
  float dist=length(P-E);
  vec3 moon=vec3(.39,.55,.92),amber=vec3(1.,.317,.092),ice=vec3(.058,.238,1.),fire=vec3(1.,.031,.014);
  vec3 c=vec3(0.),haze=vec3(0.),lit=vec3(0.);
  if(I==36){
   vec4 paint=texture(ink,st);if(paint.a<.02)discard;
   opacity=paint.a;m.rgb=paint.rgb*paint.rgb;
  }
  if(I==32)m.rgb=vec3(.19,.084,.053);
  if(I==33)m.rgb=vec3(.013,.012,.014);
  if(I==34)m.rgb=vec3(.391,.36,.33);
  if(I==35)m.rgb=vec3(.046,.044,.058);
  bool outFront=P.x< -24.21||I==19||I==33;
  bool pano=P.x< -11.15&&P.z>3.71;
  bool lower=P.z<-.37;
  float grainy=clamp(1.+(f-.5)*2.1+.36*(det-.5),.23,1.8);
  if(I==34||I==35||I==33)k=grainy;
  bool below=P.z<-.21&&P.y> -1.14&&P.y<6.45&&P.x>2.65&&P.x<8.48;
  bool wing=P.z>=-.05&&P.z<7.58&&P.x< -2.72&&P.x> -23.66&&P.y< -9.85&&P.y> -17.48;
  if(!outFront&&P.x< -11.48&&P.y>10.62){
   float d=abs(mod(P.y-13.2+2.36,4.72)-2.36);
   lit=moon*(.31+.25*max(0.,n.z))+amber*5./(.85+sq(vec2(d,P.z+1.1)));
   if(P.y>20.7&&P.x< -16.9){
    lit=amber*(.27+3./(.82+sq(vec2(mod(P.y+1.,2.)-1.,P.z+1.))));
    lit+=fire*3.4/(1.+sq(vec2(P.y-30.,P.z+3.)));
   }
   c=m.rgb*lit*k;
   haze=moon*.047*min(1.,dist*.063);
  }else if(!outFront&&P.x< -11.48&&P.z<3.71&&P.y> -17.9&&!(P.x> -14.42&&P.y< -9.85&&P.z>=-.05)){
   float row=min(abs(P.x+20.25),abs(P.x+16.8));
   float bay=min(abs(mod(P.y+3.,6.)-3.),abs(P.y-9.3));
   lit=vec3(.18,.16,.17)+vec3(1.,.55,.27)*6.8/(.85+sq(vec3(row,bay,P.z+1.9)));
   lit+=moon*4.3/(1.4+sq(vec3(P.x+14.4,(P.y-4.)*.31,P.z-.58)));
   lit+=amber*5./(1.+sq(vec2(P.y+13.2,P.z+2.)));
   c=m.rgb*lit*k*(.71+.29*abs(n.z));
   haze=amber*.036*min(1.,dist*.061);
  }else if(P.y>12.245&&!outFront){
   float h=smoothstep(-3.,9.,P.z);
   float bay=abs(mod(P.y-14.,5.)-2.5);
   float side=max(0.,11.-abs(P.x));
   float patchLight=exp(-1.6*pow(max(0.,bay-1.42),2.));
   float amberPool=1./(1.+sq(vec3(mod(P.x+2.5,5.)-2.5,mod(P.y-15.5,10.)-5.,P.z*.28)));
   vec3 daylightColor=vec3(.69,.81,1.);
   lit=daylightColor*(.19+.56*h+.53*max(0.,n.z)+1.4*patchLight*exp(-side*.2));
   lit+=amber*(.12+1.5*amberPool+2.7/(1.+side*side+5.*pow(2.5-bay,2.)));
   if(P.z<-.38)lit=vec3(.10,.12,.17)+amber*(.28+2.1/(1.+sq(vec3(mod(P.y-10.5,7.)-3.5,P.z+1.,0.))));
   c=m.rgb*lit*k*(.53+.47*abs(n.z)+.23*abs(n.x));
   haze=daylightColor*min(1.,dist*.034)*(.024+.087*h);
   if(E.y>12.25&&pass==2){
    for(int j=0;j<6;j++){
     vec3 q=mix(E,P,(float(j)+.5)/6.);
     float stripe=abs(mod(q.y-.22*q.z-14.,5.)-2.5);
     haze+=daylightColor*.0028*min(dist,17.)*smoothstep(-2.,8.,q.z+abs(q.x)*.46)*(1.-smoothstep(.85,1.96,stripe))*density(q,t);
    }
   }
  }else if(wing||below){
   bool stairs=wing&&P.x> -14.42&&P.x< -12.06;
   bool upper=wing&&P.z>3.74;
   float z=below?P.z+5.:(upper?P.z-4.:P.z);
   float d=below?P.y+1.:-10.-P.y;
   float center=below?5.56:(upper?-19.75:-7.5);
   float u=(P.x-center)*(below?-1.:1.);
   float w=below?2.79:(upper?3.72:4.65);
   float along=mod(u+w,1.86)-.93;
   vec3 tint=below?vec3(.075,.73,.92):(upper?vec3(1.,.51,.19):vec3(1.,.052,.014));
   vec3 soft=below?vec3(.47,.73,.9):vec3(.84,.59,.395);
   float strip=3.15/(.65+sq(vec3(.29*along,d-3.68,z-3.12)));
   float cabin=2.57/(.45+sq(vec3(along,d-5.56,z-2.85)));
   float bounce=1.86/(.61+sq(vec3(.32*along,d-.51,z-2.)));
   float occlusion=.42+.58*smoothstep(0.,.61,z);
   float corner=1.-.41*smoothstep(.57,.91,abs(along))*smoothstep(4.29,4.91,d);
   lit=(soft*(.235+bounce+.35*strip)+tint*(.093+strip)+vec3(.76,.72,.69)*cabin)*corner*occlusion;
   if(stairs){
    float ledge=clamp((d-1.55)/4.2,0.,1.)*4.;
    lit=moon*.22+amber*(.4+3.1/(1.+sq(vec3((P.x+13.24)*.73,mod(d,1.9)-.95,P.z-ledge-2.4))));
   }
   if(I==36)lit+=vec3(.27);
   float sheen=pow(max(0.,ray.z),5.)*.17+.06;
   c=m.rgb*lit*k*(.71+.29*abs(n.y)+.22*max(n.z,0.));
   if(I==5||I==6||I==7||I==8||I==26){
    c+=tint*sheen*grainy*(.24+.64*abs(ray.z));
    c+=soft*.13*pow(abs(sin((ray.x+.057*along)*6.)),6.);
   }
   if(I==2)c+=tint*grainy*.122*exp(-abs(d+ray.y*2.7-3.73));
   if(I==9||I==10)c+=tint*.027*grainy;
   haze=tint*.027*min(1.,dist*.21);
  }else if(P.x>11.33&&P.y< -11.9&&P.y> -17.9&&P.z< -1.68&&I!=19&&P.x<24.16){
   lit=vec3(.11,.112,.14)+amber*4./(.79+sq(vec3(mod(P.x-11.9,2.71)-1.35,abs(P.y+14.)-1.6,P.z+3.41)));
   c=m.rgb*lit*k;
  }else if(P.x>=24.16&&P.y> -17.2&&I!=19){
   float dy=abs(mod(P.y+17.,6.)-3.);
   float dx=abs(P.x-30.);
   lit=moon*(.28+.28*max(0.,n.z))+vec3(1.,.51,.22)*8./(.62+sq(vec3(dx*.29,dy,P.z+1.25)));
   c=m.rgb*k*lit;
   haze=moon*.062*min(1.,dist*.063);
  }else if(outFront){
   vec3 street=vec3(-P.y-5.5,P.x+6.2,P.z);
   vec2 localRay=vec2(-ray.y,ray.x);
   float h=clamp((street.z+4.9)/20.,0.,1.);
   vec3 sky=mix(vec3(.275,.255,.318),vec3(.031,.064,.148),smoothstep(.0,.56,D.z));
   sky*=.86+.25*noise(D.xy*vec2(34.,148.)+t*.13)+.15*noise(D.xz*80.);
   if(I==19){frag=vec4(sqrt(sky/(.87+sky)),1.);return;}
   lit=moon*(.136+.38*max(.0,dot(n,normalize(vec3(-.65,.84,1.))))+.19*h);
   float pool=abs(abs(street.x)-3.64);
   float entry=23./(1.47+sq((street-vec3(0.,-20.,-2.8))*vec3(.62,.85,1.)));
   float lamp=13./(.79+sq(vec3(pool,street.y+22.,street.z+.61)));
   lit+=vec3(.82,.889,1.)*lamp+vec3(1.,.52,.23)*entry;
   lit+=amber*8./(.91+sq(vec3(abs(street.x)-5.43,mod(street.y+38.,10.)-5.,street.z+.52)));
   if(I==34||I==1){
    float bay=abs(mod(street.x+7.43,3.86)-1.93);
    float rib=smoothstep(.72,1.01,bay);
    float recess=1.-.42*(1.-rib)*(1.-smoothstep(11.45,11.86,street.z));
    float ledge=min(abs(street.z-11.65),abs(street.z-15.31));
    lit*=recess*(.55+.45*smoothstep(.0,.49,ledge));
    lit*=.76+.34*noise(street.xz*vec2(9.,.42))+.12*noise(street.xz*vec2(51.,2.));
    lit+=vec3(.92,.56,.27)*.42*exp(-.108*abs(street.x+6.))*(1.-h);
    lit+=vec3(.47,.12,.87)*.37*exp(-.33*abs(street.z-6.75)-.39*max(0.,abs(street.x+11.7)-4.96));
   }
   c=m.rgb*lit*k;
   if(I==26)c=moon*(.018+.016*f+.038*abs(ray.z));
   if(I==27){
    float level=floor((street.z-4.63)/.7);
    c=mix(vec3(.97,.138,.26),vec3(.31,.43,1.),.5+.47*sin(.74*street.x+level*.24+.64*t))*(.36+.84*f+.75*beat);
    c+=vec3(.4,.046,.071)*pow(max(0.,cos(street.x*5.-street.z)),9.);
   }
   if(I==35){
    float shine=max(.0,noise(p*2.)+.5*f-.47);
    c+=vec3(.68,.77,1.)*shine*exp(-1.69*abs(pool+2.*localRay.x+(f-.5)))*max(.0,localRay.y);
    c+=vec3(.65,.266,.081)*shine*exp(-.66*abs(street.x+5.*localRay.x))*max(.0,localRay.y);
    c*=.53+.66*det;
    vec2 foot=(street.xy-vec2(-1.64,-19.36))*vec2(1.63,2.14);
    c*=1.-.91*exp(-1.66*dot(foot,foot));
   }
   haze=vec3(.058,.072,.097)*min(1.,dist*.014);
  }else if(pano){
   bool lounge=I==40;
   float lift=show.z;
   float pool=daylight(P,lift)*lift;
   float bounce=exp(-.16*abs(P.x+23.4));
   float facing=max(.0,dot(n,normalize(vec3(-1.,-.24,.48))));
   lit=vec3(.22,.071,.089)+vec3(1.,.54,.32)*.24*bounce;
   lit+=vec3(1.,.77,.57)*(lift*1.45*bounce+pool*(1.55+5.4*facing));
   lit+=amber*12./(.74+sq((P-vec3(-12.98,-4.75,6.32))*vec3(1.,.23,1.)));
   lit+=vec3(.78,.037,.086)*(1.+beat)*4.9/(1.+sq((P-vec3(-18.2,8.52,6.94))*vec3(.41,.72,1.)));
   float scatter=pow(max(0.,sin(4.7*P.z+7.7*P.x+t)*sin(P.y*8.+t*.37-P.x*3.)),14.);
   if(!lounge)lit+=vec3(1.,.7,.45)*scatter*1.72;
   c=m.rgb*k*lit;
   if(I==31)c=morning(E,D,t)*(.24+.08*lift);
   if(I==2)c+=vec3(1.,.73,.46)*pool*.49*grainy;
   if(I>=22&&I<=25)c=m.rgb*(.25+amber*pow(abs(ray.x),6.)*5.+vec3(.98,.85,1.)*pow(max(0.,sin(18.*ray.z+t*2.)),17.)*4.);
   if(I==2)c+=vec3(.68,.23,.09)*pow(max(.0,-ray.x),4.)*.18*grainy;
   haze=vec3(.12,.031,.023)*min(1.,dist*.053);
  }else if(lower){
   float hall=smoothstep(-13.,-7.,P.y);
   float pool=abs(abs(P.x)-5.7);
   vec3 glow=mix(vec3(1.,.47,.226),vec3(.95,.047,.016),hall);
   lit=vec3(.136,.117,.148)+glow*(.21+5.4/(.74+sq(vec3(pool,mod(P.y+16.5,3.)-1.5,P.z+1.23))));
   lit+=vec3(.58,.68,1.)*8./(2.+sq((P-vec3(0.,-16.,-2.72))*vec3(1.,.72,1.)));
   lit+=fire*9./(.86+sq((P-vec3(9.27,-6.,-3.2))*vec3(1.,.24,1.)));
   lit+=moon*1.8/(1.+.21*P.x*P.x)*smoothstep(-11.,-2.,P.y);
   c=m.rgb*k*lit;
   if(I==2)c+=glow*grainy*.12*exp(-.94*pool);
   haze=glow*.038*min(1.,dist*.048);
  }else{
   float bar=11./(1.4+sq((P-vec3(12.32,.9,2.4))*vec3(.84,.24,1.)));
   float stage=16./(2.+sq((P-vec3(0.,10.64,3.7))*vec3(.32,1.,.74)));
   float dance=1.-smoothstep(6.,10.,abs(P.x));
   float pool=P.z<6.&&dance>.0?footprint(P):0.;
   lit=vec3(.105,.077,.124)+moon*.13+ice*bar;
   lit+=fire*(stage*(.51+.27*rig.w)+.12*max(.0,n.y+.06));
   lit+=wash.rgb*dance*(.58+max(n.z,0.)*.83+pool*5.);
   lit+=amber*5./(1.+sq((P-vec3(-9.5,-2.8,3.))*vec3(.88,.32,1.)));
   lit*=.57+.43*max(n.z,abs(n.y));
   c=m.rgb*k*lit;
   if(I==4||I==5||I==6||I==10)c+=vec3(.13,.16,.22)*.68*pow(max(0.,ray.z),8.)+fire*.041*stage*max(0.,ray.y);
   if(I==2)c+=wash.rgb*pool*grainy*.22;
   haze=(vec3(.024,.015,.037)+wash.rgb*.075)*min(1.,dist*.06);
  }
  // Distort a single mirrored pass with world-space patches of worn, damp concrete.
  if(pass==2&&mirrorZ>=0.&&I==2&&abs(P.z-mirrorZ)<.008&&P.y> -10.){
   vec2 dampUV=P.xy*vec2(.83,1.31);
   float damp=smoothstep(.22,.74,.56*noise(dampUV)+.29*noise(dampUV*3.2)+.15*noise(dampUV*14.));
   float fresnel=pow(1.-clamp(-D.z,0.,1.),3.);
   vec2 ripple=vec2(noise(dampUV*16.),noise(dampUV*9.+33.))-.5;
   vec2 coord=uv+ripple*mix(.022,.005,damp);
   vec3 shine=textureLod(mirrorMap,coord,mix(2.45,.62,damp)).rgb;
   float wet=(.12+.55*damp+.34*fresnel)*(pano?.66:1.);
   c=c*(1.-.24*damp)+shine*shine*wet;
  }
  if(furnishing||I==42){
   float edgeLight=pow(1.-clamp(dot(n,-D),0.,1.),3.);
   float glint=pow(max(0.,dot(ray,normalize(vec3(.44,.16,.88)))),mix(38.,6.,rough));
   vec3 bounce=lit/(1.+lit);
   c=c*(.74+.34*max(0.,n.z)+.1*abs(n.y))+
      bounce*(.12+edgeLight*.44+glint*.71)*(1.-rough)*(I==38||I==39?.78:.29);
  }
  // Keep the sofa mesh's baked seams and normal map under the leather grain.
  if(I==40||(I==11&&P.x< -9.35&&P.x> -10.9&&P.z< -4.25&&P.y> -8.3&&P.y< -2.6)){
   vec3 hide=texture(leather,p*.87).rgb;
   vec3 dye=P.x< -18.?vec3(.39,.052,.043):vec3(.118,.066,.059);
   float crease=I==40?clamp(.24+1.62*sqrt(m.r),.28,1.3):1.;
   float sheen=pow(max(0.,dot(ray,normalize(vec3(.44,.55,.72)))),12.);
   c=lit*(dye*crease*(.16+2.35*hide.r*hide.r)+(.018+.17*sheen)*(1.-rough));
  }
  if(I==15||I==16)c=fire*(I==15?7.:1.76);
  if(I==16&&abs(P.x)<5.6&&P.z>5.6&&P.z<6.5&&P.y> -4.&&P.y<6.3)c=wash.rgb*2.7;
  if(I==17)c=vec3(2.51,1.28,.56);
  if(I==18)c=vec3(.31,1.8,2.);
  if(I==28)c=vec3(2.,.57,.135);
  if(I==29)c=vec3(4.5,5.,6.);
  if(I==30)c=vec3(.044,.52,3.35);
  if(I==60||I==63)c+=vec3(2.,.42,.09)*bulbPower;
  if(pass==1&&mirrorZ==0.&&E.y<12.25)c+=fogLight(E,D,dist)*.55;
  if(pass==2){
   c=smoke(c,E,P,t,show.z);
   c+=haze;
   if(E.x< -25.2){
    for(int i=0;i<2;i++){
     vec3 to=vec3(-28.2,-5.5+(i==0?-3.64:3.64),-.47)-E;
     vec3 q=D*length(to)-to;
     c+=vec3(.75,.82,1.)*1.03/(.12+sq(q))*smoothstep(length(to)-1.,length(to),dist);
    }
   }else if(E.x> -11.15&&E.y> -10.&&E.y<12.25&&E.z>.5&&E.x<11.3)c+=fogLight(E,D,dist)*.81;
   else if(pano&&E.x< -11.15&&E.z>4.&&E.y> -10.&&P.y> -10.&&show.z>.001){
    float mist=0.;
    for(int j=0;j<7;j++){
     vec3 q=E+D*(dist*(float(j)+.5)/7.);
     mist+=daylight(q,show.z);
    }
    float halo=pow(max(0.,dot(D,normalize(vec3(-1.,-.24,.33)))),5.);
    c+=vec3(1.,.72,.49)*(I==31?.12:1.)*show.z*min(dist,15.)*(.006+mist*(.006+.021*halo));
   }
  }
  frag=vec4(sqrt(max(c,vec3(0.))/(.87+max(c,vec3(0.)))),opacity);
  return;
 }
`

;
// Generated by score.cjs
const ClubScore={
 "music/behind-the-wall.mp3": "z66+766666666668866+766666999768866+766666666668066+76668799lDFE0779777887777770077+777777998770288+7778877777702//+87777jFFFDDEFFFFDDCCDCCCCCCEHGHHFDDDDDDDEDDD0888888988888880088888888899+++33+++9999+99999913//+99999999mFEEv99+9999+99999993///99991lllGFEBECBGDCEEDBCCCCBEGHHHFCCDDCFFFDCEDCCFDDFEDCCCCCCEHHHHEDCEEDFFFEFE199+9899988898813//+98899899+981299+9899+8889881998+9899989mHGHH299+9899989898912//+99999899+88019999999+9999990eHHHGGFFGFFFGFFF299+999999999991199+9999999++991988+888888888881088+888888999kEEiAAA",
 "music/dubje.mp3": "z77zy7776zzzyzz76777yz77yzzzy7zz070+zz777703zzz7zz82z77z0023MEGP181/1089081300090893080090130cckSKDGDLTDDDEHEDEENGGHNTDDEDDDbbij981/0080801v1000009308000000skdP188008898000000988880099100000WP1093188100131001/91/10898813323/108008811000000188080099233333XHKBCCDKSCLCCCMSSKLKKKMSSKLKKKNSTLrqjelzqysicuvtdcdccmncbjtveflsef078+z7z787020zz70z83077z0z02zyrr0z8/zz77zz03z7zz778+0777rjjbLMVNu093008800133100889/088888000kWP188008888000000880881088000019eP089/1888881321098193288000132123SJBBGDBBDCBBHCBJqyiifdctvnXfJJIK0r7zz77z0rzzzzzz77z7zz7787zzyyy6zz83077zzz03zzzz778/00923333bcen189318088013100980931080s0132000889329088813310800933980skccbbjj",
 "music/the-promise.mp3": "aebebebebebebebebebebeaebebebebebebebebebebebebebebebebebebebebeGHEGDGCFBFBFBFCFFGDFCFBFBGDFBGDF2vNHzuLHzvNHzvVHzvNHzvNHDHFEDCBB91ce81ce82ce72ce92de82ce82ce72ce+2de82ce72ce71ce+2de82ce72cezzME/2de73df72ce82ce+2de83df82ce82ce+2de83de82ce82cf83ef93efyvWEzyRBHFEEDCCBBEECBFECBFECBFECCHFDDCBB+tMDyxJBx1MDyuMDxuNDyuUDyvOEECCB/2de82cf82ce82ce+3de82ce82ce82ce+3de82cf82ce82ce92de82ce82ce82JB93de82ce83de83de83ee82ce73de83df83ee82ce83ee83efDGFDDGECCHFFyyJB+2de81ce82ce82ce72ce72ce72ce82ce+2de82ce71ce71ce72ce72ce71ce81cedecececececececececececececececebeaeaeaeaeaeaeaeaeaeaeadaeaeaeaeAAAAA",
 "music/le-martini.mp3": "0z0z0z1z0z0z0z110z0z0z0z0z0zxxxx1z1z1110101z0010100z1110100zxxxyzyxxy0yzzyxxxyz7zyxxz0yzzyxxxJJJ18980880189808921888089018881092188810901888008018882191MJJJJJJK18880871299808802898088019990082399808813999088028980080199900702+8909813/9909813/9909822978z87009891292098+01930989129209890183199+018209++1193199+0182TkccUdbNz97+z2720+7+z2830+8+z2820+7+03830+7+z2720+8+z2720778z77007880871z+6+y262z+7+y+62y+6+y+72y+6+0283z+6+02730+6+y+620+6+03733/7+y+620+6+03830+7+y2730+6+03831+7+y2732/9/z2+33/9/02/33/9/02+3331302z2XnedUcfPXnekUbfPXnelNEPHPOFENEECCBBAAAAAA",
 "music/every-day.mp3": "55555xxxxxxxxxxxxxxxxxxxxxxxxxxx5x555x5x5x555xxx5x5x5x5z33/1aZZZ5x55555x5x5x5xxx555x5x5z5x50ZRZR5675566x5y7z5yzx6z7z5y6z/3/16yfL7z97708zz790701z809070900z917z1z809080900091802001+1919190+2+232EDKKCCCCCCKLBBBBBDTNBBBBBDLNBCODJKSKKKKKKLTLLLMLLMUOMMMNPPXPWXXP6686667666876z0yz788677z77877090z7877z8zz799802089+/99+33///OVXW+998789z77997z1z883+788077/37z307797788z87987z1z08987880Xffejedf+998789777877z0zz7877781z7997z9z199999+119999121199999+23///ONNW77877787z788870zz79+7780z7++7133NELLDDEFDDLMDEFEDDVOEEEGFENPGGPP200zzzzrzz0zzrrrrz0zzzzsry01iaSazz1zzz0rrzt0zzusr010zz0sv3vubbXOrzsz0z0rs00z00uts0t0000ts0110stsrz0zzz0rrz0zzrusrz0zzz0srzs1xyvvCA",
 "music/pomolchi.mp3": "wxx5xww5wwx5xxx5zxy6yyx6zxx61xslzxx5xxy6zxx5xxy7yxy7yyy7zyy6yqCj1007zyy712z6yxy6zxx5yxy7zxy7yyy8110702z7zxx6yxy7xyy7yyy8zyyqFBAEGGFEDCCDEGHHGEEFEEEDDDDEGHHHHGHnzxx5wwy7zwx5xxy6zxx5xxy7zxy602091108zzy7123/20091008zzz7233/20081207yyy712z6yyy7131/210812z6yyy81007zyy712z6yyy81007zyy7233/2008zyy7yyy7zyy5yxy7zyz7zzy8zyy61y03PHHHEDCKBBABEGDMMEEDGCBKBBCDFHFNKCCECDCKCCBBEGDLKCDEDEGLDDDEHHHn20z6yyx6yyx5023/20z7yyy6yyy8zzrizxx5xxy6zxy7yyy7zxx5xxy7zxy7yyy7zxx6023/3008zyy7zxx6031/30z72yy7zyy7yyy7zyy7zyy7zyy7yyy7zyy7ziKk10081307zyy7zyy810081308zyy61yy7yyz7zzy6yyx5xxx6xxy7yyx6xxx5xxoA",
 "music/push_0x.mp3": "444444w4444444w4444w4444444w44wg44w4444444w4444444w4444544w4545555555555555x555x55555555555555x55555555x5555555x555x555xBBBBBBBa8yx5555x676x5558+65x555y8z555551/7+y+y2y/82y+6+1/y2y+6+z/8+y+y+qnbfbnbfcfbfbnbnbebeamaednaeamZmaHDGCGCGGHDGCGCGCHEGCGCGFFCBBACCa7688888088089811877z7z0z76yz77zz800088z08880807088008870808rEEDc99819192+901929299018182/101898199018983/1018981+2018983/1718900910199729+818102/981898191019903/131/131/131/9/3/0/0/73sHEGDHDHa+63z/830/z3z/030/7/z/z3z/63z/73z/y+z/y2y+6+y/y+y+y2y/6+y+y2y/z2y555x555555x5555555x5555555x5555x55x5555x55x5555x55x5555xhhhZhhZZA",
 "music/spooky-feeling.mp3": "BBBBBBBBBBBBBBBBBCBBBCBBBCBBDEFHmkkjnkjiiiiinkjiiiiinkjiiihhnkjimkzzv0r6yy77+0rqqjzzu0r6yz77/2unkizzrzq5xy7760rsqizzqzq6iKLLKMDCmjyyqxq5xx665zrsqixxpxq6yx655zraWGFDHEDCCDDBGEDEWNkrekTzjs073mffuk00v0r6yy77+1ssqjzzu1t0yy77+0sbnl10rzr7zz776yqqqjzzq1sziLLLMNPPHFEDDCCEDDDDCBBBRLhqftV1lu293vffuk00v0r3v188/0rrqj0zv2t0yz77/2tnnl00v1r3v3/+/1srSCCCGGGFDDDDGEEDtkzzq0u/329970strkyyq0s7zz6681unnl00v0s/2087+1ttTECCHEDDCDDEGFHHujz0v2u2s088+0rqqjzzv0r6yz77/2ufnl1zrzq6xy765zrsqizxp1u0yy7660tvmlkjjjjiiihhhjjkihhhhijjihhhhhhhAAAAA",
 "music/go-go-go.mp3": "RJRRRRRRJJJRRRRRJJJRRJJJJJRJRJRRJJRJJRRRRRJJJRRRJJJRRRRRJJJJJJJZ80777y65555555563z55555555555555656y0006650565683z757y756566NMHV210z0777y5056568307565z565656575657zyx6565056560PLLJLKTJKJKJKRTR9077000675z5zzz1v0zyz56zy5657yzy333/332z7505656830767y76MLLMMLMMdcbjjipqZhchggokfjhoiagpphhhhhhq+233332655z6666706z6yyy7MMLMMNOU97767677757565650y667y71056565662333333+75756x660x65656xzz0yZhop90870006zyzyzyzzXccbUTUbUTUUUUMUPOPPPOONOOOOGGGGGGGHHHHHFGGGGGFU110z77756565656565830587zzz6zy6592333326z1z56565+1210z00zz0zzxy59877777566030676767676760rs00z00PPPPPGGNOOOOOOOOPPPPPHPHPHHHHHHW10z70zz66y10z5693z750zz57zzz0z0z23333v320033109330980107zy01ONNT11070z06661565622y658z6565656576555y5z00y5z555560x55555555555554IAAA",
 "music/muralla.mp3": "+79827982798279827982798279827882z982z982z982z982z982z982z982zct20+921+920+921+920+921+920+921992029312920292129323+323+3239329tHPPOFGHFHOHEFGGFGPOOFGHFGOHEFGFMddecddecddebcddbdeecddebddebEGFj3239313931383128312830283z182090XbcdWbccWbccebbl37982798279820cu20+921+920+921+920+921+920+9219920+921+920+921+1UcccUdccWcdcEFDk223931+9313921+9313821+931282798323931+9313931+93239312931282021GOONFGGNGNGEOFNMeeedddecedecWddjvm3mvk2lvl3mvj2lvmvlvk2tvl2lvj2lvm3mvk2tvl3uvj2tvl3lvk2tvl2tvjuEecebebdaWbebeadaVbdbebdaVbdSUJBAAAA"
}

;
// One character per beat, three bits per band. Both listeners and DJs sample
// the same timeline, including seeks, loops and the rate of each deck.
const mainLight=(()=>{
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
 const clamp=x=>Math.min(1,Math.max(0,x))
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 // Crossed blue fans, vertical red shafts, violet sweeps, held ice blue.
 const looks=[[.055,.23,1,.92,.07],[1,.028,.012,.05,.04],[.48,.055,1,.45,.83],[.13,.53,1,1,0]]
 return (out,mix,time,tracks,position)=>{
  out.fill(0)
  let sum=0
  for(let i=0;i<2;i++){
   const d=mix.decks[i],song=tracks[d.track]
   if(!d.on||!song||time<d.at)continue
   const gain=d.gain*Math.cos((i===0?mix.fade:1-mix.fade)*Math.PI/2)
   if(gain<.001)continue
   const beat=position(d,time)*(song.bpm||120)/60
   const grid=ClubScore[song.file],index=Math.floor(beat),phase=beat-index
   const bands=grid?alphabet.indexOf(grid[index]||'A'):44
   const bass=clamp((bands>>3)/7*10**(d.bass/20)/(1+36*Math.max(0,d.filter)**2))
   const hats=clamp((bands&7)/7*10**(d.high/20)/(1+18*Math.min(0,d.filter)**2))
   const phrase=Math.floor(beat/64)+d.track,blend=ease((beat%64-56)/8)
   const a=looks[phrase%4],b=looks[(phrase+1)%4]
   let dark=0,hit=0,hold=0
   for(const cue of song.lightCues||[]){
    const q=beat-cue
    dark=Math.max(dark,ease((q+8)/6)*(1-ease(q/.5)))
    hit=Math.max(hit,ease((q+.25)/.75)*(1-ease((q-.5)/3)))
    hold=Math.max(hold,ease(q/2)*(1-ease((q-12)/4)))
   }
   const kick=bass*Math.exp(-phase*5)
   const level=gain*(.12+.39*bass+.23*hats+.26*kick)*(1-.94*dark)
   const white=hit*bass
   for(let j=0;j<3;j++){
    const color=(a[j]+(b[j]-a[j])*blend)*(1-hold)+looks[3][j]*hold
    out[j]+=level*(color*(1-white)+white*1.6)
   }
   out[3]+=level*kick
   out[4]+=gain*((a[3]+(b[3]-a[3])*blend)*(1-hold)+hold)
   out[5]+=gain*(a[4]+(b[4]-a[4])*blend)*Math.sin(beat*Math.PI/16)*(1-hold)
   out[6]+=gain*white
   out[7]+=level
   sum+=gain
  }
  if(sum>0){out[4]/=sum;out[5]/=sum}
  if(sum>1)for(const j of [0,1,2,3,6,7])out[j]/=sum
  return out
 }
})()

// Both rows of five moving heads use the truss coordinates in berlin.py.
// The same axes drive the haze, footprints and backlight on the crowd.
const trussLight=`
uniform vec4 wash,rig;
uniform highp sampler3D vapor;
// A slow cross-draught carries denser banks just above head height.
float density(vec3 p,float time){
 float z=p.z-(p.x< -11.2?4.:0.);
 vec3 q=p*vec3(.058,.046,.092)+time*vec3(.009,-.003,.002);
 float a=textureLod(vapor,q*.32,0.).r;
 float b=textureLod(vapor,q*.83+vec3(0.,a*.037,time*.004),0.).r;
 float h=z-2.35+1.6*(a-.5);
 return smoothstep(.25,.78,.68*a+.32*b)/(1.+.39*h*h);
}
vec3 smoke(vec3 color,vec3 e,vec3 p,float time,float light){
 bool upper=e.x< -11.2;
 if(e.y>12.25||e.y< -10.||e.x>11.4||e.z<(upper?4.:.1))return color;
 vec3 path=p-e;
 float len=min(17.,length(path));
 vec3 stepV=path*(len/(6.*max(.01,length(path))));
 float mass=0.;
 for(int i=0;i<6;i++)mass+=density(e+(float(i)+.5)*stepV,time);
 float opacity=1.-exp(-mass*len*(upper?.006:.012));
 vec3 tint=upper?vec3(.23,.081,.05)+light*vec3(.58,.42,.3):
   vec3(.068,.045,.086)+.52*wash.rgb;
 return mix(color,tint,opacity);
}

vec3 headPosition(int i){
 return vec3(float(i%5-2)*2.,i<5?-3.6:5.95,6.);
}
vec3 headAxis(vec3 src){
 float side=sign(src.y);
 return vec3((-src.x*.104+side*.52)*rig.x+.34*rig.y,-side*(.04+1.14*rig.x)+.15*rig.y,-1.);
}
float footprint(vec3 point){
 float value=0.;
 for(int i=0;i<10;i++){
  vec3 src=headPosition(i);
  float dz=max(0.,src.z-point.z);
  vec2 delta=point.xy-src.xy-headAxis(src).xy*dz;
  float r=.19+.087*dz;
  float falloff=r*r/(r*r+dot(delta,delta));
  value+=falloff*falloff;
 }
 return min(1.7,value);
}`

;
// Vertex ranges in berlin-props.bin. Placement lives in berlin.js.
const Haven=[
 {
  "model": "sofa_02",
  "first": 0,
  "count": 8184
 },
 {
  "model": "coffee_table_round_01",
  "first": 8184,
  "count": 7881
 },
 {
  "model": "metal_trash_can",
  "first": 16065,
  "count": 9879
 },
 {
  "model": "trashbag",
  "first": 25944,
  "count": 6723
 },
 {
  "model": "hanging_industrial_lamp",
  "first": 32667,
  "count": 9147
 },
 {
  "model": "wall_clock",
  "first": 41814,
  "count": 9390
 },
 {
  "model": "industrial_caged_sconce",
  "first": 51204,
  "count": 6810
 },
 {
  "model": "wine_bottles_01",
  "first": 58014,
  "count": 1344
 },
 {
  "model": "wine_bottles_01",
  "first": 59358,
  "count": 1737
 },
 {
  "model": "wooden_picnic_table",
  "first": 61095,
  "count": 7878
 },
 {
  "model": "wooden_picnic_table",
  "first": 68973,
  "count": 22752
 },
 {
  "model": "painted_wooden_bench",
  "first": 91725,
  "count": 1890
 }
]
if(typeof module!=="undefined")module.exports=Haven

;
// Durations and first beat offsets are in seconds.
const Tracks=[
 {"name": "Behind The Wall", "artist": "Sigma Lib", "bpm": 142, "file": "music/behind-the-wall.mp3", "offset": 0.167, "duration": 218.044082, "lightCues": [160, 320]},
 {"name": "Dubje", "artist": "Sigma Lib", "bpm": 140, "file": "music/dubje.mp3", "offset": 0.293, "duration": 274.520816, "lightCues": [128, 320]},
 {"name": "The Promise (Original Mix)", "artist": "rozzo", "bpm": 124, "file": "music/the-promise.mp3", "offset": 0, "duration": 280.80356, "lightCues": [96, 288, 444]},
 {"name": "le martini", "artist": "rozzo", "bpm": 125.02, "file": "music/le-martini.mp3", "offset": 0.356, "duration": 265.29, "lightCues": [160, 320]},
 {"name": "Every Day", "artist": "Sigma Lib", "bpm": 140.04, "file": "music/every-day.mp3", "offset": 0.287, "duration": 274.938776, "lightCues": [256, 384]},
 {"name": "Pomolchi", "artist": "Sigma Lib", "bpm": 138, "file": "music/pomolchi.mp3", "offset": 0.371, "duration": 250.67102, "lightCues": [160, 384]},
 {"name": "Push_0X", "artist": "Sigma Lib", "bpm": 142, "file": "music/push_0x.mp3", "offset": 0.331, "duration": 243.800816, "lightCues": [132, 256]},
 {"name": "spooky feeling", "artist": "rozzo", "bpm": 128, "file": "music/spooky-feeling.mp3", "offset": 0.103, "duration": 242.051678, "lightCues": [132, 352]},
 {"name": "go go go", "artist": "rozzo", "bpm": 130, "file": "music/go-go-go.mp3", "offset": 0.269, "duration": 327.0, "lightCues": [64, 448]},
 {"name": "Muralla (Original Mix)", "artist": "rozzo", "bpm": 124.99, "file": "music/muralla.mp3", "offset": 0.065, "duration": 246.92483, "lightCues": [192, 320]}
]
if(typeof module!=='undefined')module.exports=Tracks

;
// Files stay in this session. Send bounded windows of small messages, then wait for the guest's receipt.
const ClubLibrary=(()=>{
 const initial=Tracks.length,max=3,limit=12*1024*1024,block=9216,windowSize=10
 function sender(write){
  let index=initial,offset=0,waiting=0
  function pump(){
   if(waiting||index>=Tracks.length)return
   const bytes=Tracks[index].bytes
   for(let j=0;j<windowSize&&offset<bytes.length;j++){
    const end=Math.min(offset+block,bytes.length)
    const data=btoa(String.fromCharCode(...bytes.subarray(offset,end)))
    const last=j===windowSize-1||end===bytes.length
    offset=end
    if(last)waiting=end
    write({t:'chunk',index,data,last})
   }
  }
  function ack(m){
   if(m.index!==index||!waiting||m.end!==waiting)return
   if(waiting===Tracks[index].bytes.length){index++;offset=0}
   waiting=0;pump()
  }
  function announce(i){
   const {name,bpm,bytes}=Tracks[i]
   write({t:'song',name,bpm,size:bytes.length,index:i})
  }
  function hello(){for(let i=initial;i<Tracks.length;i++)announce(i);pump()}
  return {ack,hello,more(){announce(Tracks.length-1);pump()}}
 }
 function receiver(write,notify){
  let index=initial
  return m=>{
   if(m.t==='song'){
    if(m.index!==Tracks.length||m.index>=initial+max||typeof m.name!=='string'||!Number.isInteger(m.size)||m.size<1||m.size>limit||!Number.isFinite(m.bpm)||m.bpm<50||m.bpm>240)throw Error()
    let resolve
    const pending=new Promise(done=>resolve=done)
    Tracks.push({name:m.name.slice(0,55),artist:'Room upload',bpm:m.bpm,bytes:new Uint8Array(m.size),received:0,pending,resolve})
    notify()
   }else if(m.t==='chunk'){
    const song=Tracks[index]
    if(index!==m.index||!song||typeof m.data!=='string'||m.data.length>block*4/3)throw Error()
    const bytes=atob(m.data)
    if(!bytes.length||song.received+bytes.length>song.bytes.length)throw Error()
    for(let i=0;i<bytes.length;i++)song.bytes[song.received++]=bytes.charCodeAt(i)
    if(m.last)write({t:'receipt',index,end:song.received})
    if(song.received===song.bytes.length){
     index++;song.resolve();delete song.resolve;delete song.pending;notify(song)
    }
   }
  }
 }
 function add(name,bpm,bytes){
  if(Tracks.length-initial>=max||!bytes.length||bytes.length>limit||!Number.isFinite(bpm)||bpm<50||bpm>240)throw Error('Check file size and BPM')
  Tracks.push({name:name.slice(0,55),artist:'Room upload',bpm,bytes})
 }
 return {initial,limit,max,add,receiver,sender,clear:()=>Tracks.splice(initial)}
})()
if(typeof module!=='undefined')module.exports=ClubLibrary

;
// Only the host accepts actions. Every timestamp on the wire is in the host's monotonic clock.
const ClubRoom=(()=>{
 const now=()=>performance.now()
 const limit=15, alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>alphabet[b%32]).join('')
 const clean=(s,max)=>typeof s==='string'?Array.from(s.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,max).join(''):''
 const valid=s=>typeof s==='string'&&s.length===10&&[...s].every(ch=>alphabet.includes(ch))
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 const booth=Object.freeze({x:0,y:10.14,z:.68,yaw:Math.PI,dance:0})
 const near=p=>!!p&&Math.abs(p.x)<2.78&&p.y>=10.03&&p.y<=11
 const waitingSpots=Array.from({length:limit-1},(_,index)=>{
  const side=index%2?1:-1,back=index<8
  const offset=back?.82+.60*Math.floor(index/2):1.22+.69*Math.floor((index-8)/2)
  return {x:side*offset,y:back?10.79:10.16,z:.68,yaw:Math.PI+side*.49,dance:0}
 })
 const panorama=Object.freeze({x:-18.2,y:8.96,z:4,yaw:Math.PI,dance:0})
 const consoles=[
  {name:'Berghain',booth,near,waitingSpots},
  {name:'Panorama Bar',booth:panorama,
   near:p=>!!p&&p.z===4&&Math.abs(p.x-panorama.x)<3.05&&p.y>=8.62&&p.y<=9.6,
   waitingSpots:waitingSpots.map((_,i)=>{
    const side=i%2?1:-1
    const dist=i<8?.77+.62*Math.floor(i/2):1.09+.62*Math.floor((i-8)/2)
    return {...panorama,x:panorama.x+side*dist,y:i<8?9.47:8.79,yaw:Math.PI+side*.49}
   })}
 ]
 function position(d,t){
  const p=d.pos+(d.on?Math.max(0,t-d.at)*.001*d.rate:0)
  return d.loop&&p>=d.loop.end?d.loop.start+(p-d.loop.start)%(d.loop.end-d.loop.start):p
 }
 const deck=(track,on,at)=>({track,on,at,pos:0,rate:1,gain:.85,bass:0,mid:0,high:0,filter:0,loop:null,pads:[null,null,null,null]})
 // Each listener advances the same bar grid using the host clock. No per-frame packets.
 function automate(stage,hall,tracks,time,resume=false){
  const artist=hall?'rozzo':'Sigma Lib',bpm=hall?126:140
  const list=tracks.flatMap((t,i)=>t.artist===artist&&t.duration?[i]:[])
  if(list.length<2)return
  const {mix}=stage
  const level=mix.decks.map((d,i)=>d.on?d.gain*Math.sin((i?mix.fade:1-mix.fade)*Math.PI/2):0)
  const side=level[1]>level[0]?1:0
  const auto=stage.auto={list,bpm,side}
  if(resume&&level[side]>.001){
   // Fade out the quieter deck before reusing it, including after a manual blend.
   auto.release={time,fade:mix.fade,deck:{...mix.decks[side]}}
  }else{
   mix.decks[0]=deck(list[0],true,time)
   mix.decks[0].rate=bpm/tracks[list[0]].bpm
   plan(stage,tracks,time)
  }
 }
 function plan({auto,mix},tracks,time){
  const {list,bpm,side}=auto,d=mix.decks[side],song=tracks[d.track]
  const bar=240000/bpm,idx=list.indexOf(d.track)
  const bars=idx<0?0:Math.floor((song.duration-(song.offset||0))*song.bpm/240)
  const next=list[(idx+1)%list.length]
  const incoming=deck(next,false,time)
  incoming.rate=bpm/tracks[next].bpm
  mix.decks[1-side]=incoming
  mix.fade=side
  // Leave the outro tail outside the blend. Align both decks to a whole bar.
  const cursor=position(d,time)*song.bpm/240
  const remaining=bars-Math.ceil(cursor)
  const length=idx<0?8:remaining>=20?16:Math.max(2,Math.min(8,remaining-2))
  const start=remaining>=20?Math.floor((bars-length-1)/4)*4:Math.ceil(cursor)+1
  auto.start=time+(Math.max(start,Math.ceil(cursor))-cursor)*bar
  auto.end=auto.start+length*bar
  if(auto.start-time>25000)incoming.lazy=true
 }
 function advance(stage,tracks,time){
  const {auto,mix}=stage
  if(!auto||stage.dj)return false
  let changed=false
  if(auto.release){
   const {time:at,fade,deck:old}=auto.release,d=mix.decks[auto.side]
   const f=clamp((time-at)/2000,0,1)
   mix.fade=fade+(auto.side-fade)*f
   for(const k of ['bass','mid','high','filter','gain'])d[k]=old[k]*(1-f)+(k==='gain' ? .85 : 0)*f
   if(f<1)return true
   const t=tracks[d.track],rate=auto.bpm/t.bpm
   if(d.loop||d.rate!==rate||position(d,at+2000)>=t.duration-(t.offset||0)){
    d.pos=position(d,at+2000)
    if(t.duration)d.pos%=t.duration-(t.offset||0)
    d.at=at+2000;d.rate=rate;d.loop=null
   }
   delete auto.release
   plan(stage,tracks,at+2000)
   changed=true
  }
  // Catch up after a suspended tab, always anchoring to the scheduled transition.
  for(;;){
   const {side,start,end}=auto
   const out=mix.decks[side],incoming=mix.decks[1-side]
   if(incoming.lazy&&time>=start-25000){delete incoming.lazy;changed=true}
   if(time<start)return changed
   incoming.on=true;incoming.at=start
   if(time<end){
    const x=(time-start)/(end-start)
    mix.fade=side?1-x:x
    // Exchange bass around the middle so the kicks don't stack.
    incoming.bass=-18*clamp(1.5-3*x,0,1)
    out.bass=-18*clamp(3*x-1.5,0,1)
    return true
   }
   incoming.bass=0
   auto.side=1-side
   plan(stage,tracks,end)
   changed=true
  }
 }
 function authority(tracks,ground,clock=now){
  const people=new Map(), links=new Map()
  let changed=true,serial=0
  const born=clock()
  const dual=!!ground.hallAt
  const wc=ground.wc,doors=wc?.cubicles.map(c=>c.initial)
  const lastSlide=doors?.map(()=>-Infinity)
  const stages=Array.from({length:dual?2:1},(_,i)=>({
   dj:null,queue:[],mix:{decks:[deck((2*i)%tracks.length,true,born),deck((2*i+1)%tracks.length,false,born)],fade:0}
  }))
  if(dual)stages.forEach((s,i)=>automate(s,i,tracks,born))
  const role=id=>stages.findIndex(s=>s.dj===id||s.queue.includes(id))
  const roster=()=>[...people.values()]
  function all(msg){for(const link of links.values())link.send(msg)}
  function snapshot(){
   for(const stage of stages)advance(stage,tracks,clock())
   // Addresses come from the established data channels, never from a guest's profile.
   const addresses=Object.fromEntries([...links].map(([id,l])=>[id,l.address]))
   const state=dual?{stages,doors:doors?.slice()}:stages[0]
   all({t:'state',people:roster(),...state,addresses,now:clock()});changed=false
  }
  function promote(hall){
   const s=stages[hall],desk=consoles[hall]
   s.dj=null
   while(s.queue.length){
    const id=s.queue.shift(),p=people.get(id)
    if(desk.near(p)){s.dj=id;Object.assign(p,desk.booth);break}
   }
  }
  function release(id){
   const hall=role(id)
   if(hall===-1)return
   const s=stages[hall]
   s.queue=s.queue.filter(q=>q!==id)
   if(s.dj===id){
    promote(hall)
    if(dual&&!s.dj)automate(s,hall,tracks,clock(),true)
   }
  }
  function leave(id){
   if(!links.delete(id))return
   people.delete(id);release(id);snapshot()
  }
  function join(profile,send,close=()=>{},address=''){
   if(people.size>=limit){send({t:'error',message:'Room full. Limit 15 people'});return null}
   const id=++serial
   const nick=clean(profile?.name,18)||'Guest'
   const same=roster().some(p=>p.name===nick)
   const spot=Array.from({length:15},(_,j)=>j).find(s=>!roster().some(p=>p.spot===s))
   const p={id,name:same?nick+' · '+id:nick,style:Number.isInteger(profile?.style)?clamp(profile.style,0,5):0,spot,
    x:[0,-1.38,1.38,-2.74,2.74][spot%5],y:-9.75+Math.floor(spot/5)*1.12,z:0,yaw:0,dance:0,mic:false}
   if(ground.spawn)Object.assign(p,ground.spawn(spot))
   const t=clock()
   people.set(id,p);links.set(id,{address,send,close,seen:t,chat:-500,window:t,count:0})
   send({t:'welcome',id,now:t});snapshot()
   return id
  }
  function recv(id,m){
   const link=links.get(id),p=people.get(id)
   if(!link||!m||typeof m!=='object')return
   const t=clock()
   if(t-link.window>=1000){link.window=t;link.count=0}
   if(++link.count>85)return
   link.seen=t
   if(m.t==='ping'&&Number.isFinite(m.sent)){link.send({t:'pong',sent:m.sent,now:t});return}
   if(m.t==='seat'&&ground.seats){
    if(m.id===null){
     if(p.seat==null)return
     delete p.seat
    }else{
     const b=Number.isInteger(m.id)&&ground.seats[m.id]
     if(!b||p.seat!=null||role(id)>=0||!Number.isFinite(ground.seatDistance(p,b))||
        roster().some(q=>q.seat===b.id)||ground.resting?.(b.id,t*.001)){
      link.send({t:'blocked',message:'Seat unavailable'});return
     }
     Object.assign(p,{seat:b.id,x:b.X,y:b.Y,yaw:b.yaw,dance:0})
    }
    changed=true;tick();return
   }
   if(p.seat!=null&&['move','dance','booth','order','slide'].includes(m.t))return
   if(ground.barAt&&(m.t==='order'||m.t==='sip')){
    if(m.t==='order'){
     if(!Number.isInteger(m.kind)||!ground.drinks[m.kind]||p.cup||!ground.barAt(p)){
      link.send({t:'blocked',message:'Order at the counter with an empty hand.'});return
     }
     p.cup={kind:m.kind,left:3}
    }else{
     if(!p.cup||t-(link.lastSip??-Infinity)<650)return
     link.lastSip=t
     p.cup=p.cup.left>1?{...p.cup,left:p.cup.left-1}:null
    }
    // Solo sessions have no periodic pose broadcast.
    changed=true;tick();return
   }
   if(m.t==='slide'&&wc){
    const c=wc.nearDoor(p),k=c?.id
    if(!c||k!==m.id||typeof m.open!=='boolean'||m.open===doors[k]||t-lastSlide[k]<480)return
    if(!m.open&&roster().some(q=>wc.threshold(c,q))){
     link.send({t:'blocked',message:'Step back from the doorway.'});return
    }
    if(wc.stall(p)!==k&&roster().some(q=>wc.stall(q)===k)){
     link.send({t:'blocked',message:'Stall occupied'});return
    }
    doors[k]=m.open;lastSlide[k]=t
    all({t:'doors',doors:doors.slice()})
    return
   }
   if(m.t==='move'){
    if(![m.x,m.y,m.yaw].every(Number.isFinite))return
    // The client identifies the storey. Derive the actual foot height from the venue.
    const z=ground(m.x,m.y,Number.isFinite(m.z)?m.z:p.z,doors)
    if(!Number.isFinite(z))return
    if(wc){
     const old=wc.stall(p),next=wc.stall({...m,z})
     if(next!==old&&next>=0&&!doors[next])return
    }
    p.x=m.x;p.y=m.y;p.z=z;p.yaw=m.yaw%(Math.PI*2);changed=true
    const hall=role(id)
    if(hall>=0&&!consoles[hall].near(p)){release(id);snapshot()}
   }else if(m.t==='mic'){
    if(typeof m.on==='boolean'&&p.mic!==m.on){p.mic=m.on;snapshot()}
   }else if(m.t==='dance'){
    if(!stages.some(s=>s.dj===id)&&Number.isInteger(m.d)&&m.d>=0&&m.d<=5){p.dance=m.d;changed=true}
   }else if(m.t==='say'){
    const text=clean(m.text,180)
    if(text&&t-link.chat>=420){link.chat=t;all({t:'say',id,name:p.name,text})}
   }else if(m.t==='booth'){
    // Derive the target from the host's validated pose. One guest has at most one role.
    const hall=ground.deckHall?ground.deckHall(p):dual?ground.hallAt(p):0
    if(hall<0){link.send({t:'blocked',message:'Enter a dance hall to take the decks.'});return}
    if((m.hall!==undefined&&m.hall!==hall)||role(id)!==-1)return
    const s=stages[hall],desk=consoles[hall]
    if(!s.dj){
     advance(s,tracks,t);delete s.auto
     for(const d of s.mix.decks)delete d.lazy
     s.dj=id;Object.assign(p,desk.booth)
    }
    else{
     const spot=desk.waitingSpots.find(a=>!s.queue.some(q=>{
      const other=people.get(q)
      return Math.hypot(a.x-other.x,a.y-other.y)<.29
     }))
     if(!spot)return
     Object.assign(p,spot);s.queue.push(id)
    }
    snapshot()
   }else if(m.t==='release'){
    const hall=role(id)
    if(hall<0||(m.hall!==undefined&&m.hall!==hall))return
    release(id);snapshot()
   }else if(m.t==='mix'){
    const hall=role(id)
    if(hall<0||stages[hall].dj!==id||!consoles[hall].near(p)||(dual&&m.hall!==hall))return
    const {mix}=stages[hall]
    const {key,value:v,side}=m
    if(!Number.isFinite(v)||![0,1].includes(side))return
    const d=mix.decks[side]
    if(key==='track'&&Number.isInteger(v)&&tracks[v]){
     Object.assign(d,deck(v,false,t))
    }else if(key==='pad'&&Number.isInteger(m.index)&&m.index>=0&&m.index<4){
     const old=d.pads[m.index]
     if(v<0)d.pads[m.index]=null
     else if(old===null)d.pads[m.index]=clamp(v,0,3600)
     else{d.pos=old;d.at=t+120;d.loop=null;d.on=true}
    }else if(['play','rate','cue','seek','sync','loop'].includes(key)){
     // Transport commands carry an absolute anchor, so a late listener never starts at zero.
     const at=t+120
     d.pos=position(d,at);d.at=at
     if(key==='play')d.on=!!v
     if(key==='cue'){d.on=false;d.pos=0;d.loop=null}
     if(key==='seek'){d.pos=clamp(v,0,3600);d.loop=null}
     if(key==='loop'){
      if(d.loop)d.loop=null
      else if(v>0&&v<=3600){
       const bar=240/tracks[d.track].bpm,local=d.pos%v
       const start=Math.max(0,Math.min(v-bar,Math.floor(local/bar)*bar))
       d.loop={start,end:Math.min(v,start+bar)}
       d.pos=local
      }
     }
     if(key==='rate')d.rate=clamp(v,.8,1.2)
     if(key==='sync'){
      d.loop=null
      const other=mix.decks[1-side],bpm=tracks[d.track].bpm,ref=tracks[other.track].bpm
      d.rate=clamp(ref*other.rate/bpm,.8,1.2)
      if(other.on){
       const beats=position(other,at)*ref/60
       d.pos=(4*Math.floor(d.pos*bpm/240)+beats%4)*60/bpm
       d.on=true
      }
     }
    }else if(key==='fade')mix.fade=clamp(v,0,1)
    else if(key==='filter')d.filter=clamp(v,-1,1)
    else if(key==='gain')d.gain=clamp(v,0,1)
    else if(['bass','mid','high'].includes(key))d[key]=clamp(v,-24,9)
    else return
    all({t:'mix',hall,mix})
   }
  }
  function tick(){
   for(const [id,l] of links)if(id!==1&&clock()-l.seen>45000){leave(id);l.close()}
   if(changed){all({t:'poses',people:roster()});changed=false}
  }
  return {join,recv,leave,tick,size:()=>people.size}
 }
 // One local visitor. Reuse the venue rules and deck clock without a room ID,
 // signaling, audio calls, heartbeat or any network transport.
 function solo({profile,event}){
  const venue=authority(Tracks,Berlin.ground)
  let id,done=false
  queueMicrotask(()=>{
   if(done)return
   venue.join(profile,m=>{
    if(done)return
    if(m.t==='welcome'){
     id=m.id
     event({t:'joined',id,solo:true})
    }else event(m)
   })
  })
  return {
   time:now,
   send(m){if(!done&&id)venue.recv(id,m)},
   add(name,bpm,bytes){
    if(done||!id)return
    ClubLibrary.add(name,bpm,bytes)
    const song=Tracks.at(-1)
    song.artist='My track'
    event({t:'library',song})
   },
   stop(){done=true}
  }
 }
 function connect({room,create,profile,event}){
  let peer,conn,hub,id,delta=0,best=Infinity,done=false,ready=false,interval,deadline,retry,last=now()
  const transfers=new Set()
  const download=ClubLibrary.receiver(send,song=>tell('library',{song}))
  const key='berlin-west-v2-'+room
  const tell=(type,data={})=>{if(!done)event({t:type,...data})}
  function stop(){
   if(done)return
   done=true;clearTimeout(deadline);clearTimeout(retry);clearInterval(interval)
   try{conn?.close();peer?.destroy()}catch{}
  }
  function fail(message){if(!done){stop();event({t:'error',message})}}
  function send(m){if(done)return
   if(hub)hub.recv(id,m)
   else if(conn?.open)conn.send(m)
  }
  function receive(m){
   if(!m||done)return
   last=now()
   if(m.t==='song'||m.t==='chunk'){
    try{download(m)}catch{fail('Could not receive room tracks. Please rejoin.')}
    return
   }
   if(m.t==='error'){fail(m.message);return}
   if(m.t==='pong'){
    const rtt=last-m.sent
    if(rtt<best+5){best=Math.min(best,rtt);delta=m.now-(last+m.sent)*.5}
    return
   }
   if(m.t==='welcome'){id=m.id;delta=create?0:m.now-last}
   if(m.t==='state'&&id&&!ready){
    ready=true;clearTimeout(deadline)
    tell('joined',{id,room})
   }
   if(ready)event(m)
  }
  function host(c){
   if(hub.size()>=limit){c.on('open',()=>c.send({t:'error',message:'Room full. Limit 15 people'}));return}
   let guest=null
   const write=packet=>{if(c.open)c.send(packet)}
   const transfer=ClubLibrary.sender(write)
   const timer=setTimeout(()=>{if(!guest)c.close()},10000)
   function drop(){clearTimeout(timer);transfers.delete(transfer);if(guest){hub.leave(guest);guest=null}}
   c.on('data',m=>{
    if(!guest&&m?.t==='hello'){
     guest=hub.join(m.profile,msg=>{
      write(msg)
      if(msg.t==='welcome'){transfers.add(transfer);transfer.hello()}
     },()=>c.close(),c.peer)
    }else if(guest&&m?.t==='receipt')transfer.ack(m)
    else if(guest)hub.recv(guest,m)
   })
   c.on('close',drop);c.on('error',drop)
  }
  async function dial(){
   if(done)return
   if(globalThis.loadClubNetwork){
    try{await globalThis.loadClubNetwork()}
    catch{fail('Could not load multiplayer. Try again or choose Free roam.');return}
    if(done)return
   }
   try{
    if(!globalThis.Peer||!globalThis.RTCPeerConnection){fail('This browser does not support WebRTC. Try Chrome or Safari.');return}
    peer=new Peer(create?key:undefined,{debug:0,secure:true})
    deadline=setTimeout(()=>fail('Connection failed. Check your code and network or try another browser.'),20500)
    if(create)peer.on('connection',host)
    peer.on('open',()=>{
     clearTimeout(retry)
     if(done||ready)return
     if(create){
      hub=authority(Tracks,Berlin.ground)
      id=hub.join(profile,receive,undefined,peer.id);interval=setInterval(hub.tick,80)
     }else{
      conn=peer.connect(key,{serialization:'json',reliable:true})
      conn.on('open',()=>{
       conn.send({t:'hello',profile})
       let n=0
       interval=setInterval(()=>{
        if(now()-last>26000){fail('Lost connection to the host. Please rejoin.');return}
        if(n++<6||n%12===0)send({t:'ping',sent:now()})
       },400)
      })
      conn.on('data',receive)
      conn.on('close',()=>fail('The host left or the connection dropped.'))
      conn.on('error',()=>fail('Could not join. Check your code and connection.'))
     }
    })
    peer.on('disconnected',()=>{
     if(done)return
     if(create&&ready){
      tell('signal',{online:false})
      const reconnect=()=>{if(done||!peer.disconnected)return
       try{peer.reconnect()}catch{}
       retry=setTimeout(reconnect,5500)}
      retry=setTimeout(reconnect,2000)
     }
    })
    peer.on('open',()=>tell('signal',{online:true}))
    peer.on('error',e=>{
     if(done||ready)return
     fail(e.type==='peer-unavailable'?'Room not found. Check the code and ask the host to keep the tab open.':
      e.type==='unavailable-id'?'Code already in use. Create a new room.':'Cannot reach PeerJS. Try again or switch networks.')
    })
   }catch{fail('Connection failed. Refresh the page.')}
  }
  queueMicrotask(dial)
  function add(name,bpm,bytes){
   if(!hub||done||!ready)return
   ClubLibrary.add(name,bpm,bytes)
   for(const transfer of transfers)transfer.more()
   tell('library',{song:Tracks.at(-1)})
  }
  return {send,stop,add,peer:()=>peer,time:()=>now()+delta}
 }
 return {code,valid,limit,booth,near,consoles,position,advance,authority,solo,connect}
})()
if(typeof module!=='undefined')module.exports=ClubRoom

;
// Speaker centres follow the front and rear stacks in berlin.py.
const stacks=[[[4.05,8.91,2.6],[-4.05,8.91,2.6],[5.42,-4.14,2],[-5.42,-4.14,2]],
 [[-22.57,8.01,5.4],[-13.93,8.01,5.4]]]
function bearing(x,y,yaw,px,py){
 const u=px-x,v=py-y
 return (u*Math.cos(yaw)-v*Math.sin(yaw))/Math.hypot(u,v,1)
}
function speakerField(hall,x,y,z,yaw){
 let pan=0,total=0,nearest=Infinity
 for(const [px,py,pz] of stacks[hall]){
  const distance=Math.hypot(px-x,py-y,pz-z-1.6)
  const weight=1/(3+distance*distance)
  pan+=bearing(x,y,yaw,px,py)*weight
  total+=weight
  nearest=Math.min(nearest,distance)
 }
 const near=1/(1+(nearest/4)**2)
 const outside=hall===0&&(z< -2.5||x>11||y< -10)
 return {pan:outside&&x< -11?.58*bearing(x,y,yaw,x< -24.2?-24.2:-14.4,x< -24.2?-5.5:-3):outside?.58*bearing(x,y,yaw,x>11?10:0,y< -18?-18:-5):pan/total*(.42+.41*near),
  gain:.86+.31*near,send:(hall?.082:.15)*(1-.68*near)}
}
function clubSpace(ac,bus,filter,outputs){
 const target=(param,value,s=.085)=>param.setTargetAtTime(value,ac.currentTime,s)
 function gain(value=0){const g=ac.createGain();g.gain.value=value;return g}
 function tone(type,f,q=.7){
  const n=ac.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n
 }
 // Preserve the stereo master and mix quiet, filtered lateral wall returns.
 const rigs=outputs.map((out,i)=>{
  const balance=ac.createStereoPanner(),level=gain(.92),send=gain()
  out.connect(balance).connect(level).connect(filter)
  out.connect(send)
  for(const side of [-1,1]){
   const delay=ac.createDelay(.2),pan=ac.createStereoPanner()
   delay.delayTime.value=(i?.031:.053)+side*.009
   pan.pan.value=side*.82
   const damp=tone('lowpass',i?4100:2900)
   send.connect(delay).connect(damp).connect(pan).connect(filter)
   damp.connect(gain(i?.19:.31)).connect(delay)
  }
  return {balance,level,send}
 })
 const ambience=gain(),voices=gain(),air=gain(),talk=ac.createStereoPanner(),hush=tone('lowpass',2100)
 voices.connect(hush).connect(talk).connect(ambience)
 air.connect(ambience);ambience.connect(bus)
 let chatter,playing=false,session=0,last=-1,previous,steps=0,nextGlass=0,side=1
 const loops=[]
 function play(buffer,dest,pan=0,level=1,rate=1,loop=false,offset=0){
  const src=ac.createBufferSource(),stereo=ac.createStereoPanner()
  src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate;stereo.pan.value=pan
  src.connect(stereo).connect(gain(level)).connect(dest)
  src.start(0,offset)
  if(loop)loops.push(src)
 }
 function buffer(seconds,sample){
  const b=ac.createBuffer(1,Math.floor(seconds*24000),24000)
  const data=b.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=sample(i/24000)
  return b
 }
 const noise=()=>Math.random()*2-1
 const shoe=buffer(.26,t=>Math.min(1,t*280)*(.43*Math.sin(6.283*t*(125-150*t))*Math.exp(-25*t)+noise()*(.18*Math.exp(-62*t)+.023*Math.exp(-18*t))))
 const metal=buffer(.51,t=>Math.min(1,t*400)*Math.exp(-12*t)*(.32*Math.sin(1460*t)+.19*Math.sin(3523*t)+.053*Math.sin(8187*t)))
 const glass=buffer(.69,t=>Math.min(1,t*780)*Math.exp(-7*t)*(.33*Math.sin(8104*t)+.16*Math.sin(16732*t)+.1*Math.sin(27677*t)))
 function start(){
  if(playing)return
  playing=true
  const id=++session
  for(const sign of [-1,1]){
   const wind=tone('lowpass',sign<0?450:720)
   wind.connect(air)
   play(buffer(3.2,noise),wind,.7*sign,1,1,true)
  }
  chatter??=fetch('murmur.mp3?v=37d463ebb4de',{priority:'low'}).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).catch(()=>{chatter=null;return null})
  chatter.then(b=>{
   if(!b||!playing||id!==session)return
   play(b,voices,-.76,.73,.975,true)
   play(b,voices,.75,.73,1.023,true,9.2)
  })
 }
 function update(x,y,z,yaw,walking){
  start()
  const t=ac.currentTime
  if(t-last<.03)return
  last=t
  if(previous&&previous[0]===x&&previous[1]===y&&previous[2]===z&&previous[3]===yaw&&t<nextGlass){if(!walking)steps=0;return}
  rigs.forEach(({balance,level,send},i)=>{
   const field=speakerField(i,x,y,z,yaw)
   target(balance.pan,field.pan)
   target(level.gain,field.gain)
   target(send.gain,field.send)
  })
  const zone=Berlin.zone(x,y,z),wc=zone>=7&&zone<=9,outdoor=zone===0||zone===6||zone===13
  let nearest=Infinity,bar
  for(const [,px,py,pz] of Berlin.barStaff){
   const d=Math.hypot(px-x,py-y,3*(pz-z))
   if(d<nearest){nearest=d;bar=[px,py]}
  }
  const desk=bearing(x,y,yaw,...bar)
  target(voices.gain,zone===10||zone===11?.014:wc?.043:outdoor?.115:.076+.156/(1+(nearest/4)**2),.32)
  target(hush.frequency,wc?680:outdoor?1740:2350,.22)
  target(talk.pan,desk*.48/(1+(nearest/5)**2))
  target(air.gain,outdoor?.078:.006,.5)
  if(wc||nearest>=4.2)nextGlass=t+1
  else if(t>nextGlass){
   play(glass,ambience,desk,.092/(1+.24*nearest),.75+Math.random()*.55)
   nextGlass=t+3+Math.random()*6
  }
  const travel=previous?Math.hypot(x-previous[0],y-previous[1]):0
  previous=[x,y,z,yaw]
  if(!walking||travel>.95){steps=0;return}
  steps+=travel
  if(steps>=.8){
   steps-=.8;side*=-1
   const rate=.91+Math.random()*.16
   play(shoe,ambience,side*.14,.175,rate)
   if(y<12&&(z> -5&&z<0||z>0&&z<4))play(metal,ambience,side*.16,.096,rate)
  }
 }
 function stop(){
  playing=false
  for(const src of loops.splice(0))src.stop(ac.currentTime+.25)
 }
 return {update,stop,volume(value){target(ambience.gain,value,.055)},reset(){previous=null;steps=0;nextGlass=ac.currentTime+1}}
}

;
// Mix the two decks locally. Transport changes use the host's monotonic clock.
function clubAudio(report){
 let space,visiting=false
 let ac,master,filter,bus,travel,active=false,muted=false,when,where=[0,-10],lastCheck=0
 const dual=typeof Berlin!=='undefined'
 const cache=new Map(),chains=[],mixes=[],outputs=[]
 let focus=0,previousBlend=0
 let duck=1
 function open(){
  if(!ac){
   ac=new AudioContext()
   master=ac.createGain();master.gain.value=0
   filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=-1
   bus=ac.createDynamicsCompressor();bus.threshold.value=-7;bus.ratio.value=5
   filter.connect(master).connect(bus).connect(ac.destination)
   for(let h=0;h<(dual?2:1);h++){
    const output=ac.createGain()
    output.gain.value=dual?0:1;if(!dual)output.connect(filter);outputs.push(output)
   }
   if(dual){
    space=clubSpace(ac,bus,filter,outputs)
    // A mono constant through an equal-power panner generates two gain envelopes.
    // The music itself stays stereo. Automating one parameter also handles mid-fade reversals.
    const control=ac.createConstantSource(),split=ac.createChannelSplitter(2)
    travel=ac.createStereoPanner()
    travel.channelCount=1;travel.channelCountMode='explicit';travel.pan.value=-1
    control.offset.value=1;control.connect(travel).connect(split)
    outputs.forEach((out,i)=>split.connect(out.gain,i))
    control.start()
   }
   for(let i=0;i<outputs.length*2;i++){
    const gain=ac.createGain(),eq=['lowshelf','peaking','highshelf'].map((type,j)=>{
     const q=ac.createBiquadFilter();q.type=type;q.frequency.value=[180,1100,5500][j];return q
    })
    const low=ac.createBiquadFilter(),high=ac.createBiquadFilter(),level=ac.createAnalyser()
    low.type='lowpass';high.type='highpass';low.Q.value=high.Q.value=-2
    low.frequency.value=ac.sampleRate/2;high.frequency.value=0
    level.fftSize=1024
    eq[0].connect(eq[1]).connect(eq[2]).connect(low).connect(high).connect(level).connect(gain).connect(outputs[i>>1])
    chains.push({gain,eq,low,high,level,samples:new Float32Array(level.fftSize)})
   }
  }
  ac.resume().catch(()=>report('Tap the speaker icon to start the music'))
 }
 function ready(i,hall){
  if(!cache.has(i)){
   const t=Tracks[i],entry={abort:new AbortController()}
   cache.set(i,entry)
   const source=t.bytes?Promise.resolve(t.pending).then(()=>t.bytes.slice().buffer):
    fetch(t.file,{signal:entry.abort.signal,priority:hall===focus?'high':'low'}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
   source
    .then(data=>cache.get(i)===entry?ac.decodeAudioData(data):null).then(buffer=>{
     if(cache.get(i)!==entry)return
     entry.buffer=buffer
     entry.len=buffer.duration-(t.offset||0)
     if(entry.len<=0)throw Error()
     const samples=buffer.getChannelData(0),step=entry.len*buffer.sampleRate/128
     entry.peaks=Array.from({length:128},(_,j)=>{
      let peak=0
      for(let pos=0;pos<step;pos+=25)peak=Math.max(peak,Math.abs(samples[Math.floor((t.offset||0)*buffer.sampleRate+j*step+pos)]||0))
      return peak
     })
     mixes.forEach(apply)
    }).catch(()=>{if(cache.get(i)!==entry)return;cache.delete(i);report('Could not load “'+t.name+'”. Select the track again.')})
  }
  return cache.get(i)
 }
 function shut(c,at){
  if(!c.src)return
  const {src,gate}=c
  gate.gain.cancelScheduledValues(at);gate.gain.setTargetAtTime(0,at,.006)
  src.stop(at+.04);c.src=null
 }
 function apply(mix,hall){
  if(!active||!ac||!mix)return
  mix.decks.forEach((d,i)=>{
   const c=chains[i+hall*2],t=ac.currentTime,dt=Math.max(0,(d.at-when())/1000),at=t+dt
   const entry=d.lazy?null:ready(d.track,hall)
   c.gain.gain.setTargetAtTime(d.gain*Math.cos((i===0?mix.fade:1-mix.fade)*Math.PI/2),t,.022)
   for(const [j,key] of ['bass','mid','high'].entries())c.eq[j].gain.setTargetAtTime(d[key],t,.022)
   const fx=d.filter||0
   c.low.frequency.setTargetAtTime(ac.sampleRate*.5*Math.pow(210,Math.min(0,fx)),t,.024)
   c.high.frequency.setTargetAtTime(6400*Math.max(0,fx)**2.4,t,.024)
   const stamp=[d.track,d.at,d.pos,d.on,d.rate,d.loop?.start,d.loop?.end].join('/')
   if(!d.on||!entry?.buffer){shut(c,at);c.stamp='';return}
   if(c.src&&stamp===c.stamp)return
   shut(c,at)
   const source=ac.createBufferSource(),gate=ac.createGain(),start=ClubRoom.position(d,when())%entry.len
   const offset=Tracks[d.track].offset||0
   source.buffer=entry.buffer;source.loop=true;source.loopStart=offset+(d.loop?.start||0)
   source.loopEnd=offset+Math.min(entry.len,d.loop?.end??entry.len)
   source.playbackRate.value=d.rate
   gate.gain.value=0;gate.gain.setTargetAtTime(1,at,.004)
   source.connect(gate).connect(c.eq[0])
   source.start(at,offset+start)
   source.onended=()=>{source.disconnect();gate.disconnect()}
   Object.assign(c,{src:source,gate,stamp,start,at})
  })
 }
 function distance(x,y,z=0){
  where=[x,y,z]
  if(!ac)return
  if(dual){
   space.volume(active&&visiting&&!muted?duck:0)
   const blend=Berlin.blend(x,y,z)
   if(blend!==previousBlend){
    const jump=Math.abs(blend-previousBlend)>.25
    travel.pan.setTargetAtTime(2*blend-1,ac.currentTime,jump?.32:.105)
    previousBlend=blend
   }
   const [cutoff,gain]=Berlin.acoustics(x,y,z)
   filter.frequency.setTargetAtTime(cutoff,ac.currentTime,.18)
   master.gain.setTargetAtTime(!active||muted?0:duck*gain,ac.currentTime,.18)
   return
  }
  const annex=y< -12,far=Math.min(1,Math.hypot(x,9-y)/22)
  filter.frequency.setTargetAtTime(annex?(x<0?860:330):18500-10500*far,ac.currentTime,.14)
  master.gain.setTargetAtTime(!active||muted?0:duck*(annex?.28:.68-.22*far),ac.currentTime,.12)
 }
 function check(){
  if(!active||!ac||ac.state!=='running'||when()-lastCheck<1600)return
  lastCheck=when()
  mixes.forEach((mix,hall)=>{
   let resync=false
   mix.decks.forEach((d,i)=>{
    const c=chains[i+hall*2]
    if(!d.on||!c.src||ac.currentTime<c.at)return
    const error=ClubRoom.position(d,when())-c.start-(ac.currentTime-c.at)*d.rate
    const len=d.loop?d.loop.end-d.loop.start:cache.get(d.track)?.len||1
    if(Math.abs(error-Math.round(error/len)*len)>.085){c.stamp='';resync=true}
   })
   if(resync)apply(mix,hall)
  })
 }
 return {open,listen(x,y,z,yaw,walk){if(active&&visiting)space?.update(x,y,z,yaw,walk)},
  start(clock,inside=false){visiting=inside;space?.reset();when=clock;active=true;lastCheck=0;distance(...where)},
  set(state,hall=0){
   mixes[hall]=state
   // Only retain decoded audio for the decks currently in use.
   const used=new Set()
   mixes.forEach(m=>m.decks.forEach(d=>used.add(d.track)))
   for(const [key,entry] of cache)if(!used.has(key)){cache.delete(key);entry.abort.abort()}
   apply(state,hall)
  },
  focus(hall){focus=hall},distance,check,context:()=>ac,
  speech(on){const next=on?.49:1;if(next!==duck){duck=next;distance(...where)}},
  mute(value){muted=value;if(!value)open();distance(...where)},
  info:i=>cache.get(i),
  level(i){
   const c=chains[focus*2+i],mix=mixes[focus]
   if(!c?.src||!mix)return 0
   c.level.getFloatTimeDomainData(c.samples)
   let peak=0
   for(const v of c.samples)peak=Math.max(peak,Math.abs(v))
   return Math.min(1,Math.max(0,1+20*Math.log10(Math.max(.001,peak*mix.decks[i].gain))/40))
  },
  async inspect(bytes){
   const buffer=await ac.decodeAudioData(bytes.slice().buffer)
   return buffer.duration
  },
  clear(){for(const key of cache.keys())if(key>=ClubLibrary.initial)cache.delete(key)},
  stop(){space?.stop();visiting=false;active=false;mixes.length=0;for(const entry of cache.values())entry.abort.abort();cache.clear();focus=0;distance(0,-10,0);for(const c of chains)shut(c,ac.currentTime)}}
}

;
// Pose in metres, +Y forward and +Z up. 15 bind-relative transforms drive the wardrobe.
const ClubRig=(()=>{
 const {sin,cos,hypot,sqrt,max,min,PI}=Math
 const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
 const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const norm=a=>scale(a,1/max(1e-8,hypot(...a)))
 const rotate=(r,p)=>[0,1,2].map(j=>r[0][j]*p[0]+r[1][j]*p[1]+r[2][j]*p[2])
 const combine=(r,b)=>b.map(axis=>rotate(r,axis))
 function angles(x=0,y=0,z=0){
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
  return [[e*c,f*c,-d],[e*d*b-f*a,f*d*b+e*a,c*b],[e*d*a+f*b,f*d*a-e*b,c*a]]
 }
 function legAxis(a,b){
  const z=norm(sub(a,b)),x=norm(cross([0,1,0],z))
  return [x,cross(z,x),z]
 }
 function pose(h,time,weights,out){
  const [rest,groove,hands,side,shuffle,wave,walk,dj]=weights
  const dance=groove+hands+side+shuffle+wave
  const phase=sin(h.id*16.883),beat=h.beat*2*PI+phase*.28
  const t=beat*.5,u=sin(t),v=cos(t),down=.5+.5*cos(beat)
  const breath=sin(time*2.7+h.id),walkT=h.stride||0
  const sw=sin(walkT),cw=cos(walkT)
  const travel=.081*side+.036*hands+.048*groove+.068*wave+.046*shuffle
  // Stagger the staff's reach, wipe and return instead of cycling a dance.
  const cycle=time*(1.15+.09*h.style)+h.id*2.39
  const serve=h.staff ? (h.handoff??(.5+.5*sin(cycle))) : 0
  const wipe=h.staff&&h.handoff==null ? serve*sin(3*cycle) : 0
  // A short gesture, a nod, then a pause. Offset the rhythm per person.
  const chat=h.social?Math.max(0,sin(time*.92+h.id*1.76))**2:0
  const gesture=chat*(.82+.18*sin(5*time+h.id))
  const swing=.024*gesture+.045*wipe+travel*u+walk*.025*cw+rest*.009*breath
  const sit=h.sit||0
  const z=.931-.04*walk+.031*walk*cw*cw-dance*(.028+.046*down)-.036*shuffle-.025*dj+rest*.003*breath
  const hip=[swing,-dance*.033-down*.018*groove,z+(sit?(h.height+.095-z)*sit:0)]
  const pelvis=angles(-.017+.072*v*wave,-.047*u*dance,(.104*dance+.101*wave)*v+.126*walk*sw)
  const root=angles(0,0,-h.yaw)
  const height=h.preview?1:1+sin(h.id*5.49)*.026
  const location=[h.x,h.y,h.z]
  function joint(i,basis,center,ref){
   const b=combine(root,basis)
   const pos=plus(location,scale(rotate(root,sub(center,rotate(basis,ref))),height))
   let q=i*16
   for(let j=0;j<3;j++){
    out[q++]=b[j][0]*height;out[q++]=b[j][1]*height;out[q++]=b[j][2]*height;out[q++]=0
   }
   out[q++]=pos[0];out[q++]=pos[1];out[q++]=pos[2];out[q]=1
  }
  joint(0,pelvis,hip,[0,0,.94])
  const lean=-.12*sit-.105*serve-.016-.096*walk-.37*dj-.12*groove-.067*side-.105*shuffle+.117*wave*sin(t+.7)-.039*down*dance+.021*rest*breath
  const rock=.117*side*v+.08*groove*u+.122*wave*sin(t-.7)+.043*hands*u-.045*walk*cw+.037*dj*sin(t*.5)
  const twist=.17*gesture+.15*wipe-.19*groove*v-.13*hands*v-.22*side*v-.17*shuffle*v+.213*wave*u-.154*walk*sw+.107*dj*sin(t*.5)
  const torso=angles(lean,rock,twist)
  const spine=plus(hip,rotate(pelvis,[0,0,.2]))
  const top=(x,z)=>plus(spine,rotate(torso,[x,0,z-1.14]))
  joint(1,torso,spine,[0,0,1.14])
  const head=angles(.108*chat*sin(time*5)-.15*serve+.41*lean-.11*down*dance-.222*dj+.041*breath,.53*rock-.056*v*dance,.46*twist+.145*sin(.5*t+phase)*dance+.105*rest*sin(time*.95+h.id))
  joint(2,head,plus(top(0,1.495),rotate(torso,[0,.01,0])),[0,.01,1.495])
  for(const s of [-1,1]){
   const j=s<0?3:9,x=.2*s
   const bounce=(.5+.5*u*s)
   const alt=sin(t+s*1.56)
   const raise=(hands*(.91+.09*s*u)+groove*max(0,s*phase)*.93*max(0,sin(.25*t))**2)
   const fan=wave*(.51+.49*sin(t+s*.88))
   const serving=h.staff ? (s===(h.id%2?1:-1)?serve:1-serve)*.63+.37 : 0
   const signal=s===1?h.signal||0:0
   const talk=s===(h.id%2?1:-1)?gesture:0
   const upper=.38*sit+.93*signal+.52*talk+1.13*serving+(-.073*rest+.465*walk*sw*s+.18*dance+1.26*dj+.193*groove*s*v+.19*shuffle*s*u-.24*raise)
   const spread=.145+.042*rest+.031*walk+.11*dj+.26*dance+.162*side*s*u+.32*groove*bounce+1.86*raise+1.89*fan
   const turn=.29*wipe+s*(.17*dance+.125*walk+.01*dj-.41*raise-.26*fan)
   const carry=h.cup&&s===1&&!h.dj
   const sip=h.sip||0,reach=h.reach||0
   const R=combine(torso,carry?angles(.32+.07*sw*walk+.26*sip+.8*reach,-.21+.32*sip+.33*reach,.1):angles(upper,-s*spread,turn))
   const shoulder=top(x,1.415)
   joint(j,R,shoulder,[x,0,1.415])
   const elbow=plus(shoulder,rotate(R,[0,0,-.297]))
   const flex=.84*sit+1.58*signal+1.13*talk+(h.staff?1.18-.32*serving:.24)*rest+.423*walk+(1.113+.09*sin(.5*t+s))*dj+groove*(1.15+.41*s*u)+side*(1.47+.4*s*v)+shuffle*(1.04+.39*s*v)+.225*hands+.24*wave
   const lateral=1.16*raise+.46*fan+wave*.51*sin(t+s*.88-.7)
   const lower=combine(R,carry?angles(1.38+1.02*sip-.67*reach,0,.18+.21*sip):angles(flex,-s*lateral,s*(.42*groove+.36*side+.06*dj+.11*rest+.18*shuffle)))
   joint(j+1,lower,elbow,[x,0,1.118])
   const wrist=plus(elbow,rotate(lower,[0,0,-.26]))
   const hand=carry?lower:combine(lower,angles(-.12*rest-.067*walk-.38*dj+.232*dance*sin(t+s*.87),s*(.22*dance*sin(beat)-.056*rest),s*(.16+.58*dj+.36*wave*alt)))
   joint(j+2,hand,wrist,[x,0,.858])
   // A planted foot and a forward pole determine the knee using the cosine rule.
   const hx=.098*s
   const start=plus(hip,rotate(pelvis,[hx,0,0]))
   const step=max(0,s*v),lift=max(0,s*cw)
   const travelX=s*(.124+.046*dance+.076*side*step*step-.026*walk)+.071*shuffle*u
   const travelY=.41*sit+.036*s*(1-walk)+.285*s*walk*sw+shuffle*.205*s*u+.043*s*groove
   const high=.112*walk*lift+.04*step*(side+hands+groove)+shuffle*.144*step*step+.019*wave*bounce
   const goal=[travelX,travelY,.092+high],delta=sub(goal,start),dist=hypot(...delta)
   const dir=norm(delta),len=min(.8475,dist)
   const along=(.43**2-.418**2+len*len)/(2*len)
   const pole=norm(cross(dir,cross([.137*s,1,0],dir)))
   const knee=plus(start,plus(scale(dir,along),scale(pole,sqrt(max(0,.43**2-along**2)))))
   joint(j+3,legAxis(start,knee),start,[hx,0,.94])
   joint(j+4,legAxis(knee,goal),knee,[hx,0,.51])
   joint(j+5,angles(-.27*walk*lift+.35*shuffle*step*step,0,-.079*s-.19*s*shuffle*step),goal,[hx,0,.092])
  }
  return out
 }
 function mode(h){return h.dj?7:h.walk?6:h.dance||0}
 function weights(h){return Float32Array.from({length:8},(_,i)=>+(i===mode(h)))}
 return {pose,mode,weights}
})()
if(typeof module!=='undefined')module.exports=ClubRig

;
// Skinning for the supplied character. Coordinates use the same metre / +Z convention as the club.
function clubDoor(g,program,bytes,image){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const [vertices,indices,bones,frames]=[4,8,12,16].map(i=>v.getUint32(i,true))
 const seconds=v.getFloat32(20,true),base=v.getFloat32(24,true)
 const stride=22,first=28+bones*frames*64,last=first+stride*vertices
 if(v.getUint32(0)!==0x53564e31||!bones||bones>32||!frames||!(seconds>0)||last+indices*2!==bytes.length)throw Error('The entrance model is damaged')
 const transforms=new Float32Array(bytes.buffer,bytes.byteOffset+28,bones*frames*16)
 const pose=new Float32Array(bones*16)
 const p=program(`#version 300 es
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec2 uv;
 layout(location=3) in vec4 joints;
 layout(location=4) in vec4 weights;
 uniform mat4 rig[${bones}];
 uniform mat3 basis;
 uniform vec3 eye,foot;
 uniform vec2 projection,turn;
 uniform float lift;
 out vec2 tex;
 out vec3 N,P;
 void main(){
  ivec4 j=ivec4(joints);
  mat4 m=rig[j.x]*weights.x+rig[j.y]*weights.y+rig[j.z]*weights.z+rig[j.w]*weights.w;
  vec3 local=(m*vec4(position/8192.,1.)).xyz;
  mat2 r=mat2(turn.x,turn.y,-turn.y,turn.x);
  P=foot+vec3(r*local.xy,(local.z-lift)*length(turn));
  N=mat3(m)*normal;
  N.xy=r*N.xy/length(turn);
  tex=uv;
  vec3 q=(P-eye)*basis;
  gl_Position=vec4(q.xy*projection,1.0008*q.z-.076,q.z);
 }`,`#version 300 es
 precision highp float;
 in vec2 tex; in vec3 N,P;
 uniform sampler2D albedo;
 uniform vec3 eye,foot;
 out vec4 color;
 void main(){
  vec3 n=normalize(N),v=normalize(eye-P);
  vec3 a=texture(albedo,tex).rgb;
  vec3 key=normalize(vec3(.4,-.78,.74)),edge=normalize(vec3(.64,.74,.46));
  vec3 light=vec3(.39,.42,.49)+vec3(1.19,1.27,1.41)*max(0.,dot(n,key))+vec3(1.48,.57,.18)*max(0.,dot(n,edge));
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 c=a*a*light*(.48+.52*smoothstep(0.,1.35,P.z-foot.z));
  c+=vec3(.44,.55,.72)*pow(max(0.,dot(n,normalize(key+v))),28.)*.14;
  c+=vec3(.93,.43,.22)*rim*(.042+.26*max(0.,dot(n,edge)));
  c+=vec3(.046,.063,.078)*min(1.,length(eye-P)*.017);
  color=vec4(sqrt(c/(.87+c)),1.);
 }`)
 const loc=Object.fromEntries(['eye','foot','lift','projection','basis','turn','albedo','rig[0]'].map(k=>[k,g.getUniformLocation(p,k)]))
 const vao=g.createVertexArray()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,bytes.subarray(first,last),g.STATIC_DRAW)
 for(const [i,n,type,norm,offset] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,2,g.UNSIGNED_SHORT,true,10],[3,4,g.UNSIGNED_BYTE,false,14],[4,4,g.UNSIGNED_BYTE,true,18]]){
  g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,type,norm,stride,offset)
 }
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ELEMENT_ARRAY_BUFFER,bytes.subarray(last),g.STATIC_DRAW)
 g.bindVertexArray(null)
 const T=g.TEXTURE_2D
 g.activeTexture(g.TEXTURE6);g.bindTexture(T,g.createTexture())
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
 g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
 g.texParameteri(T,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(T,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
 g.generateMipmap(T)
 g.useProgram(p)
 const {x,y,z,angle,scale}=Berlin.door
 g.uniform1i(loc.albedo,6);g.uniform1f(loc.lift,base);g.uniform3f(loc.foot,x,y,z)
 g.uniform2f(loc.turn,scale*Math.cos(angle),scale*Math.sin(angle))
 let camera,time
 function draw(w,h){
  const [X,Y,Z,yaw,pitch]=camera
  if(X> -18||Math.abs(Y-y)>20||Z>0)return
  const a=Math.sin(yaw),b=Math.cos(yaw),d=Math.cos(pitch),e=Math.sin(pitch)
  if((x-X)*a+(y-Y)*b<-.75)return
  const f=(time%seconds)/seconds*frames,i=Math.floor(f),frac=f-i
  const l=i*pose.length,r=((i+1)%frames)*pose.length
  for(let k=0;k<pose.length;k++)pose[k]=transforms[l+k]*(1-frac)+transforms[r+k]*frac
  const zoom=1.13*Math.max(1,Math.min(1.52,.685*h/w))
  g.useProgram(p);g.bindVertexArray(vao)
  g.uniform3f(loc.eye,X,Y,Z);g.uniform2f(loc.projection,zoom,zoom*w/h)
  g.uniformMatrix3fv(loc.basis,false,[b,-a,0,-a*e,-b*e,d,a*d,b*d,e])
  g.uniformMatrix4fv(loc['rig[0]'],false,pose)
  g.drawElements(g.TRIANGLES,indices,g.UNSIGNED_SHORT,0)
  g.bindVertexArray(null)
 }
 return {prepare(cam,t){camera=cam;time=t},draw}
}

;
function mirrorPlane(x,y,z){
 if(y<=-10)return -1
 if(x< -11.2&&z>4.1)return 4
 return x>=-11.2&&z>.1&&x<16?0:-1
}
// Conservative actor bounds in the same camera basis as project(). Keep the
// reflection if it is in view even when the actor itself is above the image.
function actorFrustum([x,y,z,yaw,pitch],aspect,reflect){
 const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.cos(pitch),s=Math.sin(pitch)
 const sx=1.13*Math.max(1,Math.min(1.52,.685/aspect)),sy=sx*aspect
 const floor=mirrorPlane(x,y,z)
 const radius=1.65,mx=radius*Math.hypot(sx,1),my=radius*Math.hypot(sy,1)
 function inside(right,forward,dz){
  const depth=forward*c+dz*s
  return depth>=-radius&&right<=depth+mx&&Math.abs(dz*c-forward*s)*sy<=depth+my
 }
 return h=>{
  const dx=h.x-x,dy=h.y-y,r=Math.abs(dx*b-dy*a)*sx,f=dx*a+dy*b
  const body=inside(r,f,h.z+1-z)
  const mirror=reflect&&h.z>=floor-.1&&inside(r,f,2*floor-h.z-1-z)
  return (body?2:0)|(mirror?1:0)
 }
}
if(typeof module!=='undefined')module.exports=actorFrustum

// The same joint palette drives the detailed and distant meshes as well as reflections.
function clubPeople(g,program,bytes){
 const project=`
 uniform vec3 eye,rightV,upV,front;
 uniform vec2 size;uniform float mirrorZ;
 vec4 project(vec3 pos){
  vec3 q=pos-eye;
  float zoom=clamp(.685*size.y/size.x,1.,1.52),w=dot(q,front);
  return vec4(dot(q,rightV)*zoom*1.13,dot(q,upV)*zoom*1.13*size.x/size.y,1.0008*w-.076,w);
 }`
 const vs=`#version 300 es
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 norm;
 layout(location=2) in vec3 dye;
 layout(location=3) in vec4 skinInfo;
 uniform mat4 bones[15];
 uniform int pass;
 uniform float tint;
 out vec3 P,N,base,rest;
 flat out int kind;
 `+project+`
 void main(){
  int i=int(skinInfo.y),j=int(skinInfo.z);
  float w=skinInfo.w/255.;
  mat4 tr=bones[i]*(1.-w)+bones[j]*w;
  rest=point/8192.;
  P=(tr*vec4(rest,1.)).xyz;
  N=mat3(tr)*norm;
  kind=int(skinInfo.x);
  base=dye*dye*(kind==5?tint:1.);
  vec3 v=P;if(pass==1)v.z=2.*mirrorZ-v.z;
  gl_Position=project(v);
 }`
 const fs=`#version 300 es
 precision highp float;
 in vec3 P,N,base,rest;
 flat in highp int kind;
 uniform vec3 eye;
 uniform float pulse,clock,lift;uniform highp int pass;
 ${trussLight}
 out vec4 color;
 void main(){
  vec3 n=normalize(N),v=normalize(eye-P),r=reflect(-v,n);
  float rim=pow(max(0.,1.-abs(dot(v,n))),3.);
  vec3 hot=vec3(1.,.049,.095),blue=vec3(.139,.32,1.);
  float stage=max(.018,.39+.73*n.y+.37*n.z);
  float cold=max(.018,.39-.71*n.x+.34*n.z);
  float sweep=.5+.5*sin(.59*P.y-1.42*P.x+clock*1.41);
  vec3 light=vec3(.13,.095,.205)+hot*stage*(.92+.84*pulse)+blue*cold*(.42+.86*sweep);
  light+=vec3(.79,.27,.11)*clamp((P.x-4.)*.52,0.,1.);
  if(P.y< -12.)light=P.x<0.?vec3(.97,.43,.22):vec3(.29,.64,.76);
  ${typeof Berlin!=='undefined'?`
  if(P.x< -24.2){
   hot=vec3(.99,.52,.24);blue=vec3(.42,.56,.81);
   light=blue*(.14+.52*max(0.,n.z))+(hot+.42)*max(.0,n.x+.16)*(.31+7./(2.+abs(P.x+25.2)));
  }else if(P.z<-.31){
   hot=vec3(1.,.22,.072);blue=vec3(.39,.29,.26);
   light=vec3(.28,.11,.08)+hot*max(.06,n.z+.21)+blue*cold;
  }else if(P.x< -11.2){
   hot=vec3(.86,.093,.019);blue=vec3(1.,.59,.32);
   light=vec3(.34,.074,.061)+hot*stage+blue*cold*.91;
  }else if(P.y> -10.&&P.z>-.3&&abs(P.x)<10.){
   float spot=footprint(P);
   hot=vec3(.29,.012,.018)+wash.rgb*(.54+spot*1.6);
   blue=vec3(.055,.078,.15)+wash.rgb*(.68+spot);
   light=vec3(.088,.064,.125)+hot*stage+blue*cold+wash.rgb*spot*max(0.,n.z)*2.;
  }else light*=vec3(.98,.91,.89);
  `:''}
  float dist=length(eye-P);
  light+=vec3(.46,.395,.33)*max(0.,dot(n,v)+.13)/(1.+dist*.46);
  vec3 edge=blue*cold*.74+hot*stage*.96;
  float gloss=kind==2?.91:kind==3?.39:kind==4?.12:kind==1?.064:.031;
  vec3 shine=hot*pow(max(0.,r.y),17.)+blue*pow(max(0.,-r.x),14.)+vec3(.86,.64,.51)*pow(max(0.,r.z),20.);
  float fold=kind==5||kind==0?.97+.03*sin(31.*rest.x+4.*sin(16.*rest.z+13.*rest.y)):1.;
  vec3 a=base*light*fold*(.58+.42*smoothstep(.04,1.02,rest.z));
  a+=shine*gloss+rim*(.25+gloss)*edge;
  if(P.x< -11.2&&P.y> -10.&&P.z>3.9){
   float glow=lift*exp(-.14*abs(P.x+23.4));
   a+=vec3(1.,.76,.54)*glow*(base*(.68+3.5*cold)+rim*(.14+.92*cold)+.035*min(dist,9.));
  }
  if(kind==1)a+=base*vec3(.165,.102,.056);
  a+=min(dist*.047,1.)*${typeof Berlin!=='undefined'?'(P.x< -24.2?vec3(.036,.043,.058):P.x< -11.2?vec3(.088,.022,.018):vec3(.053,.018,.048))':'vec3(.064,.013,.081)'};
  if(pass==2)a=smoke(a,eye,P,clock,lift);
  color=vec4(sqrt(a/(.87+a)),1.);
 }`
 const p=program(vs,fs)
 const shadow=program(`#version 300 es
 `+project+`
 uniform vec3 foot[112];
 out vec2 uv;
 void main(){
  uv=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.;
  gl_Position=project(foot[gl_InstanceID]+vec3(uv*vec2(.55,.38),.009));
 }`,`#version 300 es
 precision highp float;
 in vec2 uv;out vec4 color;
 void main(){color=vec4(.012,.006,.02,.69*max(0.,1.-dot(uv,uv)));}
 `)
 const meshes=[],view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(view.getUint32(0)!==0x50483036)throw Error('Character models are damaged')
 let offset=4
 for(let k=0;k<12;k++){
  const n=view.getUint32(offset,true),count=view.getUint32(offset+4,true);offset+=8
  const vao=g.createVertexArray()
  g.bindVertexArray(vao)
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
  g.bufferData(g.ARRAY_BUFFER,bytes.subarray(offset,offset+n*16),g.STATIC_DRAW)
  offset+=n*16
  for(const [i,num,type,unit,pos] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,3,g.UNSIGNED_BYTE,true,9],[3,4,g.UNSIGNED_BYTE,false,12]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,num,type,unit,16,pos)
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer())
  g.bufferData(g.ELEMENT_ARRAY_BUFFER,bytes.subarray(offset,offset+count*2),g.STATIC_DRAW)
  offset+=count*2;meshes.push({vao,count})
 }
 if(offset!==bytes.length)throw Error('Character models did not finish loading')
 g.bindVertexArray(null)
 const loc=(obj,name)=>g.getUniformLocation(obj,name)
 const uniforms=obj=>Object.fromEntries(['eye','rightV','upV','front','size','mirrorZ'].map(n=>[n,loc(obj,n)]))
 // A tapered cup stays upright at the right palm, including in the reflection.
 const cup=typeof Berlin!=='undefined'&&program(`#version 300 es
 `+project+`
 uniform vec3 palm;
 uniform int pass;
 out vec2 uv;
 void main(){
  int i=gl_VertexID/2;
  float a=float(i%25)*6.2831853/24.;
  float t=i>=25?1.:float(gl_VertexID%2);
  float r=i>=25&&gl_VertexID%2==1?0.:mix(.044,.058,t);
  vec3 v=palm+vec3(r*cos(a),r*sin(a),.177*t-.067);
  uv=vec2(a,t);
  if(pass==1)v.z=2.*mirrorZ-v.z;
  gl_Position=project(v);
 }`,`#version 300 es
 precision highp float;
 in vec2 uv;
 uniform vec3 drink;
 uniform float fillLevel;
 out vec4 color;
 void main(){
  vec3 c=uv.y<fillLevel?drink:vec3(.39,.34,.47);
  if(abs(uv.y-.54)<.098)c=vec3(.07,.06,.11);
  if(uv.y>.946||uv.y<.03)c=vec3(.95,.9,1.);
  color=vec4(c*(.76+.24*cos(uv.x*2.))+.18*pow(abs(sin(uv.x)),14.),1.);
 }`)
 const cupCam=cup&&uniforms(cup)
 const cupLoc=cup&&['palm','pass','drink','fillLevel'].map(name=>loc(cup,name))
 const palette=cup&&Berlin.drinks.map(([,,hex])=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255))
 function drawCups(pass,w,h){
  let ready=false
  for(const a of visible){
   const held=a.person.cup
   if(!held||a.person.dj||!(a.passes&pass)||!palette[held.kind])continue
   if(!ready){
    g.useProgram(cup);perspective(cupCam,w,h);g.uniform1i(cupLoc[1],pass)
    ready=true
   }
   const b=a.bones,j=11*16
   const palm=k=>{
    const hand=b[j+12+k]+.16*b[j+k]+.747*b[j+8+k]
    const {counter,take}=a.person
    return counter?counter[k]+(hand-counter[k])*take:hand
   }
   g.uniform3f(cupLoc[0],palm(0),palm(1),palm(2))
   g.uniform3f(cupLoc[2],...palette[held.kind])
   g.uniform1f(cupLoc[3],held.left*.3)
   g.drawArrays(g.TRIANGLE_STRIP,0,50)
   g.drawArrays(g.TRIANGLE_STRIP,50,50)
  }
 }
 const cam=uniforms(p),shadowCam=uniforms(shadow)
 const poseLoc=loc(p,'bones[0]'),footLoc=loc(shadow,'foot[0]'),passLoc=loc(p,'pass'),tintLoc=loc(p,'tint'),timeLoc=loc(p,'clock'),beatLoc=loc(p,'pulse')
 const {sin,cos,hypot}=Math
 let camera,time,beat,lift,lighting
 const washLoc=loc(p,"wash"),rigLoc=loc(p,"rig")
 const vaporLoc=loc(p,'vapor')
 const liftLoc=loc(p,"lift")
 const actors=new Map(),visible=[],seen=new Set()
 const batch=112,feet=new Float32Array(batch*3)
 function prepare(list,view,t,b,aspect,opening=0,lights){
  lighting=lights
  lift=opening
  const dt=Math.max(.001,Math.min(.1,t-(time??t)))
  camera=view;time=t;beat=b;visible.length=0
  const [x,y,z]=view
  const berlin=typeof Berlin!=='undefined'
  const inView=actorFrustum(view,aspect,!berlin||mirrorPlane(x,y,z)>=0)
  seen.clear()
  for(const h of list){
   seen.add(h.id)
   const dx=h.x-x,dy=h.y-y,d=hypot(dx,dy)
   const passes=inView(h)
   if((d<.43&&Math.abs(h.z-z)<2.7)||!Number.isFinite(h.z)||!passes)continue
   let a=actors.get(h.id)
   if(!a){
    a={bones:new Float32Array(15*16),weights:ClubRig.weights(h)}
    actors.set(h.id,a)
   }
   const mode=ClubRig.mode(h)
   for(let j=0;j<a.weights.length;j++){
    a.weights[j]+=((j===mode?1:0)-a.weights[j])*(1-Math.exp(-dt*(mode===6?17:11)))
   }
   ClubRig.pose(h,time,a.weights,a.bones)
   a.style=h.style*2;a.detail=d<(h.npc?4.6:7)
   a.tint=h.npc?(.052+(typeof Berlin!=='undefined'?.19:.843)*(.5+.5*sin(h.id*16.76))):1
   a.passes=passes;a.person=h
   visible.push(a)
  }
  for(const id of actors.keys())if(!seen.has(id))actors.delete(id)
 }
 function perspective(loc,w,h){
  const [x,y,z,yaw,pitch]=camera,a=sin(yaw),b=cos(yaw),d=cos(pitch),e=sin(pitch)
  g.uniform1f(loc.mirrorZ,mirrorPlane(x,y,z))
  g.uniform3f(loc.eye,x,y,z);g.uniform3f(loc.rightV,b,-a,0);g.uniform3f(loc.upV,-a*e,-b*e,d)
  g.uniform3f(loc.front,a*d,b*d,e);g.uniform2f(loc.size,w,h)
 }
 function draw(pass,w,h){
  if(!visible.length)return
  if(pass===2){
   g.useProgram(shadow);perspective(shadowCam,w,h)
   g.enable(g.BLEND);g.depthMask(false);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   // The uniform array limits one draw call, never the number of people.
   let count=0
   function flush(){
    g.uniform3fv(footLoc,feet,0,count*3)
    g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,count)
    count=0
   }
   for(const a of visible)if(a.passes&2){
    const p=a.person
    feet[count*3]=p.x;feet[count*3+1]=p.y;feet[count*3+2]=p.z
    if(++count===batch)flush()
   }
   if(count)flush()
   g.depthMask(true);g.disable(g.BLEND)
  }
  g.useProgram(p);perspective(cam,w,h)
  g.uniform1i(vaporLoc,10)
  g.uniform4fv(washLoc,lighting,0,4);g.uniform4fv(rigLoc,lighting,4,4)
  g.uniform1f(liftLoc,lift);g.uniform1f(timeLoc,time);g.uniform1f(beatLoc,beat);g.uniform1i(passLoc,pass)
  for(const a of visible){
   if(!(a.passes&pass))continue
   const mesh=meshes[a.style+((pass===2&&a.detail)?0:1)]
   g.bindVertexArray(mesh.vao);g.uniformMatrix4fv(poseLoc,false,a.bones);g.uniform1f(tintLoc,a.tint)
   g.drawElements(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0)
  }
  g.bindVertexArray(null)
  if(cup)drawCups(pass,w,h)
 }
 return {prepare,draw}
}

;
// The room owns transport. Only the current DJ's gestures send commands.
function clubMixer(audio,send){
 const $id=id=>document.getElementById(id)
 const root=$id('mixer'),keys=['high','mid','bass','filter']
 const params={
  high:['HI','High',-24,9,1,0],mid:['MID','Mid',-24,9,1,0],bass:['LOW','Low',-24,9,1,0],
  filter:['FILTER','Filter',-1,1,.01,0],rate:['TEMPO','Tempo',.8,1.2,.001,1],gain:['VOL','Volume',0,1,.01,.85],
  fade:['','Crossfader',0,1,.01,.5]
 }
 const channels=['A','B'],pending=new Map(),pots=[]
 let state=null,clock=0,last=0
 const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
 const pressed=(el,on)=>el.setAttribute('aria-pressed',String(!!on))
 const stamp=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':')
 function flush(){
  if(!root.hidden)for(const m of pending.values())send(m)
  pending.clear()
 }
 function command(side,key,value,index){
  if(!state||root.hidden)return
  flush();send({t:'mix',side,key,value,index})
 }
 function range(side,key){
  const [,label,min,max,step]=params[key]
  return '<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-key="'+key+'" data-side="'+side+'" aria-label="'+label+' '+channels[side]+'">'
 }
 function control(input){
  const side=Number(input.dataset.side||0),key=input.dataset.key||'fade',slot=side+key
  const [,title,min,max,step,zero]=params[key]
  const wrap=input.parentElement,rotary=keys.includes(key),fx=key==='filter'
  const value=wrap.querySelector('output')
  let drag=null
  function paint(v){
   const ratio=(v-min)/(max-min)
   let label=Math.round(v*100)+'%'
   if(key==='rate')label=(v>1?'+':'')+((v-1)*100).toFixed(1)+'%'
   if(rotary){
    const degrees=141*v/(v<0?-min:max)
    wrap.style.setProperty('--angle',degrees+'deg')
    wrap.style.setProperty('--start',Math.min(0,degrees)+'deg')
    wrap.style.setProperty('--arc',Math.abs(degrees)+'deg')
    label=fx?(v===0?'OFF':(v>0?'HP ':'LP ')+Math.round(Math.abs(v)*100)):(v>0?'+':'')+v+' dB'
   }else wrap.style.setProperty('--at',100*(key==='gain'?1-ratio:ratio)+'%')
   if(value)text(value,label)
   input.setAttribute('aria-valuetext',label)
   wrap.title=title+' · '+label+' · Double-click to reset'
  }
  function change(v){
   input.value=v
   const real=+input.value
   paint(real)
   pending.set(slot,{t:'mix',side,key,value:real})
  }
  input.oninput=()=>change(input.value)
  input.onchange=flush
  input.ondblclick=e=>{e.preventDefault();change(zero);flush()}
  input.addEventListener('wheel',e=>{
   if(!e.deltaY||e.ctrlKey)return
   e.preventDefault()
   const unit=fx?.04:key==='gain'||key==='fade'?.02:step
   change(+input.value-Math.sign(e.deltaY)*unit)
  },{passive:false})
  if(rotary){
   input.onpointerdown=e=>{
    if(e.button!==0||drag)return
    e.preventDefault();input.focus({preventScroll:true});input.setPointerCapture(e.pointerId)
    const v=+input.value
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,ratio:v/(v<0?-min:max)}
    wrap.classList.add('turning')
   }
   input.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return
    const ratio=drag.ratio+(drag.y-e.clientY+e.clientX-drag.x)/(e.shiftKey?360:85)
    change(ratio*(ratio<0?-min:max))
   }
   input.onpointerup=input.onpointercancel=input.onlostpointercapture=e=>{
    if(drag?.id!==e.pointerId)return
    drag=null;wrap.classList.remove('turning');flush()
   }
  }
  pots.push(mix=>{
   if(drag||input.matches(':active')||pending.has(slot))return
   input.value=key==='fade'?mix.fade:mix.decks[side][key]??zero
   paint(+input.value)
  })
 }
 function knob(side,key){
  return '<label class="dial"><i></i><output></output>'+range(side,key)+'</label>'
 }
 $id('tone').innerHTML=keys.map(key=>'<div class="eq">'+knob(0,key)+'<b>'+params[key][0]+'</b>'+knob(1,key)+'</div>').join('')
 const volume=side=>'<div class="channel"><b>'+channels[side]+'</b><label class="rail vertical"><i></i>'+range(side,'gain')+'</label></div>'
 $id('levels').innerHTML=volume(0)+'<div class="meters" aria-hidden="true"><div><i></i></div><div><i></i></div></div>'+volume(1)
 const meters=Array.from($id('levels').querySelectorAll('.meters i'))
 const jogHTML='<div class="wheel"><div class="rim">'+Array.from({length:16},(_,i)=>'<i style="--notch:'+i*22.5+'deg"></i>').join('')+
  '</div><div class="platter"><div class="ring"></div><div class="needle"></div>'+
  '<div class="hub"><svg viewBox="0 0 30 26"><path d="M1 22 9 4h5L6 22zm8 0 8-18h5l-8 18zm8 0 8-18h5l-8 18z"/></svg></div></div></div>'
 function build(side){
  const deck=document.createElement('section'),ch=channels[side]
  deck.className='surface deck'+ch
  deck.setAttribute('aria-label','Deck '+ch)
  const button=(key,name,label,help)=>'<button class="'+key+'" aria-label="'+name+' '+ch+'" title="'+help+'">'+label+'</button>'
  deck.innerHTML='<div class="screen"><div class="trackrow"><b>'+ch+'</b><div class="picker"><select aria-label="Track '+ch+'"></select></div><time>00:00</time><strong></strong><small>BPM</small></div>'+
   '<div class="scope" title="Seek"><div class="wave">'+('<i></i>'.repeat(128))+'</div><mark hidden></mark><u></u><input type="range" aria-label="Position '+ch+'" min="0" max="1" step=".001"></div></div>'+
   '<div class="transport">'+button('sync','Sync','SYNC','Match tempo and bar position to the other deck')+
   button('loop','Loop','4 BEAT','Toggle a one-bar loop')+
   button('cue','Cue','CUE','Return to the start and pause')+
   button('play','Playback','<svg viewBox="0 0 28 20"><path d="M2 3v14l11-7zM16 3h3v14h-3zM22 3h3v14h-3z"/></svg>','Play or pause')+'</div>'+
   '<div class="jog" tabindex="0" role="slider" aria-label="Jog wheel '+ch+'" aria-valuemin="0" aria-valuemax="1" title="Turn to seek. One turn equals four beats">'+jogHTML+'</div>'+
   '<label class="rail vertical tempo"><b>TEMPO</b><i></i><output></output>'+range(side,'rate')+'</label>'+
   '<div class="performance"><b>HOT CUE</b><div class="pads">'+[1,2,3,4].map(n=>button('pad','Hot Cue '+n,String(n),'Set cue point. Hold to clear')).join('')+'</div></div>'
  $id('decks').append(deck)
  const q=s=>deck.querySelector(s),select=q('select'),wave=q('.scope'),progress=q('u'),seek=q('.scope input')
  const jog=q('.jog'),wheel=q('.wheel'),bars=q('.wave').children,loopBar=q('mark')
  const play=q('.play'),loop=q('.loop'),sync=q('.sync'),bpm=q('strong'),time=q('time')
  const pads=[...deck.querySelectorAll('.pad')]
  const deckState=()=>state.decks[side]
  const length=()=>audio.info(deckState().track)?.len||0
  let drawn=null,drag=null,spin=0,spinTime=0,meter=0
  function options(){
   const selected=select.value
   select.replaceChildren()
   for(const [i,t] of Tracks.entries()){
    const item=new Option(t.name+' · '+(t.pending?'Loading…':t.artist),i)
    item.disabled=!!t.pending;select.add(item)
   }
   if(Tracks[selected])select.value=selected
  }
  options()
  select.onchange=()=>{command(side,'track',+select.value);select.blur()}
  play.onclick=()=>command(side,'play',deckState().on?0:1)
  q('.cue').onclick=()=>command(side,'cue',0)
  sync.onclick=()=>command(side,'sync',1)
  loop.onclick=()=>{if(length())command(side,'loop',length())}
  const current=()=>length()?ClubRoom.position(deckState(),clock)%length():0
  const wrap=pos=>(pos%length()+length())%length()
  const jump=pos=>{if(length())command(side,'seek',wrap(pos))}
  seek.oninput=()=>progress.style.left=+seek.value*100+'%'
  seek.onchange=()=>jump(+seek.value*length())
  jog.onpointerdown=e=>{
   if(e.button!==0||!length()||drag)return
   e.preventDefault();jog.focus({preventScroll:true});jog.setPointerCapture(e.pointerId)
   const rect=jog.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2
   drag={x,y,angle:Math.atan2(e.clientY-y,e.clientX-x),turn:0,from:current(),id:e.pointerId}
   jog.classList.add('scrubbing')
  }
  jog.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return
   const a=Math.atan2(e.clientY-drag.y,e.clientX-drag.x),diff=a-drag.angle
   drag.turn+=Math.atan2(Math.sin(diff),Math.cos(diff))/(2*Math.PI)
   drag.angle=a
  }
  const scrubbed=()=>wrap(drag.from+drag.turn*240/Tracks[deckState().track].bpm)
  jog.onpointerup=jog.onpointercancel=jog.onlostpointercapture=e=>{
   if(e.pointerId!==drag?.id)return
   if(e.type==='pointerup'&&Math.abs(drag.turn)>.002)jump(scrubbed())
   spin+=drag.turn*360;drag=null;jog.classList.remove('scrubbing')
  }
  jog.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return
   e.preventDefault()
   const step=e.shiftKey?240/Tracks[deckState().track].bpm:.1
   jump(e.key==='Home'?0:e.key==='End'?length()-.1:current()+(e.key==='ArrowRight'||e.key==='ArrowUp'?step:-step))
  }
  pads.forEach((pad,i)=>{
   let timer,held=false
   const clear=()=>{clearTimeout(timer);held=true;command(side,'pad',-1,i)}
   pad.onpointerdown=e=>{
    if(e.button!==0)return
    held=false;pad.setPointerCapture(e.pointerId);timer=setTimeout(clear,620)
   }
   pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=()=>clearTimeout(timer)
   pad.oncontextmenu=e=>{e.preventDefault();clear()}
   pad.onclick=e=>{
    if(e.shiftKey)clear()
    else if((!held||e.detail===0)&&length())command(side,'pad',current(),i)
    held=false
   }
  })
  function update(d){
   select.value=String(d.track)
   const other=state.decks[1-side],rate=Tracks[d.track].bpm*d.rate
   text(bpm,rate.toFixed(1))
   pressed(play,d.on);pressed(loop,d.loop)
   sync.classList.toggle('matched',d.on&&other.on&&Math.abs(rate-Tracks[other.track].bpm*other.rate)<.02)
   loopBar.hidden=!d.loop
   pads.forEach((pad,i)=>{
    const point=d.pads?.[i]
    pressed(pad,point!=null)
    pad.title=point==null?'Set cue point '+(i+1):'Play from '+stamp(point)+' · Hold to clear'
   })
  }
  function tick(d,t){
   const info=audio.info(d.track),len=info?.len||0
   if(info!==drawn){
    for(let i=0;i<bars.length;i++)bars[i].style.height=Math.max(2,(info?.peaks?.[i]||0)*96)+'%'
    drawn=info?.peaks?info:null
   }
   const pos=len?(drag?scrubbed():seek.matches(':active')?+seek.value*len:current()):0
   const ratio=len?pos/len:0
   text(time,len?stamp(pos):'––:––')
   progress.style.left=ratio*100+'%'
   if(!seek.matches(':active'))seek.value=ratio
   jog.setAttribute('aria-valuenow',ratio.toFixed(3));jog.setAttribute('aria-valuetext',time.textContent)
   if(d.loop&&len){loopBar.style.left=100*d.loop.start/len+'%';loopBar.style.width=(d.loop.end-d.loop.start)*100/len+'%'}
   if(!drag&&d.on&&len)spin=(spin+Math.max(0,Math.min(80,t-spinTime))*.2*d.rate)%360
   spinTime=t
   wheel.style.transform='rotate('+(spin+(drag?.turn||0)*360)+'deg)'
   meter=Math.max(meter-.055,audio.level(side))
   meters[side].style.height=Math.round(meter*14)/14*100+'%'
  }
  return {update,tick,options}
 }
 const controllers=channels.map((_,side)=>build(side))
 root.querySelectorAll('input[data-key],#fade').forEach(control)
 let lastSend=0
 return {
  refresh(){controllers.forEach(c=>c.options())},
  update(mix){
   state=mix
   for(const paint of pots)paint(mix)
   controllers.forEach((c,i)=>c.update(mix.decks[i]))
  },
  tick(t){
   clock=t
   if(t-lastSend>=55){lastSend=t;flush()}
   if(!state||root.hidden||t-last<24)return
   last=t;controllers.forEach((c,i)=>c.tick(state.decks[i],t))
  },
  reset(){pending.clear();state=null;last=lastSend=clock=0}
 }
}

;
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
 plan([-3.5,.69,0],5,[
  [-3.34,-.88,0],[-3.34,-8.12,0],[-9.14,-8.12,0],[-9.14,1.14,4],
  [-14.14,1.14,4],[-14.36,.42,4,18],[-14.47,-2.58,4]
 ],8,96,1.31)
 plan([-15.76,1.85,4],2,[
  [-13.84,2.1,4],[-10.09,2.1,4],[-10.09,-8.94,0],[-2.8,-8.94,0],
  [-2.8,-.69,0],[4.92,-.69,0],[5.49,.53,0,17],[6.02,-1.98,0],
  [9.18,-2.02,0],[12.96,-2.14,0]
 ],43,120,1.36)
 plan([4.8,3.7,0],3,[[6.1,4.46,0],[8.46,4.48,0],[12,4.49,0],[12.97,3.54,0]],4,40,1.18)
 plan([-16.39,-4.12,4],4,[[-15.72,-5.7,4],[-14.49,-6.48,4]],15,48,1.08)
 plan([.73,.61,0],0,[[.88,-.65,0],[.88,-10.51,-5],[4.82,-10.51,-5],[6,-8.47,-5],[8.27,-8,-5]],29,80,1.24)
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

;
// Hold either mouse button to look. A rejected lock keeps ordinary drag usable.
function clubLook(canvas,enabled,rotate){
 let mouse=null,locked=false
 const owns=()=>document.pointerLockElement===canvas
 function release(){
  mouse=null
  canvas.classList.remove('looking')
  if(owns())document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  const wasLocked=locked
  locked=owns()
  if(locked&&(!mouse||!enabled())||wasLocked&&!locked)release()
 })
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 function start(e){
  if(e.button!==0&&e.button!==2)return
  mouse={x:e.clientX,y:e.clientY,id:e.pointerId}
  canvas.classList.add('looking')
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 document.addEventListener('mousemove',e=>{
  if(!mouse)return
  if(!enabled()||!(e.buttons&3)){release();return}
  if(owns())rotate(e.movementX,e.movementY)
  else rotate(e.clientX-mouse.x,e.clientY-mouse.y)
  mouse.x=e.clientX;mouse.y=e.clientY
 })
 document.addEventListener('mouseup',e=>{if(mouse&&!(e.buttons&3))release()})
 document.addEventListener('pointerup',e=>{if(mouse?.id===e.pointerId&&!(e.buttons&3))release()})
 document.addEventListener('pointercancel',e=>{if(mouse?.id===e.pointerId)release()})
 return {start,release,looking:()=>!!mouse||owns()}
}

;
// Beat numbers selected from low-frequency energy returns in the club masters.
// Only the audible Panorama mix drives the windows, even from another floor.
function panoramaCue(mix,time,tracks,position){
 let opening=0
 for(let i=0;i<2;i++){
  const d=mix.decks[i],song=tracks[d.track]
  if(!d.on||!song?.lightCues)continue
  const beat=position(d,time)*song.bpm/60
  const weight=Math.min(1,d.gain*(i?mix.fade:1-mix.fade)*1.6)
  for(const cue of song.lightCues){
   const u=Math.max(0,Math.min(1,(beat-cue+4)/4,(cue+20-beat)/9))
   opening=Math.max(opening,weight*u*u*(3-2*u))
  }
 }
 return opening
}
function ClubLive({canvas,frame}){
 const {sin,cos,PI}=Math,wall=()=>performance.now()
 const colors=['#ff552d','#4c7bff','#b774ff','#36cda4','#f1e7ce','#ff579a'],styles=['Bomber','Denim','Ultraviolet','Mint','Sand','Fuchsia']
 const guest=()=>({x:0,y:-9.75,z:0,yaw:0,pitch:.055,dance:0,walk:false,stride:0})
 let cameraFloor=0,seatView=null,lowering=0
 let session=null,active=false,solo=false,isHost=false,self=guest(),myID,style=0,people=[],dj=null,queue=[],mix=null,mode='home',muted=false,preview=false
 let nextSend=0,lastPose='',msgTimeout,keys={},joy=[0,0],previewStart=0,lastFrame=0
 const remotes=new Map(),contacts=new Map()
 let shutters=0
 let stages=[],hall=0,autoTimer
 const desk=()=>ClubRoom.consoles[hall]
 const near=()=>desk().near(self)
 const stageOf=id=>stages.findIndex(s=>s.dj===id||s.queue.includes(id))
 const atDesk=id=>stages.some(s=>s.dj===id)
 let orbit=0,returnSpot=null,boothRequestedUntil=0
 const moves=['Dance','Groove','Hands up','Two-step','Shuffle','Wave']
 for(const [i,title] of moves.entries()){
  const b=document.createElement('button')
  b.textContent=i?title:'Stop';b.title=i?String(i)+' · '+title:'Stop dancing'
  b.onclick=()=>dance(i)
  $('dances').append(b)
 }
 const send=m=>session?.send(['mix','release','booth'].includes(m.t)?{...m,hall}:m)
 const now=()=>session?.time()??wall()
 const sound=clubAudio(toast),mixer=clubMixer(sound,send)
 const label=p=>p?.name||'Guest'
 const find=id=>people.find(p=>p.id===id)
 function toast(s,duration=3200){
  $('msg').hidden=false;$('msg').textContent=s
  clearTimeout(msgTimeout);msgTimeout=setTimeout(()=>$('msg').hidden=true,duration)
 }
 function rotate(dx,dy){
  if(self.dance)orbit+=dx*.009
  else{self.yaw+=dx*.0046;self.pitch=Math.min(1.3,Math.max(-1.3,self.pitch-dy*.0046))}
 }
 const mouseLook=clubLook(canvas,()=>active&&!held(),rotate)
 function resetInput(){mouseLook.release();keys={};contacts.clear();joy=[0,0]}
 const sym=(id,key)=>$(id).querySelector('use').setAttribute('href','#'+key)
 document.querySelectorAll('.bars').forEach(el=>{
  for(let i=0;i<11;i++){const bar=document.createElement('i');bar.style.setProperty('--n',i);el.append(bar)}
 })
 try{$('nick').value=localStorage.getItem('phase-nick')||'';style=+localStorage.getItem('phase-fit')||0;if(!colors[style])style=0}catch{}
 function look(n){
  style=n;$('styleName').textContent=styles[n]
  Array.from($('looks').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===style)))
 }
 for(let i=0;i<colors.length;i++){
  const el=document.createElement('button');el.type='button';el.style.setProperty('--dye',colors[i])
  el.setAttribute('aria-label',styles[i]);el.onclick=()=>look(i);$('looks').append(el)
 }
 look(style)
 function togglePreview(){
  preview=!preview
  if(preview){
   sound.open();sound.mute(false);sound.start(wall);sound.distance(0,-4)
   const d={at:wall(),pos:0,rate:1,gain:.65,bass:0,mid:0,high:0}
   previewStart=d.at
   sound.set({decks:[{...d,on:true,track:0},{...d,on:false,track:1}],fade:0})
  }else sound.stop()
  $('listen').classList.toggle('on',preview);sym('listen',preview?'silent':'sound')
  $('listen').querySelector('span').textContent=preview?'Stop preview':'Preview set'
 }
 $('listen').onclick=togglePreview
 function menu(create,code=''){
  isHost=create;mode='setup'
  $('setup').hidden=false;$('lobby').classList.add('setup');$('codeBox').hidden=create
  $('door').textContent=create?'New room':'Join room'
  $('enter').disabled=false;$('enter').textContent=create?'Open room':'Enter club'
  $('policy').textContent=create?'Share the invite link with friends. Keep this tab open to host the party.':'Connect directly to the host via WebRTC. Only accept invites from people you know.'
  $('error').textContent='';$('code').value=code
 }
 $('roam').onclick=()=>{
  if(session||mode!=='home')return
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  isHost=false
  session=ClubRoom.solo({profile:{name:$('nick').value.trim()||'Guest',style},event:receive})
 }
 $('create').onclick=()=>menu(true)
 $('join').onclick=()=>menu(false)
 function resetLink(){history.replaceState(null,'',location.pathname+location.search)}
 function cancel(){
  session?.stop();session=null;ClubLibrary.clear();mode='home';resetLink()
  $('lobby').classList.remove('setup');$('setup').hidden=true
 }
 $('cancel').onclick=cancel
 function parseCode(s){return s.trim().split('#room=').pop().toUpperCase().replace(/[\s-]/g,'')}
 function invited(){
  if(location.hash.startsWith('#room=')&&!active){session?.stop();session=null;menu(false,parseCode(location.hash))}
 }
 invited();window.addEventListener('hashchange',invited)
 $('setup').onsubmit=e=>{
  e.preventDefault()
  const room=isHost?ClubRoom.code():parseCode($('code').value)
  if(!ClubRoom.valid(room)){$('error').textContent='Enter the 10-character code or paste a link.';return}
  const name=$('nick').value.trim()||'Guest '+room.slice(-3)
  try{localStorage.setItem('phase-nick',name);localStorage.setItem('phase-fit',style)}catch{}
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  $('error').textContent='';$('enter').disabled=true;$('enter').textContent='Connecting…'
  session=ClubRoom.connect({room,create:isHost,profile:{name,style},event:receive})
 }
 let voice,lastNearby=''
 function voices({mic,pending,problem,near,talkers,connected}){
  const btn=$('voiceBtn'),toggle=$('micToggle'),status=$('micStatus')
  if(mic!==btn.classList.contains('armed'))sym('voiceBtn',mic?'micIcon':'micOff')
  btn.classList.toggle('armed',mic);btn.classList.toggle('talking',talkers.has(myID))
  btn.title=mic?'Mic on · V':'Voice chat · V'
  toggle.classList.toggle('armed',mic);toggle.setAttribute('aria-pressed',String(mic))
  function write(el,s){if(el.textContent!==s)el.textContent=s}
  write(toggle.querySelector('span'),mic?'Mute mic':pending?'Cancel':'Enable mic')
  status.classList.toggle('issue',!!problem)
  write(status,problem||(pending?'Allow microphone access in your browser':mic?
   (talkers.has(myID)?'Speaking':'Mic on')+' · Connected '+connected:
   muted||!+$('voiceLevel').value?'Voices muted':'Listening only'))
  for(const [id,p] of remotes)p.el.classList.toggle('talking',talkers.has(id))
  const key=JSON.stringify(near),list=$('neighbors')
  if(key!==lastNearby){
   lastNearby=key;list.replaceChildren()
   if(!near.length){
    const empty=document.createElement('small');empty.textContent='Nobody nearby';list.append(empty)
   }
   for(const p of near){
    const row=document.createElement('div'),name=document.createElement('span'),mute=document.createElement('button')
    row.className='bar';name.textContent=p.name
    name.title=p.mic?(p.linked?'Mic on':'Connecting…'):'Listening'
    mute.className='plain';mute.textContent=p.blocked?'Unmute':'Mute'
    mute.setAttribute('aria-label',mute.textContent+' · '+p.name)
    mute.onclick=()=>voice?.block(p.id)
    row.append(name,mute);list.append(row)
   }
  }
  near.forEach((p,i)=>list.children[i].classList.toggle('talking',talkers.has(p.id)))
 }
 function voiceVolume(){
  const v=+$('voiceLevel').value
  $('voicePercent').textContent=v+'%';voice?.level(v/100,muted)
 }
 $('voiceLevel').oninput=voiceVolume
 $('voiceBtn').onclick=()=>panel('voicePanel')
 $('closeVoice').onclick=()=>panel()
 $('micToggle').onclick=()=>voice?.toggle()
 const panels=['inviteBox','roster','songs','chatPanel','voicePanel','confirm']
 const wc=Berlin.wc
 let doors=wc?.cubicles.map(c=>c.initial),promptKey=''
 function receiveDoors(states,first=false){
  if(!wc||!Array.isArray(states)||states.length!==wc.travel.length)return
  const old=doors
  doors=states.slice()
  if(first)wc.travel.set(doors)
  for(let i=0;i<doors.length;i++)wc.closing[i]=!doors[i]&&wc.travel[i]>0
  // Reconcile an entrance crossed locally while a remote close was in flight.
  const c=wc.nearDoor(self)
  if(c&&old[c.id]&&!doors[c.id]&&wc.threshold(c,self)){
   self.y=c.y+(wc.stall(self)===c.id?-.41:.41)*c.s
   pose(true)
  }
  sound.distance(self.x,self.y,self.z)
 }
 function updateDoors(dt){
  const c=self.seat==null?wc.nearDoor(self):null
  let changed=false
  for(let i=0;i<doors.length;i++){
   const to=+doors[i],a=wc.travel[i]
   if(to===a)continue
   wc.travel[i]=a+Math.sign(to-a)*Math.min(dt/.42,Math.abs(to-a))
   if(!wc.travel[i])wc.closing[i]=false
   if(c?.id===i)changed=true
  }
  if(changed)sound.distance(self.x,self.y,self.z)
  const id=c?.id,busy=c&&wc.stall(self)!==id&&people.some(p=>p.id!==myID&&wc.stall(p)===id)
  const key=c?[id,doors[id],busy].join('/'):'-'
  if(key===promptKey)return
  promptKey=key
  const b=$('slide')
  b.hidden=!c
  if(!c)return
  b.disabled=!!busy
  b.querySelector('span').textContent=(busy?'Occupied':doors[id]?'Close':'Open')+' · '+String(id-wc.rooms[c.room].first+1).padStart(2,'0')
  b.classList.toggle('shut',!doors[id])
 }
 $('slide').onclick=()=>{
  const c=wc.nearDoor(self)
  if(!c||!active||held())return
  if(doors[c.id]&&wc.threshold(c,self)){toast('Step away from the door.');return}
  pose(true)
  send({t:'slide',id:c.id,open:!doors[c.id]})
  canvas.focus()
 }

 let sipUntil=0
 function barHUD(third){
  const cup=self.cup,hand=$('hand')
  const hideOrder=self.seat!=null||!!cup||wall()<sipUntil||!Berlin.barAt(self)
  if($('order').hidden!==hideOrder)$('order').hidden=hideOrder
  if($('sip').hidden!==!cup)$('sip').hidden=!cup
  const hide=third||held()||(!cup&&wall()>=sipUntil)
  hand.toggleAttribute("hidden",hide)
  if(!hide){
   const lift=Math.max(0,Math.sin(Math.PI*Math.max(0,sipUntil-wall())/800))
   const bob=self.walk?sin(self.stride)*3:sin(wall()*.002)*1.3
   hand.style.transform='translate('+(-20*lift)+'vw,'+(bob-13*lift*innerHeight/100)+'px) rotate('+(-4-19*lift+bob*.4)+'deg)'
  }
 }
 let lastZone=-1
 {
  panels.push('floors','barMenu')
  $('order').onclick=()=>{
   const at=Berlin.barAt(self)
   if(!active||!at||self.cup||held())return
   $('barTitle').textContent=at
   panel('barMenu')
   $('barList').firstElementChild.focus()
  }
  $('closeBar').onclick=()=>{panel();canvas.focus()}
  for(const [kind,[name,note,color]] of Berlin.drinks.entries()){
   const b=document.createElement('button')
   b.style.setProperty('--drink',color)
   b.innerHTML='<i></i><span>'+name+'<small>'+note+'</small></span><kbd>'+(kind+1)+'</kbd>'
   b.onclick=()=>{
    if(!active||$('barMenu').hidden||self.cup)return
    panel();canvas.focus();pose(true);send({t:'order',kind})
   }
   $('barList').append(b)
  }
  $('sip').onclick=()=>{
   if(!active||held()||!self.cup||wall()<sipUntil)return
   sipUntil=wall()+800
   send({t:'sip'});canvas.focus()
  }
  $('where').onclick=()=>panel('floors')
  $('hideFloors').onclick=()=>panel()
  for(const [i,[name,description,x,y,z,yaw,pitch]] of Berlin.stops.entries()){
   const b=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('small')
   if(i>=7)b.title=description
   title.textContent=name;detail.textContent=description;b.append(title,detail)
   b.onclick=()=>{
    panel()
    if(wall()<boothRequestedUntil||stageOf(myID)>=0){toast('End your set or leave the DJ queue first.');return}
    if(self.dance)dance(0)
    place({x,y,z,yaw,pitch});actions();canvas.focus()
   }
   if(i===3||i===5){
    const status=document.createElement('span')
    status.className='setInfo';status.id=i===3?'mainSet':'panoSet'
    b.append(status)
   }
   $('destinations').append(b)
  }
 }
 function updateZone(){
  const next=Berlin.hallAt(self)
  if(next!==hall&&stageOf(myID)<0&&stages.length){
   hall=next;mixer.reset();syncDesk();peopleList();actions()
  }
  const position=Berlin.blend(self.x,self.y,self.z)
  const crossing=position>0&&position<1
  const index=crossing?-1:Berlin.zone(self.x,self.y,self.z)
  if(crossing)$('where').style.setProperty('--share',Math.round(position*100)+'%')
  if(index===lastZone)return
  lastZone=index
  $('where').classList.toggle('crossing',crossing)
  $('zone').textContent=crossing?'Berghain ⇄ Panorama':Berlin.stops[index][0]
  for(const [i,b] of [...$('destinations').children].entries())b.setAttribute('aria-current',String(i===index))
 }
 function panel(id){
  const opening=id&&$(id).hidden
  $('session').classList.toggle('has-panel',!!opening)
  $('msg').hidden=true
  for(const key of panels)$(key).hidden=!(opening&&id===key)
  $('voiceBtn').setAttribute('aria-expanded',String(!$('voicePanel').hidden))
  resetInput()
  if(opening&&id==='chatPanel'){
   $('showChat').classList.remove('unread');$('say').focus();$('messages').scrollTop=$('messages').scrollHeight
  }else $('say').blur()
  if(opening&&id==='inviteBox')$('roomLink').select()
 }
 function consoleOpen(on){
  if(on){panel();resetInput()}
  $('mixer').hidden=!on;$('session').classList.toggle('mixing',on)
 }
 function enter({room='',id,solo:local=false}){
  solo=local
  {
   $('session').classList.toggle('solo',solo)
   for(const name of ['share','who','voiceBtn','showChat'])$(name).hidden=solo
   const title=solo?'My tracks':'Room tracks'
   $('library').title=title;$('library').setAttribute('aria-label',title)
   $('songs').querySelector('b').textContent=title
   $('soloHelp').hidden=!solo;$('sharedHelp').hidden=solo
   $('addSong').textContent=solo?'Add track':'Add to room'
   $('instructions').firstElementChild.textContent=solo?'WASD · Move   G · Map':'WASD · Move   V · Voice'
  }
  autoTimer=setInterval(updateAuto,50)
  active=true;mode='play';myID=id;self=guest();self.style=style;cameraFloor=0
  hall=0;stages=[];lastZone=-2;sipUntil=0
  seatView=null;lowering=0;sitPending=false;lastPose='';nextSend=0;people=[];mix=null;dj=null;queue=[];returnSpot=null;boothRequestedUntil=0
  $('lobby').hidden=true;$('session').hidden=false
  $('roomID').textContent=room
  if(!solo)history.replaceState(null,'','#room='+room)
  $('roomLink').value=solo?'':location.href
  $('messages').replaceChildren();$('showChat').classList.remove('unread')
  $('say').value='';$('network').textContent='Anyone with this link can join. Share it only with people you know.'
  sound.start(now,true);sound.distance(self.x,self.y,self.z);resetInput()
  lastNearby=''
  voice=solo?null:ClubVoice.create({session,id,ac:sound.context(),ground:Berlin.ground,position:()=>self.dance?{...self,yaw:self.yaw+orbit}:self,update:voices,duck:sound.speech})
  voiceVolume()
  canvas.focus()
  library()
  if(solo){
   toast(innerWidth<=720?'Walk straight in or tap the map to pick a floor.':'Walk straight to the entrance. G — map, E — decks.',4900)
   return
  }
  toast(isHost?'Room open. Tap the code above to invite friends.':'You’re in. Press E to play a set.',4700)
 }
 function leave(message){
  const room=$('roomID').textContent
  clearInterval(autoTimer)
  voice?.stop();voice=null
  session?.stop();session=null;active=false;solo=false;mode='home';mix=null;stages=[];hall=0;dj=null;queue=[]
  mixer.reset();sound.stop();sound.clear();ClubLibrary.clear();mixer.refresh();$('import').reset();$('fileStatus').textContent='';$('addSong').disabled=false;resetInput();panel();consoleOpen(false)
  remotes.clear();$('labels').replaceChildren();$('session').hidden=true;$('lobby').hidden=false
  $('msg').hidden=true
  if(message){menu(isHost,isHost?'':room);$('error').textContent=message}
  else cancel()
 }
 function peers(players){
  for(const p of players){
   if(p.id===myID){
    if(p.seat!==self.seat){
     self.seat=p.seat;sitPending=false
     if(p.seat!=null){
      Object.assign(self,{x:p.x,y:p.y,yaw:p.yaw,pitch:0,dance:0,walk:false})
      resetInput()
     }
     actions()
    }
    if((p.cup?.left!==self.cup?.left||p.cup?.kind!==self.cup?.kind)){
     const old=self.cup
     self.cup=p.cup
     if(p.cup){
      const {kind,left}=p.cup,[name,,color]=Berlin.drinks[kind]
      if(!old)toast(name+' · Enjoy!',1400)
      $('sipText').textContent=name+' · Sip '+left+'/3'
      $('hand').style.setProperty('--drink',color)
      $('surface').style.opacity=left===3 ? .55 : 0
      $('liquid').setAttribute('y',String(36+(3-left)*43))
     }else if(old)toast('Drink finished',1300)
    }
    continue
   }
   if(!remotes.has(p.id)){
    const el=document.createElement('span');$('labels').append(el)
    remotes.set(p.id,{...p,el,stride:0})
   }
  }
  for(const [id,p] of remotes)if(!players.some(a=>a.id===id)){p.el.remove();remotes.delete(id)}
  people=players
 }
 // Run even when the canvas is hidden. Timestamps, not timer counts, drive the mix.
 function updateAuto(){
  if(!active)return
  const time=now()
  stages.forEach((s,i)=>{
   if(!s.auto||(!s.auto.release&&time<s.auto.start-25000))return
   const before=playing(s.mix)
   if(!ClubRoom.advance(s,Tracks,time))return
   sound.set(s.mix,i)
   if(before!==playing(s.mix)){setInfo(i);if(i===hall)syncDesk()}
  })
 }
 function playing(state){
  return state.decks.filter((d,i)=>d.on&&d.gain>0&&(i?state.fade>.012:state.fade<.988))
   .map(d=>Tracks[d.track]?.name||'Loading…').join(' × ')
 }
 function setInfo(index){
  const s=stages[index],title=playing(s.mix)
  const row=$(index?'panoSet':'mainSet')
  row.textContent=(s.dj?'DJ '+label(find(s.dj)):'Auto mix')+' · '+(title||'Paused')
  row.classList.toggle('on',!!title)
 }
 function syncDesk(){
  const s=stages[hall]
  dj=s.dj;queue=s.queue;mix=s.mix
  sound.focus(hall);mixer.update(mix)
  const title=playing(mix)
  $('track').textContent=title||'Paused'
  $('now').classList.toggle('paused',!title)
  const who=dj?'DJ '+label(find(dj)):'Auto mix'
  $('artist').textContent=who+' · '+desk().name
  {
   $('session').classList.toggle('panorama',hall===1)
   $('mixer').querySelector('.air').textContent=desk().name
   $('booth').title=desk().name+' · E'
  }
 }
 function peopleList(){
  $('count').textContent=people.length+' / 15';$('roster').replaceChildren()
  for(const p of people){
   const el=document.createElement('div'),index=stageOf(p.id),stage=stages[index]
   const role=stage?(stage.dj===p.id?'DJ':'#'+(stage.queue.indexOf(p.id)+1)):''
   el.textContent=p.name+(p.id===myID?' (you)':'')+(p.id===1?' · host':'')+
    (role?' · '+role+' · '+ClubRoom.consoles[index].name:'')
   $('roster').append(el)
  }
  $('line').textContent=queue.length?'Up next · '+label(find(queue[0])):''
 }
 function receive(m){
  if(m.t==='error'){
   if(active)leave(m.message)
   else{ClubLibrary.clear();session=null;menu(isHost,$('code').value);$('error').textContent=m.message}
  }
  if(m.t==='joined'){enter(m);return}
  if(!active)return
  if(m.t==='library'){library();if(m.song)toast((solo?'Added · ':'Added to room · ')+m.song.name);return}
  if(m.t==='signal'){
   if(!m.online)toast('Connection to PeerJS lost. Waiting to reconnect.')
   return
  }
  if(m.t==='doors')receiveDoors(m.doors)
  if(m.t==='blocked'){boothRequestedUntil=0;sitPending=false;toast(m.message)}
  if(m.t==='poses'){peers(m.people);voice?.sync(people)}
  if(m.t==='state'){
   const first=!people.length,previous=dj,oldQueue=queue
   if(!first){
    const fresh=m.people.find(p=>!find(p.id)),gone=people.find(p=>!m.people.some(n=>n.id===p.id))
    if(fresh)toast(fresh.name+' joined the club')
    if(gone)toast(gone.name+' left the club')
   }
   peers(m.people)
   receiveDoors(m.doors,first)
   stages=(m.stages||[m]).map(s=>structuredClone({dj:s.dj,queue:s.queue,mix:s.mix,auto:s.auto}))
   stages.forEach((s,i)=>{ClubRoom.advance(s,Tracks,now());sound.set(s.mix,i);setInfo(i)})
   const assigned=stageOf(myID)
   if(assigned>=0)hall=assigned
   syncDesk()
   if(first){Object.assign(self,find(myID));cameraFloor=self.z;sound.distance(self.x,self.y,self.z)}
   if(dj===myID&&previous!==myID){
    atBooth()
    $('djName').textContent='DJ '+label(self);consoleOpen(true);$('msg').hidden=true
   }else if(previous===myID&&dj!==myID){consoleOpen(false)
    restoreSpot()
    toast('Set ended')}
   else if(dj&&previous!==dj)toast('On the decks '+label(find(dj)))
   if(queue.includes(myID)&&!oldQueue.includes(myID)){
    const p=find(myID)
    place({x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:-.16})
    toast('Booth occupied. Your queue position is '+(queue.indexOf(myID)+1)+'.')
   }else if(oldQueue.includes(myID)&&!queue.includes(myID)&&dj!==myID)restoreSpot()
   peopleList();actions();voice?.sync(people,m.addresses)
  }
  if(m.t==='mix'){
   const i=m.hall??0
   if(!stages[i])return
   stages[i].mix=m.mix;sound.set(m.mix,i);setInfo(i)
   if(i===hall)syncDesk()
  }
  if(m.t==='say'){
   const el=document.createElement('div'),b=document.createElement('b')
   b.textContent=m.name+'  ';el.append(b,document.createTextNode(m.text));$('messages').append(el)
   if($('messages').children.length>80)$('messages').firstChild.remove()
   $('messages').scrollTop=$('messages').scrollHeight
   if($('chatPanel').hidden&&m.id!==myID){toast(m.name+' · '+m.text);$('showChat').classList.add('unread')}
  }
 }
 function library(){
  mixer.refresh()
  const canAdd=solo||isHost
  $('import').hidden=!canAdd||Tracks.length>=ClubLibrary.initial+ClubLibrary.max
  $('guestHelp').hidden=canAdd
  $('catalog').replaceChildren()
  Tracks.forEach((s,i)=>{
   const el=document.createElement('div'),detail=document.createElement('small')
   detail.textContent=s.pending?'Loading…':s.bpm+' BPM'
   el.append(document.createTextNode(s.artist?s.artist+' — '+s.name:s.name),detail);$('catalog').append(el)
  })
 }
 $('library').onclick=()=>panel('songs')
 $('closeSongs').onclick=()=>panel()
 $('import').onsubmit=async e=>{
  e.preventDefault()
  const file=$('mp3').files[0],bpm=+$('tempo').value,origin=session
  if(!file||(!isHost&&!solo)||!session)return
  const status=$('fileStatus')
  if(file.size>ClubLibrary.limit||!file.name.toLowerCase().endsWith('.mp3')){
   status.textContent='Choose an MP3 under 12 MB.';return
  }
  $('addSong').disabled=true;status.textContent='Checking audio…'
  try{
   const bytes=new Uint8Array(await file.arrayBuffer())
   const duration=await sound.inspect(bytes)
   if(session!==origin)return
   if(!Number.isFinite(duration)||duration>360||duration<1){status.textContent='Choose a track between one second and six minutes long.';return}
   origin.add(file.name.slice(0,-4),bpm,bytes)
   $('import').reset();status.textContent='Track available on both decks.'
  }catch{if(session===origin)status.textContent='Cannot read this file. Try another MP3.'}
  finally{if(session===origin)$('addSong').disabled=false}
 }
 $('share').onclick=()=>panel('inviteBox')
 $('who').onclick=()=>panel('roster')
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('roomLink').value);panel();toast('Link copied')}
  catch{$('roomLink').select();$('network').textContent='Copy the selected link manually.'}
 }
 $('showChat').onclick=()=>panel('chatPanel')
 $('closeChat').onclick=()=>panel()
 $('post').onsubmit=e=>{
  e.preventDefault()
  const text=$('say').value.trim()
  if(text){send({t:'say',text});$('say').value='';$('say').focus()}
 }
 $('quit').onclick=()=>{
  $('exitHead').textContent=solo?'End free roam?':isHost?'End the party?':'Leave the club?'
  $('exitInfo').textContent=solo?'Your deck settings and imported tracks will be cleared.':isHost?'This will close the room for everyone.':'You can rejoin with the link while the room is open.'
  panel('confirm')
 }
 $('stay').onclick=()=>panel()
 $('leave').onclick=()=>leave()
 window.addEventListener('pagehide',()=>{if(session)leave()})
 $('volume').onclick=()=>{
  muted=!muted;sound.mute(muted);voiceVolume()
  sym('volume',muted?'silent':'sound');$('volume').setAttribute('aria-label',muted?'Unmute audio':'Mute audio')
 }
 function pose(force=false){
  if(self.seat!=null||sitPending)return
  const p={t:'move',x:+self.x.toFixed(3),y:+self.y.toFixed(3),z:self.z,yaw:+self.yaw.toFixed(3)}
  const key=JSON.stringify(p)
  if(force||lastPose!==key){lastPose=key;send(p)}
 }
 function behind(angle){
  let dist=0
  const steps=Math.min(53,Math.max(28,Math.ceil(innerWidth/innerHeight*21)))
  for(let i=1;i<=steps;i++){
   const x=self.x-sin(angle)*i*.09,y=self.y-cos(angle)*i*.09
   if(!Berlin.walkable(self.x,self.y,x,y,self.z))break
   dist=i*.09
  }
  return dist
 }
 function dance(d){
  if(self.seat!=null||sitPending)return
  if(dj===myID)return
  if(d&&!self.dance){
   orbit=0
   if(behind(self.yaw)<2.05)for(const a of [PI,PI/2,-PI/2]){
    if(behind(self.yaw+a)>behind(self.yaw+orbit))orbit=a
   }
  }
  self.dance=d;send({t:'dance',d});actions()
 }
 function actions(){
  const booth=$('booth'),waiting=queue.indexOf(myID)
  const caption=dj===myID?'Show decks':waiting>=0?'Leave queue · '+(waiting+1):dj?'Join queue':'Take the decks'
  const move=moves[self.dance]
  $('dances').hidden=!self.dance
  for(const [i,b] of Array.from($('dances').children).entries())b.setAttribute('aria-pressed',String(i===self.dance))
  if(booth.querySelector('span').textContent!==caption)booth.querySelector('span').textContent=caption
  booth.classList.toggle('hot',near())
  $('move').hidden=dj===myID||self.seat!=null
  $('move').querySelector('span').textContent=move;$('move').classList.toggle('hot',!!self.dance)
 }
 function place(point){
  if(self.seat!=null||sitPending){send({t:'seat',id:null});self.seat=undefined;sitPending=false}
  boothRequestedUntil=0
  resetInput()
  Object.assign(self,point,{dance:0,walk:false})
  seatView=null;lowering=0
  cameraFloor=self.z=Berlin.ground(self.x,self.y,point.z)
  pose(true);sound.distance(self.x,self.y,self.z)
  updateZone()
 }
 function atBooth(){
  place({...desk().booth,pitch:-.18})
 }
 function restoreSpot(){
  if(near()&&returnSpot){
   const c=wc?.nearDoor(returnSpot)
   if(c&&!doors[c.id]&&wc.threshold(c,returnSpot))returnSpot.y=c.y+.51*c.s
   place(returnSpot)
  }
  returnSpot=null
 }
 $('move').onclick=()=>{
  if(dj===myID)return
  dance((self.dance+1)%6)
  if(self.dance===1)toast('Drag to rotate. Move to stop dancing.',2600)
 }
 $('booth').onclick=()=>{
  if(self.seat!=null||sitPending||Berlin.deckHall(self)!==hall)return
  if(dj===myID){atBooth();consoleOpen(true);return}
  if(queue.includes(myID)){send({t:'release'});return}
  if(wall()<boothRequestedUntil)return
  boothRequestedUntil=wall()+2500
  const {x,y,z,yaw,pitch}=self
  returnSpot={x,y,z,yaw,pitch}
  resetInput()
  updateZone();pose(true)
  send({t:'booth'})
 }
 $('give').onclick=()=>send({t:'release'})
 $('fold').onclick=()=>consoleOpen(false)
 function held(){return !$('mixer').hidden||panels.some(id=>!$(id).hidden)}
 function esc(){
  if(!active){if(mode==='setup')cancel();return}
  if(panels.some(id=>!$(id).hidden))panel()
  else if(!$('mixer').hidden)consoleOpen(false)
  else $('quit').click()
 }
 window.onkeydown=e=>{
  if(e.code==='Escape'&&!e.repeat){if(mouseLook.looking())mouseLook.release();else esc();return}
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='KeyE'&&!$('mixer').hidden&&!panels.some(id=>!$(id).hidden)){
   if(!e.repeat){consoleOpen(false);canvas.focus()}
   return
  }
  if(e.target.matches('input,select,textarea'))return
  if(e.code==='Enter'&&e.target.closest('#mixer button'))return
  if(!$('barMenu').hidden&&/^Digit[1-3]$/.test(e.code)){
   if(!e.repeat)$('barList').children[Number(e.code.slice(-1))-1].click()
   return
  }
  if(!$('barMenu').hidden&&e.code==='Enter')return
  if(e.code==='KeyG'&&!e.repeat&&$('mixer').hidden&&$('confirm').hidden){$('where').click();return}
  if(!solo&&e.code==='KeyV'&&!e.repeat&&$('confirm').hidden){$('voiceBtn').click();return}
  if(!solo&&e.code==='Enter'&&!e.repeat&&$('confirm').hidden){e.preventDefault();panel('chatPanel');return}
  if(held())return
  keys[e.code]=1
  if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyC'&&!$('seat').hidden)$('seat').click()
  if(e.code==='KeyB'&&!$('order').hidden)$('order').click()
  if(e.code==='KeyR'&&!$('sip').hidden)$('sip').click()
  if(e.code==='KeyF'&&!$('slide').hidden)$('slide').click()
  if(e.code==='KeyM')$('volume').click()
  if(e.code==='KeyE')$('booth').click()
  if(/^Digit[1-5]$/.test(e.code))dance(Number(e.code.slice(-1)))
  if(e.code==='Space')$('move').click()
 }
 window.onkeyup=e=>keys[e.code]=0
 window.onblur=resetInput
 document.addEventListener('visibilitychange',()=>{resetInput();if(document.hidden)voice?.hide();else if(active){sound.open();sound.check()}})
 canvas.onpointerdown=e=>{
  if(!active)return
  if(held()){if($('confirm').hidden)esc();return}
  canvas.focus()
  if(e.pointerType==='mouse'){mouseLook.start(e);return}
  canvas.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,[e.clientX,e.clientY,e.pointerType==='touch'&&e.clientX<innerWidth*.46])
 }
 canvas.onpointermove=e=>{
  const p=contacts.get(e.pointerId)
  if(!p||held())return
  const dx=e.clientX-p[0],dy=e.clientY-p[1]
  if(p[2])joy=[dx/41,-dy/41]
  else{
   rotate(dx,dy)
   p[0]=e.clientX;p[1]=e.clientY
  }
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{if(contacts.get(e.pointerId)?.[2])joy=[0,0];contacts.delete(e.pointerId)}
 function move(dt,t){
  // Don't send a stale floor position between requesting the booth and the host's reply.
  if(boothRequestedUntil&&wall()<boothRequestedUntil)return
  const k=key=>keys[key]||0
  let f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+joy[1]
  let r=k('KeyD')-k('KeyA')+joy[0]
  self.yaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.94
  self.walk=false
  if(self.seat!=null||sitPending){
   if((f||r)&&!held()&&!sitPending)toggleSeat()
   return
  }
  if((f||r)&&!held()){
   if(self.dance)dance(0)
   const speed=k('ShiftLeft')||k('ShiftRight')||Math.hypot(...joy)>1.65?4.65:2.87
   const step=dt*speed/Math.max(1,Math.hypot(f,r))
   const a=sin(self.yaw),b=cos(self.yaw),dx=(f*a+r*b)*step,dy=(f*b-r*a)*step
   const was=near()
   ;[self.x,self.y,self.z]=Berlin.walk(self.x,self.y,self.z,dx,dy)
   if(was!==near())actions()
   self.walk=true;self.stride+=dt*speed*3.92
   sound.distance(self.x,self.y,self.z)
  }
  if(t>nextSend){pose();nextSend=t+65}
 }
 function remotePose(p,dt,beat,cam){
  const b=Berlin.seats[p.seat]
  const a=remotes.get(p.id),distance=Math.hypot(p.x-a.x,p.y-a.y)
  const f=distance>1.3?1:1-Math.exp(-dt*13)
  a.x+=(p.x-a.x)*f;a.y+=(p.y-a.y)*f;a.stride+=distance*f*4.2
  a.yaw+=Math.atan2(sin(p.yaw-a.yaw),cos(p.yaw-a.yaw))*f
  a.cup=p.cup;a.walk=distance>.065;a.dance=p.dance;a.dj=atDesk(p.id);a.beat=beat
  a.z=Berlin.ground(a.x,a.y,p.z)
  a.sit=Math.max(0,Math.min(1,(a.sit||0)+(b?1:-1)*dt*1.9))
  if(b){a.cushion=b;a.height=b.height;a.yaw=b.yaw;a.walk=false}
  if(!Number.isFinite(a.z))a.z=p.z
  const actor=a.sit?{...a,x:a.x+(a.cushion.x-a.x)*a.sit,y:a.y+(a.cushion.y-a.y)*a.sit}:a
  const [x,y,z,yaw,pitch]=cam,dx=actor.x-x,dy=actor.y-y,dz=a.z+1.91-z-.31*a.sit,u=dx*sin(yaw)+dy*cos(yaw)
  const depth=u*cos(pitch)+dz*sin(pitch),zoom=Math.min(1.52,Math.max(1,.685*innerHeight/innerWidth)),focal=.565*innerWidth*zoom
  const sx=innerWidth*.5+(dx*cos(yaw)-dy*sin(yaw))*focal/depth
  const sy=innerHeight*.5-(dz*cos(pitch)-u*sin(pitch))*focal/depth
  const visible=depth>.5&&depth<14&&sx>15&&sx<innerWidth-15&&sy>38&&sy<innerHeight&&
   !Berlin.wall(self,a)
  a.el.hidden=!visible
  if(visible){
   const name=(a.dj?'DJ · ':'')+a.name
   if(a.el.textContent!==name)a.el.textContent=name
   a.el.style.transform='translate('+sx+'px,'+sy+'px) translate(-50%,-100%)'
   a.el.style.borderBottom='2px solid '+colors[a.style]
  }
  return actor
 }
 const lighting=new Float32Array(8),targetLight=new Float32Array(8)
 const consoleData=new Float32Array(8)
 function rhythm(state,time,hallIndex){
  const [a,b]=state.decks
  const left=a.on?a.gain*(1-state.fade):0,right=b.on?b.gain*state.fade:0
  const main=left>=right?a:b,power=Math.min(1,left+right)
  const beat=power>.003?ClubRoom.position(main,time)*(Tracks[main.track]?.bpm||120)/60:time*.00025
  // Spin at 33 1/3 rpm in playback time. LEDs follow the musical grid and mix.
  for(let i=0;i<2;i++){
   const deck=state.decks[i],pos=ClubRoom.position(deck,time)
   const phase=pos*(Tracks[deck.track]?.bpm||120)/60
   consoleData[4*hallIndex+i]=(pos%1.8)*2*PI/1.8
   consoleData[4*hallIndex+i+2]=Math.sqrt(i?right:left)*(.66+.39*Math.pow(.5+.5*cos(phase*2*PI),4))
  }
  return {beat,power,pulse:power*Math.pow(.5+.5*cos(beat*2*PI),4)}
 }
 const crowd=Berlin.guests,outings=clubOutings(Berlin)
 Berlin.ground.resting=outings.resting
 let sitPending=false,nearest=null
 const yielding=new Map()
 const occupied=id=>people.some(p=>p.seat===id)
 function seatHUD(s){
  const button=$('seat'),sitting=self.seat!=null
  nearest=null
  if(!sitting&&stageOf(myID)<0){
   let best=Infinity
   for(const b of Berlin.seats){
    const d=Berlin.seatDistance(self,b)
    if(d<best&&!occupied(b.id)&&!outings.resting(b.id,s)){best=d;nearest=b}
   }
  }
  button.hidden=!sitting&&!nearest
  button.disabled=sitPending
  const caption=sitting?'Stand up':'Sit'
  if(button.querySelector('span').textContent!==caption)button.querySelector('span').textContent=caption
  const booth=$('booth')
  booth.disabled=sitting||sitPending||Berlin.deckHall(self)!==hall
 }
 function toggleSeat(){
  if(!active||held()||sitPending||(!nearest&&self.seat==null))return
  const id=self.seat!=null?null:nearest.id
  pose(true);sitPending=true
  send({t:'seat',id})
  canvas.focus()
 }
 $('seat').onclick=toggleSeat
 function scene(t){
  requestAnimationFrame(scene)
  if(document.hidden||t-lastFrame<(active?16:33))return
  const dt=Math.max(.001,Math.min(.08,(t-lastFrame)/1000))
  lastFrame=t
  const time=now(),s=time*.001
  let beats=null,pulse=null
  let cam,beat=(preview?(time-previewStart)*.001:s)*Tracks[0].bpm/60,power=.62,figures=[]
  if(active){
   move(dt,t);updateZone();updateDoors(dt);seatHUD(s);mixer.tick(time);sound.check()
   const rhythms=stages.map((stage,i)=>rhythm(stage.mix,time,i))
   beat=rhythms[hall].beat;power=rhythms[hall].power
   beats=rhythms.map(r=>r.beat)
   {
    const q=Berlin.blend(self.x,self.y,self.z)
    pulse=(1-q)*rhythms[0].pulse+q*rhythms[1].pulse
   }
   // Feet use the exact tread height. Ease only the eye over each riser.
   const z=self.z
   cameraFloor+=(z-cameraFloor)*(1-Math.exp(-dt*22))
   cam=[self.x,self.y,cameraFloor+1.61+(self.walk?.017*sin(self.stride*2):0),self.yaw,self.pitch]
   const seat=Berlin.seats[self.seat]
   if(seat)seatView=seat
   lowering=Math.max(0,Math.min(1,lowering+dt*(seat?2.45:-3.8)))
   if(seatView&&lowering){
    const f=lowering*lowering*(3-2*lowering)
    cam[0]+=(seatView.x-cam[0])*f;cam[1]+=(seatView.y-cam[1])*f
    cam[2]+=(seatView.z+seatView.height+.78-cam[2])*f
   }
   if(dj===myID&&!$('mixer').hidden){
    const focal=.565*innerWidth*Math.min(1.52,Math.max(1,.685*innerHeight/innerWidth))
    const center=(Math.max(64,$('hudtop').getBoundingClientRect().bottom)+$('mixer').getBoundingClientRect().top)*.5
    cam[3]=PI;cam[4]=Math.atan((center-.5*innerHeight)/focal)-.113
   }
   if(self.dance){
    const angle=self.yaw+orbit,dist=behind(angle)
    if(dist>.47){
     cam=[self.x-dist*sin(angle),self.y-dist*cos(angle),z+1.25,angle,innerWidth<=720?-.047:-.12]
     figures.push({...self,z,beat})
    }
   }
   sound.listen(self.x,self.y,self.z,cam[3],self.walk)
   barHUD(figures.length>0)
   for(const p of people)if(p.id!==myID)figures.push(remotePose(p,dt,beats[Berlin.hallAt(p)],cam))
  }else if(mode==='setup'){
   const narrow=innerWidth<=720
   cam=[0,-7.2,narrow?1.16:1.11,0,narrow?-.34:-.05]
   figures.push({id:0,preview:true,x:narrow?0:.89,y:narrow?-5.72:-4.8,z:0,yaw:(narrow?PI:3.48)+.18*sin(s),style,dance:1,beat})
   {cam[0]=3.56;cam[1]=-2.81;figures[0].x+=3.56;figures[0].y+=4.39}
  }else cam=Berlin.lobby(s,innerWidth/innerHeight)
  const service=[]
  for(let i=0;i<crowd.length;i++){
   const [startX,startY,startZ,heading,still]=crowd[i]
   const walker=outings.trips.has(i)?outings.sample(i,s):
    Berlin.walkers[i]?outings.local(i,s,active?self:null):null
   if(walker?.rest!=null){
    const b=Berlin.seats[walker.rest]
    // Give a seated visitor a clear view while the regular finishes a sip.
    const prev=yielding.get(i)??Number(occupied(b.id))
    const aside=prev+(Number(occupied(b.id))-prev)*(1-Math.exp(-dt*5))
    yielding.set(i,aside)
    const shift=walker.sit*aside
    walker.sit-=shift
    walker.height=b.height
    walker.x+=(b.x-walker.x)*walker.sit
    walker.y+=(b.y-walker.y)*walker.sit
    if(b.name==='Lounge')walker.x+=1.17*shift
    else walker.y+=(b.name==='Klobar'?1.1:-1.16)*shift
    walker.yaw+=Math.atan2(sin(b.yaw-walker.yaw),cos(b.yaw-walker.yaw))*walker.sit
   }
   else yielding.delete(i)
   const z=walker?.z??startZ
   if(walker?.server!=null)service[walker.server]=walker.serve
   const x=walker?.x??startX,y=walker?.y??startY
   if(mode==='setup'&&(Math.hypot(x-3.56,y)<4||z<0))continue
   const floorZ=z
   if(active&&(Math.hypot(x-cam[0],y-cam[1])<.65&&Math.abs(floorZ+1-cam[2])<1.6||
      people.some(p=>p.seat==null&&Math.abs(p.z-floorZ)<1&&Math.hypot(x-p.x,y-p.y)<.57)))continue
   if(mode==='setup'&&y< -3.2)continue
   figures.push({id:-(i+1),x,y,z:floorZ,style:still?(i*5+2)%6:(i*5+2+Math.floor(i/6))%6,npc:true,social:still&&!walker?.walk,dance:still?0:1+(i+Math.floor(i/4)*2)%5,yaw:heading,...walker,beat:(beats?.[x< -11.2&&z>=4?1:0]??beat)*(i%4===0?.5:1)+(i%3)*2})
  }
  for(const [i,[bar,x,y,z,style]] of Berlin.barStaff.entries()){
   const yaw=bar==='Klobar'||bar==='Garten'?PI:-PI/2
   figures.push({id:-300-i,x,y,z,style,yaw,npc:true,staff:true,handoff:service[i],beat:beats?.[z===4?1:0]??beat})
  }
  if(!active||(!stages[0]?.dj))
   figures.push({...ClubRoom.booth,id:-207,dj:true,npc:true,style:1,beat:beats?.[0]??beat})
  if(!stages[1]?.dj)
   figures.push({...ClubRoom.consoles[1].booth,id:-208,dj:true,npc:true,style:3,beat:beats?.[1]??beat})
  const target=active&&stages[1]?panoramaCue(stages[1].mix,time,Tracks,ClubRoom.position):0
  shutters+=(target-shutters)*(1-Math.exp(-dt*3.8))
  if(active&&stages[0])mainLight(targetLight,stages[0].mix,time,Tracks,ClubRoom.position)
  else targetLight.set([.06,.15,.46,0,.76,0,0,.42])
  // Ease deck changes, including cue jumps and stops.
  for(let i=0;i<8;i++)lighting[i]+=(targetLight[i]-lighting[i])*(1-Math.exp(-dt*(i===4||i===5?4:14)))
  frame(cam,figures,s,pulse??(power*Math.pow(.5+.5*cos(beat*2*PI),4)),consoleData,shutters,lighting)
 }
 requestAnimationFrame(scene)
}

;
// Planar byte deltas in a gzip stream. Accept raw Blender output as well.
// A 5-byte prefix distinguishes the packed data from a complete set of triangles.
function unpackClub(bytes,stride){
 if(stride===14?bytes.length%42===0:bytes[0]===80&&bytes[1]===72)return bytes
 if(bytes.length<=5||bytes[0]!==66||bytes[1]!==72||bytes[2]!==49||bytes[3]!==0||bytes[4]!==stride)
  throw Error('Invalid geometry header')
 const raw=new Uint8Array(bytes.length-5)
 let k=5
 for(let lane=0;lane<stride;lane++){
  let prev=0
  for(let i=lane;i<raw.length;i+=stride){
   prev=(prev+bytes[k++])&255
   raw[i]=prev
  }
 }
 return raw
}
if(typeof module!=='undefined')module.exports=unpackClub

;

const $=i=>document.getElementById(i), c=$('view'),g=c.getContext('webgl2',{alpha:false,antialias:false});
async function boot(){
if(!g)throw Error('This experience requires a browser with WebGL 2')
const vs=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float index;
layout(location=3) in vec2 uv0;out vec2 st;out vec3 P,N; flat out highp int I;
layout(location=4) in vec3 offset;
layout(location=5) in vec2 turn;
uniform vec3 eye,rightV,upV,front;

uniform highp vec3 show;uniform highp float slide[12];
uniform vec4 consoleData[2];
uniform vec2 size;
uniform highp int pass;uniform highp float mirrorZ;
void main(){
 st=uv0;P=position/480.;N=normal/126.;I=int(index);
 // Opaque panels carry door number and travel instead of texture coordinates.
 if(I<36&&st.x>0.02){
  int doorId=clamp(int(round(st.x*32.))-1,0,11);
  P.x+=(st.y-.5)*3.*slide[doorId];
 }
 // Small UV tags identify rotating labels and the two banks of LED meters.
 if(I<36 && st.x>0. && st.x<.02){
   int tag=int(round(st.x*256.));
   bool pano=P.z>4.;
   vec4 state=consoleData[pano?1:0];
   if(tag==1){
     vec2 hub=(pano?vec2(-18.2,7.856):vec2(0.,9.206))+vec2(.068+mix(-1.222,1.222,st.y),0.);
     float a=st.y>.5?state.x:state.y;
     mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
     P.xy=hub+r*(P.xy-hub);
     N.xy=r*N.xy;
   }else if(st.y>(tag==2?state.w:state.z)) I=5;
 }
 // Raise the slats together for a brief wash of morning light.
 if(I==10 && abs(P.x+23.41)<.077 && P.z>4.7 && P.z<8.57){
   float openAmount=show.z;
   P.z=mix(P.z,8.56,.86*openAmount);
 }
 if(I>=40 && I!=58){
   mat2 rotation=mat2(turn.x,turn.y,-turn.y,turn.x);
   float scale=length(turn);
   vec3 local=position/4096.;
   if(I>=65&&I<=67){
     float angle=6.2831853*(-17220.)/(I==65?3600.:(I==66?43200.:60.));
     mat2 r=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
     local.xz=r*(local.xz-vec2(0.,.16))+vec2(0.,.16);
     N.xz=r*N.xz;
   }
   P=offset+vec3(rotation*local.xy,local.z*scale);
   N=vec3(rotation*N.xy/scale,N.z);
 }
 vec3 v=P;if(pass==1)v.z=2.*mirrorZ-v.z;
 vec3 q=v-eye;float zoom=clamp(.685*size.y/size.x,1.,1.52);float w=dot(q,front);
 gl_Position=vec4(dot(q,rightV)*zoom*1.13,dot(q,upV)*zoom*1.13*size.x/size.y,1.0008*w-.076,w);
 if(I==19)gl_Position.z=.99999*w;
}`;
const fs=`#version 300 es
precision highp float;
in vec2 st;in vec3 P,N;flat in highp int I;
out vec4 frag;
uniform vec4 pal[40];uniform highp int pass;uniform highp float mirrorZ;
uniform vec2 size;uniform vec3 eye,front;
uniform sampler2D mirrorMap,grain,ink,surface,detail,leather,furniture,finishMap;
float noise(vec2 p){return texture(grain,p/256.).r;}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
uniform vec3 show; // time, beat accent, Panorama blind lift
${trussLight}
float beam(vec3 E,vec3 D,float len,vec3 start,vec3 axis,float spread){
 vec3 ray=normalize(axis),q=E-start;
 float a=dot(D,ray),c=dot(q,ray),t=clamp((c*a-dot(q,D))/max(.001,1.-a*a),0.,len);
 float depth=clamp(c+t*a,0.,20.);
 float r=.041+spread*depth;
 vec3 v=q+t*D-depth*ray;
 float u=dot(v,v)/(r*r);
 float shaft=(exp(-u*2.)+.07*exp(-u*.21))*(.2+.8/(1.+r*r))*(1.-smoothstep(14.,21.,depth))*smoothstep(-.1,.4,depth)*smoothstep(0.,2.,t);
 return shaft>.001?shaft*(.44+1.65*density(E+D*t,show.x)):0.;
}
// Two depth planes give the silhouettes parallax as the viewer crosses a window.
vec3 morning(vec3 eyePos,vec3 dir,float t){
 vec2 slope=dir.yz/max(.06,-dir.x);
 float glow=exp(-3.2*length(slope-vec2(-.28,.19)));
 float cloud=noise(slope*vec2(23.,68.)+vec2(t*.3,0.))*.3+
             noise(slope*vec2(7.,21.)+vec2(t*.12,0.))*.7;
 vec3 sky=mix(vec3(3.9,2.25,1.35),vec3(.56,1.21,2.1),smoothstep(.03,.85,slope.y+.28*(cloud-.5)));
 sky+=vec3(5.,2.8,1.1)*glow+cloud*.43;
 for(int i=0;i<2;i++){
  float depth=i==0?105.:39.;
  vec2 q=eyePos.yz+slope*(depth+eyePos.x+23.49);
  float block=i==0?16.:12.;
  float id=floor(q.x/block);
  float u=fract(q.x/block);
  float h=(i==0?6.:1.7)+(i==0?9.:4.)*hash(vec2(id,float(i)+.9));
  float roof=h+1.35*(1.-abs(u*2.-1.));
  roof+=step(.42,u)*step(u,.51)*2.1+step(.73,u)*step(u,.754)*3.1;
  float mask=1.-smoothstep(roof-.35,roof+.35,q.y);
  vec3 wall=i==0?vec3(.86,.74,.76):vec3(.26,.205,.226);
  vec2 pane=fract(q/vec2(2.1,2.65));
  wall+=.15*step(.61,pane.x)*step(.55,pane.y)*step(q.y,h-.5);
  sky=mix(sky,wall+vec3(1.,.61,.39)*(.3+glow*1.6),mask);
 }
 return sky;
}
// Project each of the five apertures onto the room, softening with distance.
float daylight(vec3 p,float lift){
 float x=max(0.,p.x+23.41);
 float y=p.y-.24*x,z=p.z+.48*x;
 float side=abs(y-3.86*clamp(round(y/3.86),-2.,2.));
 float blur=.12+.105*x;
 float edge=min(1.38-side,min(z-4.76,4.76+3.26*lift-z));
 return smoothstep(-blur,blur,edge)*exp(-.105*x);
}
vec3 fogLight(vec3 E,vec3 D,float len){
 float shafts=0.;
 for(int i=0;i<10;i++){
  vec3 src=headPosition(i),axis=headAxis(src);
  shafts+=beam(E,D,len,src,axis,.032+.018*rig.z);
 }
 return wash.rgb*(shafts*(1.12+.6*wash.a)+.014*min(len,12.));
}
float sq(vec2 v){return dot(v,v);}
float sq(vec3 v){return dot(v,v);}
void main(){
 if(I==64)discard;
 if(pass==1 && (P.z<mirrorZ+.006||P.y< -10.||(mirrorZ>0.?P.x> -11.:P.x< -11.3))) discard;
 if(I==58){
   float r=length(st*2.-1.);
   frag=vec4(.023,.014,.028,.64*(1.-smoothstep(.21,1.,r)));
   return;
 }
 vec3 E=eye;if(pass==1)E.z=2.*mirrorZ-E.z;
 vec3 D=normalize(P-E),n=normalize(N);if(dot(n,D)>0.)n=-n;
 vec3 L=normalize(vec3(-1.,.68,.382)),S=vec3(1.,.59,.27),red=vec3(1.,.037,.013);
 vec2 uv=gl_FragCoord.xy/size;
 vec2 p=abs(n.z)>.65?P.xy:(abs(n.y)>.65?P.xz:P.yz);
 float f=noise(p*2.)*.34+noise(p*6.)*.3+noise(p*25.)*.2+noise(p*100.)*.16;
 float det=noise(p*222.);
 vec4 m=pal[min(I,39)];
 float rough=.64,bulbPower=0.;
 bool furnishing=(I>=37&&I<=39)||I>=68;
 bool mapped=furnishing||I>=40||I==2||I==0||I==1;
 if(mapped){
   // The top row starts at the top of the JPEG. GL uses bottom-up UV coordinates.
   int layer=I<40?15:(I==56?10:(I==57?14:(I==59?11:I-40)));
   vec2 local=I<40?p/3.:st;
   if(I>=60)layer=I>=65?17:I-44;
   vec2 tile=vec2(layer%4,4-layer/4);
   vec2 unit=vec2(.25,.2);
   // Scanned furniture uses authored UVs. Built-in counters tile in metres.
   if(furnishing){
    layer=I>=68?I-68:I-34;
    tile=vec2(layer%3,1-layer/3);
    unit=vec2(1./3.,.5);
    if(I<40){
     bool horizontal=abs(n.z)>.65;
     bool longBar=horizontal&&abs(P.x)<16.&&P.y> -10.;
     bool slats=I==37&&!horizontal;
     local=(longBar||slats?p.yx:p)/(I==39?2.45:1.55);
    }
   }
   vec2 dx=dFdx(local),dy=dFdy(local);
   vec2 edge=clamp(1.1*max(abs(dx),abs(dy)),vec2(.0016),vec2(.075));
   vec2 tc=(tile+clamp(I<40?fract(local):local,edge,1.-edge))*unit;
   vec3 base=furnishing?textureGrad(furniture,tc,dx*unit,dy*unit).rgb:textureGrad(surface,tc,dx*unit,dy*unit).rgb;
   vec3 relief=furnishing?textureGrad(finishMap,tc,dx*unit,dy*unit).rgb:textureGrad(detail,tc,dx*unit,dy*unit).rgb;
   rough=clamp(relief.b,.09,.96);
   if(furnishing){
     m.rgb=pow(base,vec3(2.2));
     if(I==37)m.rgb*=vec3(1.48,1.16,.94);
     if(I==38)m.rgb=mix(vec3(dot(m.rgb,vec3(.3,.57,.13))),m.rgb,.24)*.73;
     if(I==39){m.rgb*=vec3(.35,.38,.43);rough*=.46;}
   }else if(I<40){
     m.rgb*=clamp(mix(vec3(1.),base*base*8.15,I==2?.78:.58),vec3(.23),vec3(2.6));
   }else{
     m=vec4(pow(base,vec3(2.2)),0.);
     if(I==51||I==59){
       m.rgb*=I==51?vec3(.086,.021,.014):vec3(.10,.145,.041);
       rough=.16;
     }
     if(I==60||I==63){
       bulbPower=smoothstep(.72,.93,relief.b);
       rough=clamp(rough/.63,.17,.95);
     }
     if(I==56){m.rgb=vec3(.062,.04,.129);rough=.1;}
     if(I==50)m.rgb+=vec3(.18,.092,.03);
     if(I==57){m.rgb=vec3(.007,.03,.032);rough=.23;}
   }
   vec3 a=cross(dFdy(P),n),b=cross(n,dFdx(P));
   vec3 T=a*dx.x+b*dy.x,B=a*dx.y+b*dy.y;
   float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),1.e-16));
   vec2 bump=relief.rg*2.-1.;
   n=normalize(n+(T*bump.x+B*bump.y)*inv*(I<40?.86:1.28));
 }

 float k=I<=5?clamp(.97+(f-.5)*2.65+(det-.5)*.51,.18,2.):1.;
 ${BerlinLight}
}`;
const vs2=`#version 300 es
out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`,fs2=`#version 300 es
precision highp float; in vec2 uv;uniform sampler2D screenMap;out vec4 frag;
void main(){
 vec3 a=texture(screenMap,uv).rgb;
 vec3 b=textureLod(screenMap,uv,2.).rgb;
 vec3 d=textureLod(screenMap,uv,4.).rgb;
 vec3 e=textureLod(screenMap,uv,6.).rgb;
 a+=max(vec3(0.),b-.64)*.23+max(vec3(0.),d-.47)*.34+max(vec3(0.),e-.37)*.27;
 a=1.13*a-.072;a*=1.-.84*dot(uv-.5,uv-.5);
 float h=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 frag=vec4(a+.026*(h-.5),1.);
}`;
function program(v,f){
 let p=g.createProgram()
 for(let [type,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
 let sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));g.attachShader(p,sh)}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p
}
const assets= Promise.all([
 retryFile('berlin.bin?v=cd69e70ccffe',path=>unpack(path,42,14)),
 retryFile('berlin-props.bin?v=7040ccd45eb5',unpack),
 retryFile('cast.bin?v=b503f225bde5',path=>unpack(path,1,16)),
 retryFile('sven.bin?v=e513c9b70504',path=>unpack(path,1)),
 picture('sven.webp?v=4702d5e60ed0'),
 picture('ink.webp?v=5e429fa56e38'),picture('surface.jpg?v=dbb2032ead0e'),picture('detail.jpg?v=177f06603e80'),picture('leather.jpg?v=f2fe24e015f7'),picture('furniture.jpg?v=ca958fd46508'),picture('finish.jpg?v=ed8c2a6fb6b5')
])
const main=program(vs,fs),post=program(vs2,fs2),U=name=>g.getUniformLocation(main,name)
g.useProgram(main)
async function retryFile(path,load){
 try{return await load(path)}
 catch(first){
  const next=path+(path.includes('?')?'&':'?')+'retry=1'
  try{return await load(next)}catch{throw Error('Check your connection and refresh. File '+path)}
 }
}
function picture(path){
 return retryFile(path,async file=>{
  const image=new Image()
  image.src=file
  await image.decode()
  return image
 })
}
async function unpack(name,unit=42,stride=0){
 const response=await fetch(name)
 if(!response.ok)throw Error('Could not load '+name)
 let bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 if(stride)bytes=unpackClub(bytes,stride)
 if(!bytes.length||bytes.length%unit)throw Error('Damaged model '+name)
 return bytes
}
const [bytes,props,cast,skin,portrait,atlas,surface,detail,leather,furniture,finishMap]=await assets
// Separate the translucent print layer from the opaque venue before upload.
const transparent=i=>i===36||i===58
const packed=new Uint8Array(bytes.length)
// Copy contiguous runs instead of allocating two hundred thousand triangle views.
let boundary=0
for(let i=0;i<bytes.length;i+=42)if(!transparent(bytes[i+9]))boundary+=42
const offsets=[0,boundary]
for(let i=0;i<bytes.length;){
 const start=i,layer=+transparent(bytes[i+9])
 do{i+=42}while(i<bytes.length&&+transparent(bytes[i+9])===layer)
 packed.set(bytes.subarray(start,i),offsets[layer])
 offsets[layer]+=i-start
}
const solidCount=boundary/14,printCount=(bytes.length-boundary)/14
function vertexData(data){
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW)
for(let [i,n,t,o] of [[0,3,g.SHORT,0],[1,3,g.BYTE,6],[2,1,g.UNSIGNED_BYTE,9],[3,2,g.UNSIGNED_SHORT,10]]){
g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,t,i===3,14,o)}
}
vertexData(packed)
// The room is in world space. Props use one local mesh and a list of positions and rotations.
const propVAO=g.createVertexArray()
g.bindVertexArray(propVAO)
vertexData(props)
const batches=Berlin.props(Haven).map(({model,first,count,places})=>{
 const instances=g.createBuffer()
 g.bindBuffer(g.ARRAY_BUFFER,instances)
 g.bufferData(g.ARRAY_BUFFER,new Float32Array(places.flat()),g.STATIC_DRAW)
 return {model,first,count,instances,n:places.length}
})
for(const i of [4,5]){g.enableVertexAttribArray(i);g.vertexAttribDivisor(i,1)}
g.bindVertexArray(null)
g.uniform4fv(U('pal[0]'),[[0.21952, 0.20836, 0.17677, 0.0], [0.12199, 0.11392, 0.10115, 0.0], [0.09152, 0.08022, 0.08022, 0.0], [0.03026, 0.02095, 0.01992, 0.0], [0.01518, 0.01607, 0.01891, 0.0], [0.05112, 0.04778, 0.05459, 0.0], [0.32038, 0.29322, 0.26736, 0.0], [0.85125, 0.81996, 0.76674, 0.0], [0.65922, 0.34403, 0.08919, 0.0], [0.00293, 0.00259, 0.00456, 0.0], [0.01113, 0.0097, 0.01266, 0.0], [0.2349, 0.01188, 0.00837, 0.0], [0.61869, 0.5605, 0.43681, 0.0], [0.11926, 0.01699, 0.0033, 0.0], [0.01188, 0.02899, 0.01699, 0.0], [1.0, 0.00552, 0.00064, 18.0], [1.0, 0.01992, 0.0033, 5.0], [1.0, 0.66612, 0.31576, 8.0], [0.09627, 0.98283, 0.82773, 2.0], [1.0, 0.81996, 0.57316, 3.0], [1.0, 0.60548, 0.2468, 2.0], [0.38377, 0.30663, 0.25903, 0.58], [0.30213, 0.28012, 0.26736, 0.0], [0.59894, 0.59894, 0.60548, 0.0], [0.84337, 0.80456, 0.76674, 0.0], [0.21576, 0.231, 0.22714, 0.0], [0.22331, 0.02899, 0.03288, 0.0], [0.05819, 0.0104, 0.0104, 0.0], [0.23883, 0.04299, 0.01347, 0.0], [0.01266, 0.1361, 0.13902, 0.0], [0.49362, 0.5114, 0.38377, 0.0], [0.80456, 0.78931, 0.74453, 0.0], [0.34403, 1.0, 0.92399, 5.0], [1.0, 0.25084, 0.01992, 3.5], [0.22331, 0.06973, 0.01891, 0.0], [0.09627, 0.28445, 0.28882, 0.0], [0.85917, 0.85917, 0.85917, 0.0], [1, 0.129, 0.012, 1.37], [1, 0.784, 0.396, 0.77], [0.46, 0.22, 1, 0.7]].flat())
const T=g.TEXTURE_2D,F=g.FRAMEBUFFER,bind=(i,tex)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(T,tex)},par=(p,v)=>g.texParameteri(T,p,v)
const decals=g.createTexture();bind(3,decals)
g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true)
g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,atlas)
g.generateMipmap(T);g.uniform1i(U('ink'),3)
for(const [unit,name,picture] of [[4,'surface',surface],[7,'leather',leather],[8,'furniture',furniture],[5,'detail',detail],[9,'finishMap',finishMap]]){
 bind(unit,g.createTexture())
 if(unit===5)g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
 g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,picture)
 g.generateMipmap(T);g.uniform1i(U(name),unit)
}
g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL)
let tex=g.createTexture();bind(2,tex)
g.texImage2D(T,0,g.R8,256,256,0,g.RED,g.UNSIGNED_BYTE,Uint8Array.from({length:65536},()=>Math.random()*256))
g.generateMipmap(T);g.uniform1i(U('grain'),2);g.uniform1i(U('mirrorMap'),0)
// Shared tileable volume for the architecture and crowd shaders.
g.activeTexture(g.TEXTURE0+10)
g.bindTexture(g.TEXTURE_3D,g.createTexture())
g.texImage3D(g.TEXTURE_3D,0,g.R8,32,32,32,0,g.RED,g.UNSIGNED_BYTE,Uint8Array.from({length:32768},()=>Math.random()*256))
g.texParameteri(g.TEXTURE_3D,g.TEXTURE_MIN_FILTER,g.LINEAR)
g.uniform1i(U('vapor'),10)
function target(w,h){
 let fb=g.createFramebuffer(),t=g.createTexture()
 g.bindFramebuffer(F,fb);bind(0,t)
 par(g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);par(g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
 par(g.TEXTURE_MAG_FILTER,g.LINEAR);par(g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.texImage2D(T,0,g.RGBA8,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null)
 g.framebufferTexture2D(F,g.COLOR_ATTACHMENT0,T,t,0)
 let rb=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,rb);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h)
 g.framebufferRenderbuffer(F,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rb)
 fb.rb=rb
 if(g.checkFramebufferStatus(F)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer')
 return {fb,t,w,h}
}
function draw(target,pass){
 let {fb,t,w,h}=target;g.bindFramebuffer(F,fb);g.viewport(0,0,w,h);g.enable(g.DEPTH_TEST)
 g.uniform1i(U('pass'),pass);g.uniform2f(U('size'),w,h)
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,solidCount)
 g.bindVertexArray(propVAO)
 for(const {model,first,count,instances,n} of batches){
   g.bindBuffer(g.ARRAY_BUFFER,instances)
   g.vertexAttribPointer(4,3,g.FLOAT,false,20,0)
   g.vertexAttribPointer(5,2,g.FLOAT,false,20,12)
   g.drawArraysInstanced(g.TRIANGLES,first,count,n)
 }
 g.bindVertexArray(null)
 if(guard&&pass===2){guard.draw(w,h);g.useProgram(main)}
 if(actors&&pass){actors.draw(pass,w,h);g.useProgram(main)}
 if(pass && printCount){
   g.enable(g.BLEND);g.depthMask(false)
   g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
   g.drawArrays(g.TRIANGLES,solidCount,printCount)
   g.disable(g.BLEND);g.depthMask(true)
 }
 if(pass){bind(0,t);g.generateMipmap(T)}
}
let scene,reflection
function resize(){
 for(let tgt of [scene,reflection])if(tgt){g.deleteRenderbuffer(tgt.fb.rb);g.deleteTexture(tgt.t);g.deleteFramebuffer(tgt.fb)}
 let scale=Math.min(devicePixelRatio,1344/innerWidth,880/innerHeight)
 c.width=2*Math.ceil(innerWidth*scale/2);c.height=2*Math.ceil(innerHeight*scale/2)
 scene=target(c.width,c.height);reflection=target(c.width/2,c.height/2)
}
let x,y,z,yaw,pitch
function render(){
 g.useProgram(main)
 let a=Math.sin(yaw),b=Math.cos(yaw),d=Math.cos(pitch),e=Math.sin(pitch)
 g.uniform3f(U('eye'),x,y,z);g.uniform3f(U('rightV'),b,-a,0);g.uniform3f(U('front'),a*d,b*d,e);g.uniform3f(U('upV'),-a*e,-b*e,d)
 g.clearColor(.17,.21,.31,1)
 const plane=mirrorPlane(x,y,z)
 g.uniform1f(U('mirrorZ'),plane)
 bind(0,null)
 if(plane>=0)draw(reflection,1)
 else bind(0,reflection.t)
 draw(scene,2)
 g.bindFramebuffer(F,null);g.useProgram(post);g.disable(g.DEPTH_TEST);g.drawArrays(g.TRIANGLES,0,3)
}

const actors=clubPeople(g,program,cast)
const guard=clubDoor(g,program,skin,portrait)
 function frame(cam,figures,t,beat,consoles,lift=0,lighting){
  ;[x,y,z,yaw,pitch]=cam
  actors.prepare(figures,cam,t,beat,c.width/c.height,lift,lighting);guard?.prepare(cam,t)
  g.useProgram(main);g.uniform3f(U('show'),t,beat,lift)
  g.uniform4fv(U('wash'),lighting,0,4)
  g.uniform4fv(U('rig'),lighting,4,4)
  if(consoles)g.uniform4fv(U('consoleData[0]'),consoles)
  g.uniform1fv(U('slide[0]'),Berlin.wc.travel)
  render()
 }
 onresize=resize;resize();ClubLive({canvas:c,frame})
 $('load').classList.add('ready');$('load').setAttribute('aria-hidden','true')
}
boot().catch(err=>{console.error(err);$('load').textContent='Could not load the club. '+err.message})
