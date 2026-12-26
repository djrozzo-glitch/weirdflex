// Coordinates are in Blender metres. In the overlap, level is the last supported foot height.
const Berlin=(()=>{
 const door=Object.freeze({x:-2.05,y:-40.02,z:-5,angle:.552,scale:1.035})
 const spawn=i=>({x:[0,-.52,.52,-1.03,1.03][i%5],y:-50.5+Math.floor(i/5)*1.14,z:-5,yaw:0})
 const inside=(x,y,a,b,w,d)=>Math.abs(x-a)<w/2+.24&&Math.abs(y-b)<d/2+.24
 // Parsed by berlin.py as well. Local +depth goes in through each doorway.
 const rooms=[{"name":"Main Floor","x":-2,"y":-10,"z":0,"s":1,"n":5,"entry":-4.05},{"name":"Upstairs","x":1.85,"y":-10,"z":8,"s":1,"n":4,"entry":0.64}]
 const cubicles=[]
 const bay=1.86,front=4.34
 for(const [i,r] of rooms.entries()){
  r.index=i;r.lo=r.x-r.n*bay/2;r.hi=r.x+r.n*bay/2
  r.left=r.lo;r.right=r.hi
  r.first=cubicles.length
  for(let k=0;k<r.n;k++)cubicles.push({
   id:cubicles.length,room:i,x:r.x+r.s*((k-(r.n-1)/2)*bay+.275),
   y:r.y-r.s*front,z:r.z,s:r.s,initial:k===0
  })
 }
 // Local depth from the upstairs entrance. Keep the 1.5 m aisle
 // between the wash island and the telescoping doors clear.
 const island={x:3.64,d:1.97,w:2.08,depth:1.45}
 const wcSofa=[-1.19,-11.64,8,0,1]
 const travel=new Float32Array(cubicles.map(c=>+c.initial))
 const closing=cubicles.map(()=>false)
 const depth=(r,y)=>r.s*(r.y-y)
 function washroom(x,y,z){
  return rooms.find(r=>Math.abs(z-r.z)<.25&&x>=r.left&&x<=r.right&&depth(r,y)>=0&&depth(r,y)<=7.25)||null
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
 function wcFloor(x,y,level,open){
  for(const r of rooms){
   const a=depth(r,y)
   if(Math.abs(level-r.z)>.26||a<-.4||x<r.left-.01||x>r.right+.01)continue
   if(a<.37)return Math.abs(x-r.entry)<=.78?r.z:NaN
   if(a>6.9)return NaN
   if(x<r.left+.32||x>r.right-.32)return NaN
   const u=(x-r.x)*r.s
   if(r.index===1){
    if(inside(x,a,island.x,island.d,island.w,island.depth)||
       inside(x,y,wcSofa[0],wcSofa[1],1.04,2.75))return NaN
    if(a<.58&&Math.abs(x-r.entry)>1.04||x>4.99&&a<3.96)return NaN
   }else if((a<1.17&&x> -3.0)||(a<.58&&x<r.entry-1.04))return NaN
   if(r.index===0&&u>2.65&&a<3.09)return NaN
   if(r.index===0&&x<r.left+.91&&a>1.82&&a<3.86)return NaN
   if(a<front-.30)return r.z
   const c=bayAt(r,x)
   if(!c)return NaN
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
  if(!r)return null
  const d=depth(r,y)
  const c=bayAt(r,x)
  const sealed=d>front&&c?1-travel[c.id]:0
  const t=Math.min(1,Math.max(0,d/2.5))
  const cutoff=[2200,14700,800][r.index],gain=[.457,.57,.31][r.index]
  const low=[540,820,350][r.index]
  const dark=[.21,.237,.147][r.index]
  return [cutoff*Math.pow(low/cutoff,t)*(1-.56*sealed),(gain+(dark-gain)*t)*(1-.35*sealed)]
 }
 // One set of tap positions for rendering, prompts and room authority.
 const taps=[]
 function basin(room,x,X,d,s,count){
  const outlets=[]
  for(let i=0;i<count;i++){
   const tap={id:taps.length,x:x+(X-x)*(i+.5)/count,d:d+.31*s,s,room}
   taps.push(tap);outlets.push(tap)
  }
  return {x,X,d,s,outlets}
 }
 rooms[0].basins=[basin(0,-2.756,.402,.337,1,3)]
 rooms[1].basins=[-1,1].map(s=>basin(1,island.x-island.w/2,island.x+island.w/2,island.d+.17*s,s,2))
 function tapAt(p){
  if(!p.waterCup||p.seat!=null||p.cup&&(p.cup.kind!==0||p.cup.left>=3))return null
  const r=washroom(p.x,p.y,p.z)
  if(!r)return null
  let best=null,dd=1.14**2
  for(const tap of taps){
   if(tap.room!==r.index)continue
   const gap=(depth(r,p.y)-tap.d)*tap.s
   const dist=(tap.x-p.x)**2+gap*gap
   if(gap>.25&&dist<dd){best=tap;dd=dist}
  }
  return best
 }
 const wc={taps,tapAt,island,bay,front,rooms,cubicles,travel,closing,nearDoor,threshold,stall,washroom}

 // Sofa 02 faces local -Y. Use the same rotations for the mesh, seats and footprint.
 const couches=[
  [-10.59,-35,-5,0,1],[-10.59,-31.85,-5,0,1],[10.61,-34,-5,0,-1],
  [-1.05,-9.34,0,-1,0],[2,-9.34,0,-1,0],[5.1,-9.34,0,-1,0],
  [-10.45,3.55,0,0,1],[-10.45,6.7,0,0,1]
 ]
 // The four parallel chains keep the cushions level. All clients use room time.
 const swing={
  x:10,y:.68,lift:.16,ceiling:3.8,amplitude:.27,
  get top(){return this.ceiling-.12},
  get bottom(){return this.lift+.17},
  motion(seconds){
   const length=this.top-this.bottom
   const angle=Math.asin(this.amplitude/length)*Math.sin(seconds*Math.sqrt(9.81/length))
   const s=Math.sin(angle),c=Math.cos(angle)
   return {x:length*s,z:length*(1-c),s,c}
  }
 }
 // Shared dimensions for the three new flights, their meshes and collision steps.
 const annex={wc,
  cafe:[13.4,19.4,-8.78,-6.54,0,4.45,25],
  lower:[8.1,2.34,12.12,14.4,0,4,24],
  upper:[2.34,8.1,14.52,16.8,4,8,24],
  sofas:[[12,-2.6,4.45,0,1],[-.55,14.46,4,0,1]],
  podiums:[-4.65,4.65],sculpture:[-5.4,-25]
 }
 function flight(x,[a,b,,,z,Z,count]){
  const i=Math.max(0,Math.min(count,Math.ceil((x-a)/(b-a)*count)))
  return z+(Z-z)*(i/count)
 }
 function cafeFloor(x,y){
  if(x<11.68||x>20.96||y< -8.47||y>.66)return NaN
  if(y< -6.13){
   if(y> -6.9){
    if(x<=13.14)return 0
    return x>=19.68?4.45:NaN
   }
   return flight(x,annex.cafe)
  }
  if(Math.hypot(x-14.55,y+2)<.7||inside(x,y,19.95,-2.25,2.65,4.25)||inside(x,y,12,-2.6,1.04,2.75))return NaN
  return 4.45
 }
 function towerFloor(x,y,z){
  if(y>16.5||x>10.77||x< -.86)return NaN
  // The upper return corridor crosses *over* the foot of the first flight.
  if(y<14.76&&z>7.74){
   if(y<10.55)return x>=5.16&&x<=6.38?8:NaN
   if(x<5.16||y>11.8&&x<8.38)return NaN
   return 8
  }
  if(y<12.5)return x>=8.4&&x<=10.32?0:NaN
  if(x<2.34){
   if(inside(x,y,-.55,14.46,1.04,2.75))return NaN
   return 4
  }
  if(y<=14.16)return flight(x,annex.lower)
  if(y>=14.76)return flight(x,annex.upper)
  return NaN
 }
 const summer={
  top:11.65,flight:[-10.45,-15.52,5.63,7.23,8,11.65,21],
  arc:{x:1.55,y:-13.65,r:1.94,limit:1.22},
  concrete:couches.filter(([x,y,z])=>z<0||y< -9),
  decks:[16.94,-30.46],speakers:[14.6,19.28]
 }
 annex.summer=summer
 function loungeFloor(x,y,z){
  const {top,arc}=summer
  if(x>6.94||x< -1.53||y< -16.92)return NaN
  if(y> -15.79&&x>=5.4){
   if(x<5.94||y> -10.38&&x>6.51)return NaN
   const h=flight(y,summer.flight)
   return Math.abs(h-z)<.23?h:NaN
  }
  if(z<top-.22||x>5.28&&y> -15.79||y> -10.47)return NaN
  if(x>3.04&&y> -11.53||x>4.06&&x<5.4&&y> -14.92&&y< -12.4)return NaN
  const dx=x-arc.x,dy=y-arc.y
  if(Math.abs(Math.atan2(dy,-dx))<arc.limit+.15&&Math.hypot(dx,dy)>arc.r-.72)return NaN
  return top
 }
 const cloakroom=({x,y,z})=>z===-5&&x>1&&x<10.35&&y> -24.24&&y<=-22.81
 function ground(x,y,level=0,open=travel){
  if(level>=7.74&&y<=-9.61&&y>=-17.24&&(x>=5.79||level>11.4))return loungeFloor(x,y,level)
  if(level>8.25)level=0
  const u=Math.abs(x)
  for(const [a,b,z,c,d] of couches)
   if(Math.abs(level-z)<.23&&inside(x,y,a,b,c?2.75:1.04,c?1.04:2.75))return NaN
  if(level< -4.74&&(y<=-19||x>11.08)){
   if(y< -37.5){
    if(y< -62||u>(y< -38.7?3.12:1.29)||Math.hypot(x-door.x,y-door.y)<.58)return NaN
    return -5
   }
   if(x>11.08){
    if(x<11.94)return Math.abs(y+30)<1.46?-5:NaN
    if(inside(x,y,...summer.decks,3.4,1.08)||summer.speakers.some(a=>inside(x,y,a,-29.72,.71,.75)))return NaN
    x+=12.5;y+=16
    if(x>35.38||y< -16.42||y>.38||inside(x,y,30,-.06,5.83,1.29)||
       inside(x,y,26.5,-5.7,2,2.92)||inside(x,y,33.6,-10.07,2,2.92))return NaN
    for(const [a,b] of [[26.3,-9.41],[33.7,-5.21],[33.7,-14.5],[26.3,-1.5]])
     if(Math.hypot(x-a,y-b)<1.76)return NaN
    return -5
   }
   if(inside(x,y,...annex.sculpture,2.4,2.4))return NaN
   if(x< -11||y> -19.4&&Math.abs(x+9.2)>1.24||x>.6&&x<10.7&&y> -22.81)return NaN
   return -5
  }
  if(x>11.1&&level>=0&&(y< -6.13||level>4.24))return cafeFloor(x,y)
  if((level>7.74&&y>9.6)||(level<.23&&y>11.05)||y>11.56){
   const h=towerFloor(x,y,level)
   return Math.abs(h-level)<.23?h:NaN
  }
  const wet=wcFloor(x,y,level,open)
  if(wet!==undefined)return wet
  // Stacked spaces share x/y. Only enter a flight from its own level.
  if(level>7.74&&y>=-10){
   if(y< -9.61&&Math.abs(x+3.9)>1.24)return NaN
   if(x< -4.72||x>6.62||y>9.6||inside(x,y,5.2,.75,2.3,8.65)||
      inside(x,y,0,7.64,4.23,1.39)||inside(x,y,-4,-2.4,1.04,2.75)||
      inside(x,y,-4.37,8.01,1.19,1.4)||inside(x,y,4.27,8.01,1.19,1.4)||
      inside(x,y,5.8,6.63,1.25,3)||Math.hypot(x-4.01,y-6.6)<.85)return NaN
   return 8
  }
  if(level>3.74&&y<=-17.2){
   if(x< -5.12||x>10.42||y< -19.54)return NaN
   if(y> -17.57&&Math.min(Math.abs(x+3.9),Math.abs(x-9.2))>1.24)return NaN
   return 4
  }
  if(level>3.74&&Math.abs(x+3.9)<1.24&&y< -10)
   return 4+Math.min(24,1+Math.floor((y+17.2)/.3))/6
  if(level>7.74)return NaN
  if(y>=-6&&y<1.2&&x< -9.13){
   if(level===0&&y> -1.65)return x>=-10.76?0:NaN
   if(Math.abs(x+10.2)>.43)return NaN
   return Math.min(24,1+Math.floor((y+6)/.3))/6
  }
  if(level>3.74&&y>=-9.6){
   if(u>10.76||y>11.56||u<7.8&&y>10.95||x> -8.26&&x<9.01&&y> -8.31&&y<10.11)return NaN
   if(x< -9.13&&y> -6.31&&y< -6)return NaN
   return 4
  }
  if(Math.abs(x+9.2)<1.24&&y>=-19&&y< -9.6){
   if(y>=-10)return 0
   return -5+Math.min(30,1+Math.floor((y+19)/.3))/6
  }
  if(Math.abs(x-9.2)<1.24&&y<=-9.6&&y> -17.6){
   if(y> -10)return 0
   return Math.min(24,1+Math.floor((-10-y)/.3))/6
  }
  if(x< -10.76||x>15.5||y< -9.6||y>11.05)return NaN
  // Reserve the entire sweep so a moving seat never pushes a passer-by.
  if(inside(x,y,swing.x,swing.y,1.08+2*swing.amplitude,3.04))return NaN
  if(x>10.77){
   if(x<11.68)return (y> -3.09&&y< -1.31)||(y>3.74&&y<5.43)?0:NaN
   if(y< -6.13||y>7.12||inside(x,y,14.73,.54,2.92,9.92))return NaN
  }
  for(const a of [-6.87,-3.6,1.6,6])if(inside(u,y,7.12,a,.86,.94))return NaN
  if(inside(u,y,5.42,-4.14,2.59,2.04)||inside(u,y,4.05,8.91,2.42,1.37)||
     inside(x,y,0,9.21,4.61,1.15))return NaN
  for(const a of annex.podiums){
   const edge=Math.min(.96-Math.abs(x-a),.74-Math.abs(y+.86))
   if(edge>=0)return edge>=.38?.54:edge>=.19?.36:.18
  }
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
  ['Hof','Queue and entrance',0,-50.5,-5,0,.2],
  ['Garderobe','Coat check and garden access',0,-34,-5,0,.05],
  ['Steel stairs','From the foyer to the main floor',-9.2,-22,-5,0,.32],
  ['Main Floor','Main dance floor',0,-6,0,0,.19],
  ['Glasbar','Right of the dance floor',12.23,-4.74,0,.16,.03],
  ['Upstairs','Two flights above Main Floor',-3.9,-8.98,8,.28,.08],
  ['Garten','Open-air floor through the cloakroom',17.24,-22.41,-5,Math.PI,.09],
  ...rooms.map((r,i)=>['WC · '+r.name,['Between the flights, at Klobar','At the rear of Upstairs'][i],
   r.entry-(i?.44:0),r.y-.74*r.s,r.z,i?2.33:2.52,i?-.047:-.092]),
  ['Gallery','Narrow stairs along the west wall',-8.68,-7.32,4,.72,-.31],
  ['Eisbar','Up the stairs inside Glasbar',15,-5.24,4.45,.75,-.08],
  ['Glass stairs','Behind the DJ · Main Floor to Upstairs',1.45,14.46,4,1.35,.17],
  ['Sunroom','Stairs to the right of WC · Upstairs',3.38,-15.44,11.65,-.87,-.05]
 ]
 function zone(x,y,z){
  if(z<0)return y< -38?0:x>11.5?6:Math.abs(x+9.2)<1.3&&y>=-23?2:1
  if(z>=11.4||z>=8&&x>=5.79&&y<=-10)return 12
  if(x>11&&(z>0||y< -6.54))return 10
  if(y>=12||z>7.74&&y>=10)return 11
  const room=washroom(x,y,z)
  if(room)return 7+room.index
  if(y>=-9.6&&(z===4||x< -9.13&&z>0))return 9
  if(z>7.74||y< -10&&z>0)return 5
  return x>11?4:3
 }
 function deckHall({x,y,z}){
  const area=zone(x,y,z)
  if(area===6&&z===-5&&y< -18.3&&x>12.2)return 2
  if(area===5&&z===8&&y>=-10)return 1
  return area===3&&y>=-10&&x<=10.77&&z<=.68?0:-1
 }
 function wall(a,b){
  if(Math.abs(a.z-b.z)>2.35)return true
  const za=zone(a.x,a.y,a.z),zb=zone(b.x,b.y,b.z)
  if(za!==zb&&(za>=10||zb>=10))return true
  if((a.y< -38)!==(b.y< -38)&&Math.abs(a.x+(b.x-a.x)*(-38-a.y)/(b.y-a.y))>1.56)return true
  if(a.z<0&&b.z<0&&(a.x>11.5)!==(b.x>11.5)){
   return Math.abs(a.y+(b.y-a.y)*(11.5-a.x)/(b.x-a.x)+30)>1.8
  }
  const A=washroom(a.x,a.y,a.z),B=washroom(b.x,b.y,b.z)
  if(A||B){
   const ia=stall(a),ib=stall(b)
   if(ia!==ib&&((ia>=0&&travel[ia]<.7)||(ib>=0&&travel[ib]<.7)))return true
   if(A!==B){
    const r=A||B
    if(a.y===b.y||Math.abs(a.x+(b.x-a.x)*(r.y-a.y)/(b.y-a.y)-r.entry)>1.03)return true
   }
   return Math.abs(a.z-b.z)>2.35
  }
  return false
 }
 function blend(x,y,z){
  if(z>=8&&y<=-10&&zone(x,y,z)===12)return 1
  if(y>=12){const f=Math.max(0,Math.min(1,z/8));return f*f*(3-2*f)}
  if(z>=8&&y>=-10||z===8&&washroom(x,y,z))return 1
  if(z<=0||y>=-10)return 0
  // The landing holds an even mix. Use horizontal progress between risers.
  if(y<=-17.2)return .5
  const t=x<0 ? .5+(y+17.2)/14.4 : (-10-y)/14.4
  return t*t*(3-2*t)
 }
 const hallAt=p=>p.z===-5&&p.x>11.5?2:blend(p.x,p.y,p.z)>=.5?1:0
 function acoustics(x,y,z){
  const indoor=hush(x,y,z)
  if(indoor)return indoor
  if(z<0){
   if(y< -38)return [190+220*Math.exp((y+38)/2),.14]
   if(x>11.5){
    const t=Math.min(1,Math.max(0,(x-11.5)*.51))
    return [1500+15500*t,.23+.39*t]
   }
   return [14500*Math.pow(.045,-z/5),.57+.064*z]
  }
  const area=zone(x,y,z)
  if(area===12)return [1640,.25]
  if(area===10)return [1150,.21]
  if(area===11)return [740,.16]
  if(x>11.2)return [4600,.39]
  const q=blend(x,y,z),far=Math.min(1,Math.hypot(x,9-y)/22)
  return [(18600-10200*far)*(1-q)+14700*q,(.69-.21*far)*(1-q)+.57*q]
 }
 const barStaff=[["Glasbar",14.82,-2.14,0,3],["Glasbar",14.82,3.38,0,0],["Upstairs",5.64,-1.2,8,5],["Upstairs",5.64,2.7,8,2],["Klobar",1.56,-11.33,0,4],["Garten",17.5,-15.91,-5,3],["Eisbar",20.32,-2.25,4.45,5]]
 const guests=[]
 const add=(x,y,z,yaw,still=false)=>{
  if(ground(x,y,z)===z)guests.push([x,y,z,yaw,still])
 }
 for(let i=0;i<12;i++){
  add(2.03+.21*Math.cos(11*i),-41.75-1.12*i,-5,.43*Math.sin(6.7*i),true)
  if(i%3===1)add(-2.31,-42.1-1.12*i,-5,.52,true)
 }
 add(5,-23.3,-5,.2,true);add(6.2,-23.5,-5,-.4,true)
 for(let j=0;j<7;j++)for(let i=0;i<10;i++){
  const x=(i-4.5)*1.02+.22*Math.cos(i*13.8+j*4.6)
  const y=.38+j*1.03+Math.sin(j*3.51+8*i)*(j===0||j===3?.1:.31)
  if((i*7+j)%9&&Math.abs(x)>.56)add(x,y,0,.69*Math.sin(i+j*3)-x*.074)
 }
 for(let i=0;i<25;i++)add(-3.5+(i*3.69%6.84),-4.75+(i*4.718%10.8),8,Math.sin(i*37))
 add(12.72,-3.96,0,1.53,true)
 add(12.56,1.1,0,.24,true)
 add(12.79,2.32,0,-2.92,true)
 for(let i=0;i<14;i+=3)add(15+i*2.39%5,-28.7+i*3.47%11.2,-5,i*4.32)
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
  const z=walkers[i].flight?ground(px,py,Math.min(0,Math.max(-5,(py+10)*5/9))):-5
  return {x:px,y:py,z,yaw,walk:t<duration,
   stride:u*length*4.2}
 }
 stroll(-8.8,-25,-8.8,-8,1.19,3.7,5,null,true)
 stroll(-3,-29,14.1,-29,1.13,5,3.8)
 for(const x of annex.podiums)add(x,-.86,.54,-x*.1)
 const places={
  wooden_picnic_table:[[14,-21.7,-5,1,0],[21.1,-26.07,-5,1,0]],
  painted_wooden_bench:[[-6.34,-12.83,0,0,1]],
  sofa_02:[...couches.filter(c=>!summer.concrete.includes(c)),[-.5,-33.83,4,0,1],[9.3,-24.8,4,0,-1]],
  coffee_table_round_01:[[1.29,-33.8,4,-.9,0]],
  metal_trash_can:[[-2.81,-39.44,-5,1,0]],
  trashbag:[[-3.23,-39.36,-5,.82,.35]],
  wall_clock:[[.16,-9.64,2.71,-1.84,0]],
  hanging_industrial_lamp:[[1.1,-29.9,6.47,1,0],[1.1,-26,6.47,1,0],[13,.1,2.51,.94,0]],
  industrial_caged_sconce:[[-1.95,-38.45,-2.61,1,0],[1.95,-38.45,-2.61,1,0]],
  wine_bottles_01:[[13.88,1.7,1.17,.91,.17],[.65,-27.81,5.17,-.87,0]]
 }
 for(const list of Object.values(places))for(const p of list)if(p[2]>=4){
  p[0]=5.3-p[0];p[1]=-27.2-p[1];p[2]+=4;p[3]*=-1;p[4]*=-1
 }
 places.sofa_02.push(...annex.sofas,wcSofa)
 const props=assets=>assets.filter(a=>places[a.model]).map(a=>({...a,places:places[a.model]}))
 const lobby=(time,aspect)=>aspect<1?[-1.3,-51,-2.83,.09,-.09]:
  [-2.65+.25*Math.cos(time*.073),-57,-2.81,-.12+.008*Math.sin(time*.098),.095]
 const drinks=[
  ['Water','Sparkling mineral water','#55cfff'],
  ['Mate','Cold yerba mate','#f18543'],
  ['Pils','Pale lager','#ffcc44'],
  ['Gelato','Strawberry & vanilla','#ff9e9a'],
  ['Espresso','Double shot','#a85a30'],
  ['Mango','Mango smoothie','#ffb320']
 ]
 function serves(at,kind){
  return !!at&&Number.isInteger(kind)&&!!drinks[kind]&&(at==='Eisbar')===(kind>=3)
 }
 function barAt({x,y,z}){
  for(const [name,bx,by,bz] of barStaff){
   if(Math.abs(z-bz)>.1||name==='Eisbar'&&Math.abs(by-y)>2.17)continue
   const end=name==='Klobar'||name==='Garten'
   const depth=end?by-y:bx-x,along=Math.abs(end?bx-x:by-y)
   if(depth>.8&&depth<3.31&&along<=(end?1.5:2.86))return name
  }
  return null
 }
 // Each seat has a cushion centre, facing, and a clear point for standing up.
 const seats=[]
 function seat(name,x,y,z,yaw,height,reach,dy=0){
  if(z===4&&name!=='Glass stairs'){x=5.3-x;y=-27.2-y;z=8;yaw+=Math.PI;dy=-dy}
  const X=x+Math.sin(yaw)*reach,Y=y+Math.cos(yaw)*reach+dy
  if(ground(X,Y,z)===z)seats.push({id:seats.length,name,x,y,z,yaw,height,X,Y})
 }
 for(const s of [-1,1]){
  seat('Lounge',9.07,-24.8+s*.74,4,-Math.PI/2,.53,.88)
  seat('Klobar',-6.32,-12.83+s*.36,0,Math.PI/2,.53,.85)
 }
 for(const d of [-.73,0,.73])seat('Sofa',-.29,-33.83-d,4,Math.PI/2,.53,.71,d>0?.37:0)
 function windowSeat(d){seat('Upstairs',wcSofa[0]+.18,wcSofa[1]+d,8,Math.PI/2,.53,.88)}
 for(const d of [-.76,.76])windowSeat(d)
 for(const [x,y] of [[14,-21.7],[21.1,-26.07]])
  for(const s of [-1,1])for(const d of [-.91,0,.91])
   seat('Picnic',x+s*.82,y+d,-5,-s*Math.PI/2,.504,-.77)
 for(const [x,y] of [[26.3,-9.41],[33.7,-5.21],[33.7,-14.5],[26.3,-1.5]])
  for(let i=0;i<8;i++){
   const yaw=i*Math.PI/4
   seat('Tree',x-12.5+1.33*Math.sin(yaw),y-16+1.33*Math.cos(yaw),-5,yaw,.556,.79)
  }
 seat('Lounge',9.07,-24.8,4,-Math.PI/2,.53,.88)
 for(const [x,y,z,u,v] of couches)for(const d of [-.76,0,.76])
  seat(z<0?'Garderobe':'Main Floor',x+d*u+.18*v,y+d*v-.18*u,z,Math.atan2(v,-u),.53,.85)
 for(const d of [-.76,0,.76])
  seat('Swing',swing.x-.18,swing.y+d,0,-Math.PI/2,.53+swing.lift,1.1)
 for(const [x,y,z] of annex.sofas)for(const d of [-.76,0,.76])
  seat(z===4?'Glass stairs':'Eisbar',x+.18,y+d,z,Math.PI/2,.53,.88)
 for(let i=-2;i<=2;i++){
  const a=i*.46,{x,y,r}=summer.arc
  seat('Sunroom',x-r*Math.cos(a),y+r*Math.sin(a),summer.top,Math.PI/2+a,.53,.9)
 }
 for(const x of [3.69,4.57]){
  seat('Sunroom',x,-10.75,summer.top,Math.PI,.53,.93)
  seat('Sunroom',4.83,x-17.79,summer.top,-Math.PI/2,.53,.93)
 }
 windowSeat(0)
 function seatDistance(p,b){
  if(!b||Math.abs(p.z-b.z)>.1)return Infinity
  const d=Math.hypot(p.x-b.X,p.y-b.Y)
  return d<1.04&&Math.hypot(p.x-b.x,p.y-b.y)<1.72&&walkable(p.x,p.y,b.X,b.Y,b.z)?d:Infinity
 }
 Object.assign(ground,{cloakroom,deckHall,seats,seatDistance,spawn,wall,hallAt,wc,barAt,serves,drinks})
 return {summer,cloakroom,annex,serves,deckHall,seats,swing,seatDistance,door,wc,blend,hallAt,spawn,ground,walk,walkable,zone,stops,wall,acoustics,barAt,drinks,barStaff,guests,walkers,walkGuest,props,lobby}
})()
if(typeof module!=='undefined')module.exports=Berlin
