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
  bool outFront=P.y< -38.01||I==19||I==33;
  bool pano=P.y>=-10.12&&P.z>7.65;
  bool lower=P.z<-.37;
  float grainy=clamp(1.+(f-.5)*2.1+.36*(det-.5),.23,1.8);
  if(I==34||I==35||I==33)k=grainy;
  bool wing=P.y< -9.85&&P.y>=-17.2&&((P.z>=-.05&&P.z<3.75&&P.x> -6.75&&P.x<2.74)||(P.z>7.7&&abs(P.x-1.85)<3.8));
  bool cafe=P.x>11.4&&P.y>=-9.&&P.y<=1.2&&(P.z>4.44||P.y< -6.55);
  bool tower=P.y>12.15||(P.y>10.23&&P.z>7.72);
  bool sunroom=P.y< -9.83&&P.y> -17.48&&((P.x>=5.59&&P.x<=7.42&&P.z>=7.82)||(P.x>=-2.1&&P.x<=7.42&&P.z>=11.63));
  bool yard=P.x>11.5&&P.y< -14.9&&P.y> -33.2&&!outFront;
  if(sunroom){
   vec3 tint=sunGlass(P.yz+vec2(.24,.33)*(P.x+1.7));
   float spill=exp(-.28*max(0.,P.x+1.7));
   lit=vec3(.22,.122,.16)+tint*spill*(1.9+show.z*3.4);
   lit+=vec3(1.,.46,.21)*2.1/(.61+sq(vec2(P.x-4.1,abs(P.y+13.61)-2.87)));
   if(P.x>5.5)lit=vec3(.19,.16,.29)+amber*3.4/(.7+sq(vec2(P.x-7.12,P.z-9.83+(11.+P.y)*.68)));
   c=m.rgb*lit*k;
   if(I==2)c+=tint*spill*(.08+.27*show.z)*grainy;
   haze=vec3(.26,.08,.23)*.05*min(1.,dist*.24);
  }else if(cafe){
   vec3 cream=vec3(1.,.59,.31);
   vec3 lamp=vec3(min(abs(P.x-13.25),abs(P.x-17.92)),mod(P.y+5.32,2.)-1.,P.z-6.73);
   float pool=1./(.47+sq(lamp));
   float caseLight=2.1/(.4+sq((P-vec3(18.86,-3.42,5.86))*vec3(1.,.54,1.)));
   lit=vec3(.34,.26,.24)+cream*(2.5*pool+.9/(.8+sq(P.xz-vec2(20.8,6.1))))+vec3(.9,.76,.58)*caseLight;
   if(P.y>.35)lit+=vec3(1.,.092,.033)*1.8/(.43+sq(P.xz-vec2(16.,6.25)));
   if(P.y< -6.5)lit=vec3(.25,.2,.17)+cream*2.7/(.95+sq(vec2(P.y+8.66,P.z-1.6-.742*max(0.,P.x-13.4))));
   c=m.rgb*lit*k*(.79+.21*abs(n.y));
   if(I==39||I==6)c+=cream*.36*pow(max(0.,ray.z),8.);
   haze=cream*.017*min(1.,dist*.13);
  }else if(tower){
   float sky=1./(.64+.17*sq(vec2(P.y-16.5,0.)));
   lit=vec3(.18,.19,.28)+moon*(.31+1.6*sky)+vec3(1.,.42,.19)*2.1/(1.+sq(P.yz-vec2(16.6,5.46)));
   lit+=vec3(.05,.87,.82)*1.4/(.7+sq(P.xz-vec2(9.3,1.7)));
   c=m.rgb*k*lit;
   if(I==5||I==6)c+=vec3(.09,.18,.24)*pow(max(0.,ray.y),3.);
   haze=moon*.019*min(1.,dist*.08);
  }else if(wing){
   bool upper=P.z>3.74;
   float z=upper?P.z-8.:P.z;
   float d=-10.-P.y;
   float u=P.x+(upper?1.87:6.65);
   float along=mod(u,1.86)-.93;
   float lamp=mod(u+.735,1.86)-.93;
   float inStall=smoothstep(4.29,4.52,d);
   vec3 sky=vec3(.58,.78,1.),warm=vec3(1.,.51,.19),tube=vec3(1.,.967,.86);
   float side=upper?u:9.3-u;
   float day=3.3/(1.+sq(vec2(.72*side,d-(upper?2.16:3.37))));
   float spot=1./(.53+sq(vec3(along,d-5.67,z-3.04)));
   float glow=1./(.37+sq(vec3(.54*along,d-4.266,z-2.89)));
   float island=1./(.37+sq(vec3(max(0.,abs(P.x-3.64)-1.04),d-1.97,z-2.88)));
   float edgeLight=1./(.17+sq(vec3(lamp,d-4.14,max(0.,abs(z-1.3)-.97))));
   float ao=(.49+.51*smoothstep(.04,.53,z))*(1.-inStall*.56*smoothstep(.61,.92,abs(along)));
   lit=vec3(.29,.313,.324)+tube*spot*1.25;
   if(upper){
    lit+=warm*(glow*.96+island*.86)+vec3(.28,.31,.33);
    lit+=tube*.94/(.36+sq(vec2(min(abs(u-.4),abs(u-6.99)),z-3.17)));
   }else{
    lit+=tube*(edgeLight*.36*(1.-inStall)+.73/(.31+sq(vec2(d-.49,z-2.45))));
    lit+=warm*1.44/(.83+sq(vec3(u*.76,d-2.46,z-1.86)));
   }
   lit=(lit+sky*day*(1.-inStall)) * ao;
   c=m.rgb*lit*k;
   if(I<4)c=lit*vec3(.047,.054,.058)*(.38+.62*grainy)*(upper?1.49:.56);
   if(accent==111){
    vec2 g=abs(fract(p*vec2(.5,.8))-.5);
    float seam=1.-.41*smoothstep(.493,.5,max(g.x,g.y));
    c=lit*vec3(.166,.174,.177)*seam*(.48+.52*grainy)*(upper?1.:.089);
   }
   if(accent==106){
    float pool=exp(-2.16*sq(vec2(along,d-5.73)));
    float shadow=1.-.84*exp(-5.4*sq(vec2(along,d-6.62)));
    shadow*=.44+.56*smoothstep(.0,.44,abs(d-4.31));
    if(upper)shadow*=.19+.81*smoothstep(.04,.54,length(max(abs(vec2(P.x-3.64,d-1.97))-vec2(1.02,.58),vec2(0.))));
    if(upper)shadow*=.19+.81*smoothstep(.02,.49,length(max(abs(vec2(P.x+1.19,d-1.64))-vec2(.45,1.28),vec2(0.))));
    else shadow*=.21+.79*smoothstep(.02,.44,length(max(abs(vec2(P.x-1.56,d-1.49))-vec2(.789,1.15),vec2(0.))));
    float wet=clamp(.7+.6*(grainy-.49),.25,1.24);
    c=(lit*vec3(.046,.05,.052)*(upper?1.6:.93)+vec3(.182,.117,.072)*pool)*wet*shadow;
    // Soft reflection traced to the vertical fluorescent bank.
    if(ray.y<-.01&&d<4.2&&!upper){
     vec3 q=P+ray*((-14.14-P.y)/ray.y);
     float off=mod(q.x+7.385,1.86)-.93;
     c+=tube*.139*wet*exp(-6.*abs(off)-1.85*abs(q.z-1.29));
    }
    c+=sky*.044*day*wet*(.21+abs(ray.x));
   }
   if(accent==102||accent==103||accent==105||accent==112||accent==113||accent==116||accent==117){
    // Horizontal brushing and broad, view-dependent light streaks.
    float brush=noise(p*vec2(4.,190.))-.5;
    float finish=clamp(.96+.29*brush+.12*(det-.5)+.46*(f-.5),.55,1.24);
    float shine=.14+.86*smoothstep(-.54,.18,ray.z);
    float fres=pow(max(0.,1.-abs(dot(n,D))),3.);
    float streak=abs(ray.x+.18*along+.07*(f-.5));
    float lobe=.18*exp(-3.9*streak)+.114*exp(-17.*abs(streak-.68));
    float stripe=upper?.26*glow:.66*exp(-4.48*abs(lamp+.39*ray.x))*(1.-inStall);
    float bevel=pow(abs(dot(ray,normalize(vec3(.37,-.41,.84)))),8.);
    vec3 shineColor=(sky*(.092+.18*day)+tube*(lobe+stripe+fres*.21+bevel*.37))*shine;
    if(upper)shineColor+=warm*.16*(glow+island)*smoothstep(-.22,.39,ray.z);
    c=lit*.139+shineColor*ao;
    if(accent==113){
     float panelShade=.73+.27*smoothstep(.03,.41,min(.93-abs(along),2.52-z));
     c*=panelShade*(upper?.64:.42);
    }
    if(accent==103||accent==116){
     float band=pow(abs(sin(ray.z*5.4+ray.x*2.7+.66)),5.);
     c=(lit*.076+shineColor*(.41+3.32*band))*(accent==116?.68:1.32);
    }
    if(accent==105)c*=vec3(1.,.57,.18);
    if(accent==112)c*=.63+.26*smoothstep(.04,.11,fract(p.x*4.8));
    if(accent==117)c*=.09+.51*smoothstep(.24,.34,abs(fract(p.x*62.)-.5));
    if(accent==102){
     float occlusion=1.-.41*smoothstep(.53,.87,abs(along))*inStall;
     if(upper&&d<2.2)occlusion*=.47+.53*smoothstep(.83,1.31,z);
     c*=occlusion;
    }
    c*=finish;
   }
   if(accent==104)c=lit*vec3(.02,.024,.027)*grainy+vec3(.037*pow(abs(ray.z),4.));
   if(accent==114)c=.007*lit;
   if(accent==107)c=tube*vec3(6.,6.,6.6);
   if(accent==108){
    float rib=.82+.17*cos(p.x*207.)+.15*f;
    c=sky*1.53*rib*(.47+smoothstep(.76,3.2,z)+.2*show.z);
   }
   if(accent==109){
    vec2 mesh=vec2(p.x+z,p.x-z)*17.;
    vec2 strand=abs(fract(mesh)-.5);
    float wire=smoothstep(.359,.476,max(strand.x,strand.y));
    float fade=smoothstep(.39,1.25,max(fwidth(mesh.x),fwidth(mesh.y)));
    float core=exp(-4.7*abs(z-2.69));
    c=vec3(1.,.45,.103)*(.71+core*3.93)*(.83+.33*f)*(1.-.81*mix(wire,.32,fade));
   }
   if(accent==110||accent==115)c=vec3(5.,3.1,1.49);
   haze=(sky*.014+warm*.006)*min(1.,dist*.156);
  }else if(yard){
   vec3 sun=normalize(vec3(.51,-.32,1.));
   float sunlit=gardenSun(P,t);
   lit=vec3(.68,.75,.93)*(.92+.4*n.z)+vec3(2.8,1.91,.96)*(.22+.89*max(0.,dot(n,sun)))*sunlit;
   c=m.rgb*k*lit;
   float shade=1.;
   for(int j=0;j<2;j++){
    vec2 tree=j==0?vec2(13.8,-25.41):vec2(21.2,-21.21);
    shade*=.47+.53*smoothstep(1.19,2.38,length(P.xy-tree));
   }
   if(P.z< -4.92)c*=shade;
   if(I==35||I==33)c=m.rgb*lit*grainy;
   haze=vec3(.46,.61,.72)*.16*min(1.,dist*.053);
  }else if(outFront){
   vec3 street=vec3(P.x,P.y+20.,P.z);
   vec2 localRay=ray.xy;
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
    vec2 foot=(street.xy-vec2(-2.05,-20.02))*vec2(1.63,2.14);
    c*=1.-.91*exp(-1.66*dot(foot,foot));
   }
   haze=vec3(.058,.072,.097)*min(1.,dist*.014);
  }else if(pano){
   float phase=panoRhythm.x*.19634954;
   float kick=panoRhythm.y*pow(.5+.5*cos(panoRhythm.x*6.2831853),5.);
   float intensity=(.09+.42*panoRhythm.y+.32*kick)*(1.-.78*show.z);
   float lift=show.z;
   float pool=daylight(P,lift)*lift;
   float bounce=exp(-.16*abs(P.x+5.2));
   float facing=max(.0,dot(n,normalize(vec3(-1.,.24,.48))));
   lit=vec3(.22,.071,.089)+vec3(1.,.54,.32)*.24*bounce;
   lit+=vec3(1.,.77,.57)*(lift*1.45*bounce+pool*(1.55+5.4*facing));
   lit+=amber*12./(.74+sq((P-vec3(5.22,.75,10.32))*vec3(1.,.23,1.)));
   lit+=vec3(.78,.037,.086)*(1.+kick)*4.9/(1.+sq((P-vec3(0.,8.52,10.94))*vec3(.41,.72,1.)));
   // The mirror banks sweep in opposing pairs. Preserve the daylight cue.
   for(int i=0;i<4;i++){
    vec2 mount=vec2(i%2==0?-2.:2.,i<2?-3.86:3.86);
    float side=mount.x*mount.y>0.?1.:-1.;
    vec3 tint=mix(vec3(1.,.24,.055),vec3(.46,.13,1.),.5+.5*side*cos(phase*.5));
    vec2 axis=-mount*.113+vec2(.46*sin(phase+float(i)),side*.36*cos(phase*.5));
    float depth=max(0.,11.94-P.z);
    vec2 q=(P.xy-mount-axis*depth)/(.12+.16*depth);
    lit+=tint*intensity*3.1*exp(-dot(q,q));
    if(pass==2&&E.z>=8.&&E.y> -10.&&panoRhythm.y>.01){
     haze+=tint*intensity*.78*beam(E,D,dist,vec3(mount,11.94),vec3(axis,-1.),.068);
    }
   }
   c=m.rgb*k*lit;
   if(I==31)c=morning(E-vec3(18.2,0.,4.),D,t)*(.24+.08*lift);
   if(I==2)c+=vec3(1.,.73,.46)*pool*.49*grainy;
   if(I>=22&&I<=25){
    float side=(I==22||I==25)?1.:-1.;
    vec3 tint=mix(vec3(1.,.24,.055),vec3(.46,.13,1.),.5+.5*side*cos(phase*.5));
    c=tint*(.16+intensity*(1.3+3.*pow(abs(ray.z),5.)));
   }
   if(I==2)c+=vec3(.68,.23,.09)*pow(max(.0,-ray.x),4.)*.18*grainy;
   haze+=vec3(.12,.031,.023)*min(1.,dist*.053);
  }else if(lower||P.y< -10.){
   vec2 grid=mod(P.xy+vec2(0.,1.),6.)-3.;
   lit=vec3(.13,.11,.105)+amber*8./(1.3+sq(vec3(grid,P.z+2.)));
   if(P.y> -19.2&&abs(P.x)>7.5)lit=moon*(.26+2.4/(.7+sq(vec2(abs(P.x)-10.6,mod(P.y+1.,1.62)-.81))));
   if(P.z>=3.8&&P.y< -17.15)lit=amber*(.34+2.2/(.74+sq(vec2(P.y+19.8,P.z-5.22))));
   c=m.rgb*lit*k;
   haze=amber*.022*min(1.,dist*.06);
  }else{
   float bar=11./(1.4+sq((P-vec3(12.32,.9,2.4))*vec3(.84,.24,1.)));
   float stage=16./(2.+sq((P-vec3(0.,10.64,3.7))*vec3(.32,1.,.74)));
   float dance=1.-smoothstep(6.,10.,abs(P.x));
   float pool=P.z<6.&&dance>.0?footprint(P):0.;
   lit=vec3(.105,.077,.124)+moon*.13+ice*bar;
   lit+=fire*(stage*(.51+.27*rig.w)+.12*max(.0,n.y+.06));
   lit+=wash.rgb*dance*(.58+max(n.z,0.)*.83+pool*5.);
   lit+=vec3(.04,1.,.43)*6./(.83+sq(P-vec3(9.2,-10.,2.7)));
   lit+=moon*2./(1.+sq((P-vec3(-9.2,-10.,2.8))*vec3(.2,1.,1.)));
   float backlight=.52+.48*cos(.38*P.x-.19635*mainBeat);
   lit+=mix(ice,fire,backlight)*glassCue.y*2.75/(.91+sq(P.yz-vec2(-9.68,5.6)));
   lit*=.57+.43*max(n.z,abs(n.y));
   c=m.rgb*k*lit;
   if(I==4||I==5||I==6||I==10)c+=vec3(.13,.16,.22)*.68*pow(max(0.,ray.z),8.)+fire*.041*stage*max(0.,ray.y);
   if(I==2)c+=wash.rgb*pool*grainy*.22;
   haze=(vec3(.024,.015,.037)+wash.rgb*.075)*min(1.,dist*.06);
  }
  // Distort a single mirrored pass with world-space patches of worn, damp concrete.
  if(pass==2&&mirrorZ>=0.&&I==2&&abs(P.z-mirrorZ)<.008&&(pano||P.y> -10.)){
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
  if(I==40){
   vec3 hide=texture(leather,p*.87).rgb;
   vec3 dye=cafe||tower||wing?vec3(.032,.024,.036):P.x>8.?vec3(.39,.052,.043):vec3(.118,.066,.059);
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
  if(accent==85||accent==86){
   vec3 grain=texture(leather,p*1.27).rgb;
   float edge=pow(1.-clamp(-dot(D,n),0.,1.),3.);
   float gloss=pow(max(0.,ray.z),6.);
   c=lit*((accent==86?vec3(.135,.072,.036):vec3(.032,.023,.023))*(.37+grain.r*2.4)+.065*edge+.043*gloss);
  }
  if(accent==87)c=sunGlass(P.yz)*(.77+show.z*1.4)*(.57+.86*f);
  if(accent==88)c=vec3(1.,.37,.056)*(.61+1.91*pow(abs(P.z-2.02),3.))*(.84+.27*f);
  if(accent==89){
   float edge=pow(1.-abs(dot(n,D)),2.);
   c=mix(vec3(.22,.025,.002),vec3(2.7,.74,.061),edge*.91+.23*f);
   c+=vec3(1.,.61,.14)*pow(abs(ray.z),9.)*1.55;
  }
  if(accent==90){
   float glint=pow(.5+.5*cos((P.y+P.z*.41+ray.y*.57)*7.1),18.);
   c=vec3(.62,.54,.39)+glint*.7;opacity=.045+.16*glint+.29*pow(1.-abs(n.x*D.x),3.);
  }
  if(accent==91){
   vec2 seam=abs(fract(P.xy*vec2(4.5,.51)+vec2(0.,floor(P.x*4.5)*.37))-.5);
   c=vec3(.285,.167,.089)*lit*(.64+.47*f+.12*noise(P.xy*vec2(82.,4.)))*(.4+.6*smoothstep(.0,.026,.5-seam.x));
  }
  if(accent==92)c=vec3(.81,.52,.245)*(.84+.56*f+.052*sin(310.*P.y));
  if(accent==93){
   float glow=pow(max(0.,dot(D,normalize(vec3(.51,-.32,1.)))),11.);
   c=mix(vec3(1.09,1.03,.86),vec3(.15,.55,1.24),smoothstep(-.04,.74,D.z));
   c+=vec3(4.,2.8,1.42)*glow+.25*noise(D.xy*vec2(10.,19.)+t*.004);
  }
  if(accent>=94&&accent<=97){
   float k=float(accent-94)/3.;
   float glow=pow(max(0.,dot(D,normalize(vec3(.51,-.32,1.)))),8.);
   c=mix(vec3(.026,.054,.019),vec3(.195,.288,.052),k)*(.5+1.6*max(n.z,0.)+.47*f);
   c+=glow*vec3(.47,.35,.049)*(.29+k);
  }
  if(accent==84)c=vec3(4.,.12,.25);
  if(accent==74)c=city(E,D,t)*(.72+.38*f)+.018*lit;
  if(accent==75)c=leaded(P,f);
  if(accent==76){
   float gleam=pow(abs(dot(ray,normalize(vec3(.3,-.6,.79)))),10.);
   c=vec3(.014,.011,.016)*lit+vec3(.52,.28,.14)*gleam+moon*.29*pow(max(0.,1.+dot(n,D)),3.);
  }
  if(accent==77){
   vec2 tile=p*3.2;
   vec2 edge=abs(fract(tile)-.5);
   float joint=smoothstep(.463,.5,max(edge.x,edge.y));
   float glint=.5+.5*cos(9.*ray.x+6.*ray.y+3.*ray.z+.53*hash(floor(tile)));
   c=lit*vec3(.65,.69,.74)*(.095+.16*glint+.06*det+.06*hash(floor(tile)))*(1.-.81*joint);
  }
  if(accent>=78&&accent<=83){
   vec3 flavor=accent==78?vec3(.9,.19,.23):accent==79?vec3(.53,.73,.212):
    accent==80?vec3(.92,.64,.34):accent==81?vec3(.27,.071,.036):accent==82?vec3(1.,.37,.014):vec3(.64,.095,.34);
   c=flavor*(.39+.32*f+.13*det+.59*max(0.,dot(n,normalize(vec3(-.2,.65,.9)))));
  }
  if(pass==1&&mirrorZ==0.&&E.y<12.25)c+=fogLight(E,D,dist)*.55;
  if(pass==2){
   c=smoke(c,E,P,t,show.z);
   c+=haze;
   // Fade across the doorway in either direction, independently of the HUD zone.
   float gardenFade=smoothstep(8.5,14.5,E.x)*smoothstep(0.,2.,-E.z)
                   *smoothstep(-34.,-32.,E.y)*(1.-smoothstep(-16.,-14.,E.y));
   if(gardenFade>0.){
    float len=min(dist,11.),mist=0.,shaft=0.;
    for(int j=0;j<7;j++){
     vec3 q=E+D*(len*(float(j)+.5)/7.);
     vec2 nozzle=vec2(abs(q.x-16.94)-2.34,min(abs(q.y+29.36),abs(q.y+26.44)));
     float plume=max(0.,-q.z-.54);
     float sun=gardenSun(q,t);
     float v=textureLod(vapor,(q+vec3(t*.19,0.,t*.38))*.46,0.).x;
     // Keep spray and shafts outside even when looking back into the cloakroom.
     v*=smoothstep(11.34,12.54,q.x);
     mist+=exp(-dot(nozzle,nozzle)/(.03+.122*plume*plume))*smoothstep(.01,.21,plume)*(1.-smoothstep(2.6,4.27,plume))*(.4+sun)*v;
     shaft+=sun*v;
    }
    c+=(vec3(1.,.94,.83)*mist*.11+vec3(1.,.72,.38)*shaft*.008)*len*.49*gardenFade;
   }
   if(P.y< -6.&&P.z>2.&&P.z<7.6&&abs(P.x)<9.&&E.y> -8.){
    float washThrough=glassCue.y*exp(-.51*sq(P.yz-vec2(-9.8,5.46)))*min(1.,dist*.085);
    c+=washThrough*mix(ice,fire,.5+.5*cos(.38*P.x-.19635*mainBeat))*.13;
   }
   if(E.y< -39.){
    for(int i=0;i<2;i++){
     vec3 to=vec3(i==0?-3.64:3.64,-42.,-.47)-E;
     vec3 q=D*length(to)-to;
     c+=vec3(.75,.82,1.)*1.03/(.12+sq(q))*smoothstep(length(to)-1.,length(to),dist);
    }
   }else if(E.x> -11.15&&E.y> -10.&&E.y<12.25&&E.z>.5&&E.z<7.66&&E.x<11.3)c+=fogLight(E,D,dist)*.81;
   else if(pano&&E.z>8.&&E.y> -10.&&show.z>.001){
    float mist=0.;
    for(int j=0;j<7;j++){
     vec3 q=E+D*(dist*(float(j)+.5)/7.);
     mist+=daylight(q,show.z);
    }
    float halo=pow(max(0.,dot(D,normalize(vec3(-1.,.24,.33)))),5.);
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
 "music/muralla.mp3": "+79827982798279827982798279827882z982z982z982z982z982z982z982zct20+921+920+921+920+921+920+921992029312920292129323+323+3239329tHPPOFGHFHOHEFGGFGPOOFGHFGOHEFGFMddecddecddebcddbdeecddebddebEGFj3239313931383128312830283z182090XbcdWbccWbccebbl37982798279820cu20+921+920+921+920+921+920+9219920+921+920+921+1UcccUdccWcdcEFDk223931+9313921+9313821+931282798323931+9313931+93239312931282021GOONFGGNGNGEOFNMeeedddecedecWddjvm3mvk2lvl3mvj2lvmvlvk2tvl2lvj2lvm3mvk2tvl3uvj2tvl3lvk2tvl2tvjuEecebebdaWbebeadaVbdbebdaVbdSUJBAAAA",
 "music/velvet-37-send-me-your-love.mp3": "AAIIIAIIIBNOPPOONNMLKCKJJKKJJCJJRKKJRKKKRKSKSLTKaLTLaMTLaMTLaMULaNUMaNUUbNUUjNcU6t00qNUUrNUUrOUUqNUUqNcUqNUUqNcUytskrOVMrOUUrOUMrNUUrOUUzNUUrNUU7m0krOtVrOsUrOsVzl00qNsVrNsUrNsVzu0srOtVrOtVrOsV7u1k7t0krfuere1lTNMMBAKNLNFNLBNNLNNMBANELNNONNOFLNNMKDLNLOFNLDNNMONMKCNNLONONNNO1n2tqt827312z12u7v+9699lz3+21v2uzn1tyt0u031mz1+28++t699973+u1vuvrn91y11usfuuzm22zv+tq2+98/+2tnunsn21z292sn2u022u832+7u2983+3tnv31n2n13+u1n2u1v2mtv2u1v2m132u0nue1v2u1vu21391tn2u93+ut3+u12+2ufff3n3u1nuu1vuu0fu2tfuetn2etfuetfum1v+2tv2u1v2utfu213++tn2+9/+2tnueLNNMBALNLOFNcNWOMNNEBBNELNPPPPPPPPONEDDNENFNEDFFEFFEDDFFEFFFFFFG0u1lse1tsftlse11smtd0m1l0m1l0u1l021lse1d0291zu1l7988790t7919rm1l799srOVVrOdVrOdV7110rOdUrOdVrOdV7t1srOdVrOdUrOdVzu00rOdUrOeXnPfXePVNTOVMTPVMTONMLONMLONNLOFEDGFEBAAAAAAAAAAAAAAA",
 "music/velvet-37-garden-wall.mp3": "zurOqusOqurOqusOturOqusOqurOqusOqurOqusOqurOqusOqurOqusOqurOqusP6+z+6281y+7l790269z26281q2zm62016271y28u897m79096272y+8ty9zu6201yu62q2yu62q2yu62nGEDFFEDEKSSqEGt7/9t69z25311y271y/9u69y1631vp25v6/1269z9539ty96t5/1261y9p31ly9ze53136271y/9l69z15312y261y31e72z3z391z+7t6/1u7+z1y392y+7ty31uy201r3927+0t6/127281y/9u7+01yv12y28tr31u03s2zv12tv0vfGEDFFEDDKSSsFHs7+725969x27t597u59z16171p2yl69yu61z1x272097l59z15171x261x1ym51y1jurOqusOqurOqusOqurOqusOqurOqusOpurOpurOpurOpurVpurOpurNpurOpuqVAAAAAAAAA",
 "music/velvet-37-soul-searching.mp3": "8m2m1t108l2m1t108l2l1t108l2l1t108l2l1t108l2l1t108l2m1u1t8m2m2u1t9m2m2u2s9m2l2u209m2m2u219m2m2u209m2m2u109m2m2u108l2m1t108l2l1t108l2m1t108l2m1t108m2m1u118m2m2u218m2m2u218m2m2v218n2m2v218n2m2v21FFFDFFFDFFFDFFEDFFEDFFEDFFEDFEEDEEECEDDCDDDCDDCCCCCCCCCBCCBBBBBBJKJJJKKKKKKKKLKKKLLLKLLLLMMMLMMMLNMMMNNMMNNMMNNNMOOPNOPPPPPPPPPP9m2m2u119m2m2u2t8m2m2u219m2m2u1t9n3m2u2t8m2m2u218m3n2u1t9m2m2v239m2m2u218m3n2u2t9m2m2u119m2m2u2t9m2m2u218n3n2u219m2m2u2u+n3n3v3v/n3n3v3u9m3n2u2t9m2m2u1t8m2m2u1t8m2m1t108l2m1t108l2l1t108l2m1t10BAAAAAAAAAAA",
 "music/velvet-37-2253.mp3": "AAAAAABJdUKMUKBLPUTXNNLCaSKWWLBDbcdNNMKB9Wzu9Ozt7X2m9ezk+Pzm9Ozs9X1u9X1kVPzs8W1t9X0l8X0k8Wzt8P2l9ezu9O0k9f0s7Wzs/X1t6Xzk9czu9Ozl9X1u9Pzk/P1t8Wzs+X2u9W0l9X1l9ezs+X2m3P1m0O0kzNzk6Wzk6dyk6Nys6Oys6Wys6VzsSWys6V6s7Vzs7Wzk7Vyt8P2l9ezm9W0k9X0s7Wys/f1s6Wzk9Xzt8Ozl9XVX8WzkXMMNNMMLceeWVbUMVVMMOMMceVPWdVVN1Ptt8Ott7W0s8Wzl8Ost7O0s8Wzs7Wsl6Uzs8Ozl7d0l8O0k+Wzm+P2t9X1t9e0l+X0t8O0t+V++2NNP7X1l9Ozt9X2u8W0m+Psu8Wtt9X1t9Xsl2Ott8Ptl+Xun1PumVVNNNLDMNUcULMMCTLKLTKEDSTTKMLKDDBCBBBBAAAAAAAAA"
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
 float z=p.z-(p.z>=8.?8.:0.);
 vec3 q=p*vec3(.058,.046,.092)+time*vec3(.009,-.003,.002);
 float a=textureLod(vapor,q*.32,0.).r;
 float b=textureLod(vapor,q*.83+vec3(0.,a*.037,time*.004),0.).r;
 float h=z-2.35+1.6*(a-.5);
 return smoothstep(.25,.78,.68*a+.32*b)/(1.+.39*h*h);
}
vec3 smoke(vec3 color,vec3 e,vec3 p,float time,float light){
 bool upper=e.z>=8.;
 if(e.y>12.25||e.y< -10.||e.x>11.4||e.z<(upper?8.:.1))return color;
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
 {"name": "Muralla (Original Mix)", "artist": "rozzo", "bpm": 124.99, "file": "music/muralla.mp3", "offset": 0.065, "duration": 246.92483, "lightCues": [192, 320]},
 {"name": "Send Me Your Love", "artist": "Velvet 37", "bpm": 144, "file": "music/velvet-37-send-me-your-love.mp3", "offset": 0, "duration": 320, "lightCues": [272, 592]},
 {"name": "Garden Wall", "artist": "Velvet 37", "bpm": 138, "file": "music/velvet-37-garden-wall.mp3", "offset": 1.73913, "duration": 213.913125, "lightCues": [160, 352]},
 {"name": "Soul Searching", "artist": "Velvet 37", "bpm": 128, "file": "music/velvet-37-soul-searching.mp3", "offset": 1.875, "duration": 247.5, "lightCues": [64, 320]},
 {"name": "2253", "artist": "Velvet 37", "bpm": 124, "file": "music/velvet-37-2253.mp3", "offset": 0, "duration": 228.387125, "lightCues": [40, 296]}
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
 const near=p=>!!p&&p.z===.68&&Math.abs(p.x)<2.78&&p.y>=10.03&&p.y<=11
 const waitingSpots=Array.from({length:limit-1},(_,index)=>{
  const side=index%2?1:-1,back=index<8
  const offset=back?.82+.60*Math.floor(index/2):1.22+.69*Math.floor((index-8)/2)
  return {x:side*offset,y:back?10.79:10.16,z:.68,yaw:Math.PI+side*.49,dance:0}
 })
 const panorama=Object.freeze({x:0,y:8.96,z:8,yaw:Math.PI,dance:0})
 const garden=Object.freeze({x:16.94,y:-31.49,z:-5,yaw:0,dance:0})
 const consoles=[
  {name:'Main Floor',artist:'Sigma Lib',bpm:140,booth,near,waitingSpots},
  {name:'Upstairs',artist:'rozzo',bpm:126,booth:panorama,
   near:p=>!!p&&p.z===8&&Math.abs(p.x-panorama.x)<3.05&&p.y>=8.62&&p.y<=9.6,
   waitingSpots:waitingSpots.map((_,i)=>{
    const side=i%2?1:-1
    const dist=i<8?.77+.62*Math.floor(i/2):1.09+.62*Math.floor((i-8)/2)
    return {...panorama,x:panorama.x+side*dist,y:i<8?9.47:8.79,yaw:Math.PI+side*.49}
   })},
  {name:'Garten',artist:'Velvet 37',bpm:132,booth:garden,
   near:p=>!!p&&p.z===-5&&Math.abs(p.x-garden.x)<2.33&&p.y>=-32.32&&p.y<=-31.25,
   waitingSpots:waitingSpots.map((_,i)=>({
    ...garden,x:garden.x+(i%2?1:-1)*(.59+.49*Math.floor((i%8)/2)),y:i<8?-32.1:-31.45
   }))}
 ]
 function position(d,t){
  const p=d.pos+(d.on?Math.max(0,t-d.at)*.001*d.rate:0)
  return d.loop&&p>=d.loop.end?d.loop.start+(p-d.loop.start)%(d.loop.end-d.loop.start):p
 }
 const deck=(track,on,at)=>({track,on,at,pos:0,rate:1,gain:.85,bass:0,mid:0,high:0,filter:0,loop:null,pads:[null,null,null,null]})
 // Each listener advances the same bar grid using the host clock. No per-frame packets.
 function automate(stage,hall,tracks,time,resume=false){
  const {artist,bpm}=consoles[hall]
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
  const stages=Array.from({length:dual?consoles.length:1},(_,i)=>({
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
   const p={id,name:same?nick+' · '+id:nick,style:Number.isInteger(profile?.style)?clamp(profile.style,0,6):0,spot,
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
   if(m.t==='coat'&&ground.cloakroom){
    if(ground.cloakroom(p)&&p.seat==null&&role(id)<0){
     p.ticket=p.ticket?null:101+p.spot
     changed=true;tick()
    }
    return
   }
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
   if(m.t==='refill'&&wc){
    const tap=wc.tapAt(p)
    if(!tap||stages.some(s=>s.dj===id)||t-(link.lastSip??-Infinity)<650)return
    p.cup={kind:0,left:3}
    p.refill={tap:tap.id,at:t}
    changed=true;tick();return
   }
   if(ground.barAt&&(m.t==='order'||m.t==='sip')){
    if(m.t==='order'){
     if(p.cup||!ground.serves(ground.barAt(p),m.kind)){
      link.send({t:'blocked',message:'Order at the counter with an empty hand.'});return
     }
     delete p.refill
     if(m.kind===0)p.waterCup=true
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
  // Only the local session may attach the host's address and update their profile.
  function publishHost(address,profile){
   const host=people.get(1)
   host.name=clean(profile.name,18)||'Host'
   if(Number.isInteger(profile.style))host.style=clamp(profile.style,0,6)
   links.get(1).address=address
   snapshot()
  }
  return {join,recv,leave,tick,publishHost,size:()=>people.size}
 }
 // Enter immediately with a local authority. An invitation adds transport to
 // that same authority so the clock, decks, seats and local player never reset.
 function connect({room,profile,event}){
  const hub=room===undefined?authority(Tracks,Berlin.ground):null
  let peer,conn,id,delta=0,best=Infinity,done=false,ready=false,interval,deadline,retry,last=now()
  let publishing=false
  const transfers=new Set()
  const download=!hub&&ClubLibrary.receiver(send,song=>tell('library',{song}))
  const tell=(type,data={})=>{if(!done)event({t:type,...data})}
  function stop(){
   if(done)return
   done=true;clearTimeout(deadline);clearTimeout(retry);clearInterval(interval)
   try{conn?.close();peer?.destroy()}catch{}
  }
  function fail(message){
   if(done)return
   if(hub){
    if(!publishing)return
    publishing=false;clearTimeout(deadline);deadline=null
    const old=peer;peer=null
    try{old?.destroy()}catch{}
    tell('inviteError',{message})
   }else{stop();event({t:'error',message})}
  }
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
   if(m.t==='welcome'){id=m.id;delta=m.now-last}
   if(m.t==='state'&&id&&!ready){
    ready=true;clearTimeout(deadline)
    tell('joined',{id,room})
   }
   if(ready)event(m)
  }
  function host(c){
   if(done||!ready){c.close();return}
   if(hub.size()>=limit){c.on('open',()=>c.send({t:'error',message:'Room full. Limit 15 people'}));return}
   let guest=null
   const write=packet=>{if(c.open)c.send(packet)}
   const transfer=ClubLibrary.sender(write)
   const timer=setTimeout(()=>{if(!guest)c.close()},10000)
   function drop(){clearTimeout(timer);transfers.delete(transfer);if(guest){hub.leave(guest);guest=null}}
   c.on('data',m=>{
    if(done)return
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
  async function dial(hostProfile){
   const key='berlin-gallery-v3-'+room
   if(done)return
   if(globalThis.loadClubNetwork){
    // A slow script load must not lock the invite button or restart a timed-out attempt.
    const timer=deadline=setTimeout(()=>fail('Loading multiplayer timed out. Please try again.'),20000)
    try{await globalThis.loadClubNetwork()}
    catch{
     if(timer===deadline)fail('Could not load multiplayer. Check your connection and try again.')
     return
    }
    if(done||timer!==deadline)return
    clearTimeout(timer)
   }
   try{
    if(!globalThis.Peer||!globalThis.RTCPeerConnection){fail('This browser does not support WebRTC. Try Chrome or Safari.');return}
    const current=peer=new Peer(hub?key:undefined,{debug:0,secure:true})
    deadline=setTimeout(()=>fail('Connection failed. Check your code and network or try another browser.'),20500)
    if(hub)peer.on('connection',c=>current===peer?host(c):c.close())
    peer.on('open',()=>{
     if(done||current!==peer)return
     clearTimeout(retry)
     if(ready){tell('signal',{online:true});return}
     if(conn)return
     if(hub){
      ready=true;publishing=false;clearTimeout(deadline)
      interval=setInterval(hub.tick,80)
      tell('hosting',{room})
      hub.publishHost(peer.id,hostProfile)
     }else{
      last=now()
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
     if(hub&&ready&&current===peer){
      tell('signal',{online:false})
      const reconnect=()=>{if(done||!peer.disconnected)return
       try{peer.reconnect()}catch{}
       retry=setTimeout(reconnect,5500)}
      retry=setTimeout(reconnect,2000)
     }
    })
    peer.on('error',e=>{
     if(done||ready||current!==peer)return
     fail(e.type==='peer-unavailable'?'Room not found. Check the code and ask the host to keep the tab open.':
      e.type==='unavailable-id'?'Code already in use. Try inviting again.':'Cannot reach PeerJS. Try again or switch networks.')
    })
   }catch{fail('Connection failed. Refresh the page.')}
  }
  queueMicrotask(()=>{
   if(done)return
   if(!hub){dial();return}
   hub.join(profile,m=>{
    if(done)return
    if(m.t==='welcome'){
     id=m.id
     tell('joined',{id,solo:true})
    }else event(m)
   })
  })
  function invite(hostProfile){
   if(!hub||!id||done||ready||publishing)return
   publishing=true
   room=code()
   dial(hostProfile)
  }
  function add(name,bpm,bytes){
   if(!hub||done||!id)return
   ClubLibrary.add(name,bpm,bytes)
   if(!ready)Tracks.at(-1).artist='My track'
   for(const transfer of transfers)transfer.more()
   tell('library',{song:Tracks.at(-1)})
  }
  return {send,stop,invite,add,peer:()=>peer,time:()=>now()+delta}
 }
 return {code,valid,limit,booth,near,consoles,position,advance,authority,connect}
})()
if(typeof module!=='undefined')module.exports=ClubRoom

;
// Speaker centres follow the front and rear stacks in berlin.py.
const stacks=[[[4.05,8.91,2.6],[-4.05,8.91,2.6],[5.42,-4.14,2],[-5.42,-4.14,2]],
 [[-4.37,8.01,9.4],[4.27,8.01,9.4]],[[14.6,-29.72,-3.6],[19.28,-29.72,-3.6]]]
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
 if(hall===0&&x>11&&z>=0){
  const door=z>.1?[13.4,-7.62]:[11.23,y>1?4.5:-2.2]
  return {pan:.58*bearing(x,y,yaw,...door),gain:.9,send:.12}
 }
 const outside=hall===0&&(z< -2.5||x>11||y< -10)
 return {pan:outside?.58*bearing(x,y,yaw,y< -38?0:x>11?11.5:z<0?-9.2:9.2,y< -38?-38:x>11?-30:z<0?-19:-10):pan/total*(.42+.41*near),
  gain:.86+.31*near,send:(hall===2?.028:hall?.082:.15)*(1-.68*near)}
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
 let steam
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
 // Two dry voices per exchange, in three-second slots. Only one conversation
 // can surface above the room bed. Walking away fades both halves together.
 let bank,loading=false,nextTry=0,current=null,quietUntil=0,enabled=false
 const history=new Map(),recent=[]
 function silence(){
  if(!current)return
  for(const {src,volume} of current.parts){
   target(volume.gain,0,.035)
   src.stop(ac.currentTime+.17)
  }
  current=null
 }
 function overhear(t,x,y,z,yaw,circles){
  if(!enabled||!circles)return
  const area=Berlin.zone(x,y,z),listener={x,y,z}
  const distance=p=>Math.hypot(p.x-x,p.y-y)
  const audible=p=>Math.abs(p.z-z)<.55&&!Berlin.wall(listener,p)
  if(current){
   const {group,parts,end}=current
   if(t>=end)current=null
   else if(group.zone!==area||distance(group)>4.4||!audible(group))silence()
   else for(const {volume,pan,actor} of parts){
    const d=distance(actor)
    target(volume.gain,audible(actor)?.62*Math.min(1,Math.max(0,(4.1-d)/2.9))**1.5:0,.07)
    target(pan.pan,.85*bearing(x,y,yaw,actor.x,actor.y))
   }
   return
  }
  if(t<quietUntil)return
  let group,range=3.65
  for(const c of circles){
   if(area!==c.zone||distance(c)>range||!audible(c))continue
   const last=history.get(c)
   if(last&&t-last.time<65)continue
   group=c;range=distance(c)
  }
  if(!group)return
  if(!bank){
   if(!loading&&t>=nextTry){
    loading=true
    fetch('asides.mp3?v=269f12f3f0a4',{priority:'low'}).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
     .then(b=>{bank=b}).catch(()=>{nextTry=ac.currentTime+60}).finally(()=>{loading=false})
   }
   return
  }
  if(range>2.65)return
  const last=history.get(group)
  const line=[group.line,1,3,7,0,2,6].find(id=>id!==last?.line&&!recent.includes(id))
  recent.push(line);if(recent.length>3)recent.shift()
  history.set(group,{time:t,line})
  const reply=[2.6,2.8,2.55,2.4,2.55,1.52,2.6,2.6][line]
  const parts=group.people.slice(0,2).map((actor,k)=>{
   const src=ac.createBufferSource(),pan=ac.createStereoPanner(),volume=gain()
   src.buffer=bank
   src.connect(pan).connect(volume).connect(ambience)
   src.start(t+.08+k*reply,line*6+k*3,2.95)
   return {src,pan,volume,actor}
  })
  current={parts,group,end:t+reply+3.1}
  quietUntil=t+10
 }
 function update(x,y,z,yaw,walking,circles){
  start()
  const t=ac.currentTime
  if(t-last<.03)return
  last=t
  overhear(t,x,y,z,yaw,circles)
  if(previous&&previous[0]===x&&previous[1]===y&&previous[2]===z&&previous[3]===yaw&&t<nextGlass){if(!walking)steps=0;return}
  rigs.forEach(({balance,level,send},i)=>{
   const field=speakerField(i,x,y,z,yaw)
   target(balance.pan,field.pan)
   target(level.gain,field.gain)
   target(send.gain,field.send)
  })
  const zone=Berlin.zone(x,y,z),wc=zone>=7&&zone<=8,outdoor=zone===0||zone===6
  let nearest=Infinity,bar
  for(const [,px,py,pz] of Berlin.barStaff){
   const d=Math.hypot(px-x,py-y,3*(pz-z))
   if(d<nearest){nearest=d;bar=[px,py]}
  }
  const desk=bearing(x,y,yaw,...bar)
  target(voices.gain,zone===11||zone===12?.027:wc?.043:outdoor?.115:.076+.156/(1+(nearest/4)**2),.32)
  target(hush.frequency,wc?680:outdoor?1740:2350,.22)
  target(talk.pan,desk*.48/(1+(nearest/5)**2))
  target(air.gain,outdoor?.078:.006,.5)
  if(wc||nearest>=4.2)nextGlass=t+1
  else if(t>nextGlass){
   if(zone===10){
    steam??=buffer(1.7,t=>noise()*.13*Math.min(1,t*6,(1.7-t)*4)*(.78+.18*Math.sin(t*35)))
    play(steam,ambience,bearing(x,y,yaw,19.1,-.6),.16/(1+.35*nearest))
    play(glass,ambience,desk,.066/(1+.19*nearest),1.69)
   }else play(glass,ambience,desk,.092/(1+.24*nearest),.75+Math.random()*.55)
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
   if(z> -5&&z<0||z>0&&z<8&&z!==4.45&&z!==4||z>8&&z<11.65)play(metal,ambience,side*.16,.096,rate)
  }
 }
 function stop(){
  silence();playing=false
  for(const src of loops.splice(0))src.stop(ac.currentTime+.25)
 }
 return {update,stop,volume(value){enabled=value>0;if(!enabled)silence();target(ambience.gain,value,.055)},reset(){silence();quietUntil=0;previous=null;steps=0;nextGlass=ac.currentTime+1}}
}

;
// Mix the two decks locally. Transport changes use the host's monotonic clock.
function clubAudio(report){
 let space,visiting=false
 let ac,master,filter,bus,travel,indoor,active=false,muted=false,when,where=[0,-10],lastCheck=0
 const dual=typeof Berlin!=='undefined'
 const cache=new Map(),chains=[],mixes=[],outputs=[]
 let focus=0,previousBlend=0,gardenReady=false
 let duck=1
 function open(){
  if(!ac){
   ac=new AudioContext()
   master=ac.createGain();master.gain.value=0
   filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=-1
   bus=ac.createDynamicsCompressor();bus.threshold.value=-7;bus.ratio.value=5
   filter.connect(master).connect(bus).connect(ac.destination)
   for(let h=0;h<(dual?3:1);h++){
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
    control.offset.value=1;travel.connect(split)
    // Crossfade the stereo indoor pair against the outdoor bus.
    indoor=ac.createGain()
    indoor.gain.value=1
    split.connect(outputs[0].gain,0)
    split.connect(outputs[1].gain,1)
    control.connect(indoor).connect(travel)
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
  if(!active||!ac||!mix||hall===2&&!gardenReady)return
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
   // Leave garden tracks unloaded until the listener approaches the gate.
   if(!gardenReady&&z===-5&&x>6.5&&y> -33&&y< -15){
    gardenReady=true
    apply(mixes[2],2)
   }
   const outside=z===-5?Math.min(1,Math.max(0,(x-10.6)/1.8)):0
   indoor.gain.setTargetAtTime(Math.cos(outside*Math.PI/2),ac.currentTime,.13)
   outputs[2].gain.setTargetAtTime(Math.sin(outside*Math.PI/2),ac.currentTime,.13)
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
 return {open,listen(x,y,z,yaw,walk,circles){if(active&&visiting)space?.update(x,y,z,yaw,walk,circles)},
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
  stop(){space?.stop();visiting=false;active=false;gardenReady=false;mixes.length=0;for(const entry of cache.values())entry.abort.abort();cache.clear();focus=0;distance(0,-10,0);for(const c of chains)shut(c,ac.currentTime)}}
}

;
// Pose in metres, +Y forward and +Z up. 15 baked joints and two runtime clavicles drive the wardrobe.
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
  const cheer=(h.cheer||0)*(.72+.28*sin(h.id*31)),watch=h.watching?1:0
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
  const z=.931-.04*walk+.031*walk*cw*cw-dance*(.028+(.046+.039*cheer)*down)-.036*shuffle-.025*dj+rest*.003*breath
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
  const lean=-.19*watch-.12*sit-.105*serve-.016-.096*walk-.37*dj-.12*groove-.067*side-.105*shuffle+.117*wave*sin(t+.7)-.039*down*dance+.021*rest*breath
  const rock=.117*side*v+.08*groove*u+.122*wave*sin(t-.7)+.043*hands*u-.045*walk*cw+.037*dj*sin(t*.5)
  const twist=.17*gesture+.15*wipe-.19*groove*v-.13*hands*v-.22*side*v-.17*shuffle*v+.213*wave*u-.154*walk*sw+.107*dj*sin(t*.5)
  const torso=angles(lean,rock,twist)
  const spine=plus(hip,rotate(pelvis,[0,0,.2]))
  const top=(x,z)=>plus(spine,rotate(torso,[x,0,z-1.14]))
  joint(1,torso,spine,[0,0,1.14])
  const head=angles(-.31*watch+.108*chat*sin(time*5)-.15*serve+.41*lean-.11*down*dance-.222*dj+.041*breath,.53*rock-.056*v*dance,.46*twist+.145*sin(.5*t+phase)*dance+.105*rest*sin(time*.95+h.id))
  joint(2,head,plus(top(0,1.495),rotate(torso,[0,.01,0])),[0,.01,1.495])
  for(const s of [-1,1]){
   const j=s<0?3:9,x=.2*s
   const bounce=(.5+.5*u*s)
   const alt=sin(t+s*1.56)
   const raise=max(cheer*(s*phase>0?1:.53)*(1-wave),hands*(.91+.09*s*u)+groove*max(0,s*phase)*.93*max(0,sin(.25*t))**2)
   const fan=wave*(.51+.49*sin(t+s*.88))
   const serving=h.staff ? (s===(h.id%2?1:-1)?serve:1-serve)*.63+.37 : 0
   const signal=s===1?h.signal||0:0
   const talk=s===(h.id%2?1:-1)?gesture:0
   const upper=.39*watch+.38*sit+(h.server!=null?.6:.93)*signal+.52*talk+1.13*serving+(-.073*rest+.465*walk*sw*s+.18*dance+(1.43+1.7*(1-height))*dj+.193*groove*s*v+.19*shuffle*s*u-.24*raise)
   const spread=.145+.042*rest+.031*walk+.11*dj+.26*dance+.162*side*s*u+.32*groove*bounce+1.86*raise+1.89*fan
   const turn=.29*wipe+s*(.17*dance+.125*walk+.01*dj-.41*raise-.26*fan)
   const carry=(h.cup||h.puff!=null)&&s===1&&!h.dj
   const sip=h.puff??(h.sip||0),reach=h.reach||0
   // Work in world-height units so staff of different heights can share
   // the counter. Keep the elbow just above the lip, then aim the wrist.
   const work=h.worktop
   const pitch=work?1.09+.26*serving:0
   const liftCup=carry&&h.server!=null?.24*(1-reach):0
   const R=work?angles(pitch,-s*.18,turn):combine(torso,carry?angles(.32+liftCup+.07*sw*walk+.26*sip+.8*reach,-.21+.32*sip+.33*reach,.1):angles(upper,-s*spread,turn))
   // Lift each socket with abduction. The cloth near the armpit follows
   // the clavicle before it follows the full rotation of the upper arm.
   const shrug=carry?0:min(1,max(0,(spread-.4)/1.7))
   const collar=combine(torso,angles(0,-s*0.2*shrug))
   const socket=.16*s,level=1.455
   joint(s<0?15:16,collar,top(s*(.055-.022*shrug),level+.074*shrug),[.055*s,0,level])
   const shoulder=top(socket,level+.056*shrug)
   joint(j,R,shoulder,[socket,0,level])
   const elbow=plus(shoulder,rotate(R,[x-socket,0,1.118-level]))
   const flex=.58*watch+.84*sit+1.58*signal+(h.server!=null?.99*sin(PI*signal):0)+1.13*talk+(h.staff?1.18-.32*serving:.24)*rest+.423*walk+(1.113+.09*sin(.5*t+s))*dj+groove*(1.15+.41*s*u)+side*(1.47+.4*s*v)+shuffle*(1.04+.39*s*v)+.225*hands+.24*wave
   const lateral=1.16*raise+.46*fan+wave*.51*sin(t+s*.88-.7)
   const wristZ=work?(work+.118+.038*(1-serving))/height:0
   const fore=work?Math.acos(min(1,max(-1,(elbow[2]-wristZ)/.26))):0
   const lower=work?angles(fore,0,turn+.11*s):combine(R,carry?angles(1.38+1.02*sip-.67*reach,0,.18+.21*sip):angles(flex*(1-.65*cheer),-s*lateral,s*(.42*groove+.36*side+.06*dj+.11*rest+.18*shuffle)))
   joint(j+1,lower,elbow,[x,0,1.118])
   const wrist=plus(elbow,rotate(lower,[0,0,-.26]))
   const hand=work?angles(1.43+.06*wipe,0,turn+.11*s):carry?lower:combine(lower,angles(-.12*rest-.067*walk-.38*dj+.232*dance*sin(t+s*.87),s*(.22*dance*sin(beat)-.056*rest),s*(.16+.58*dj+.36*wave*alt)))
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
 // Remap the torso/arm seam once per mesh, keeping two influences per vertex.
 function shoulders(vertices){
  for(let k=13;k<vertices.length;k+=16){
   const a=vertices[k],b=vertices[k+1]
   if(a!==1&&b!==1)continue
   const arm=a===1?b:a
   if(arm!==3&&arm!==9)continue
   const clavicle=arm===3?15:16
   const weight=(a===1?vertices[k+2]:255-vertices[k+2])/255
   const t=2*min(1,max(0,(weight-.08)/.9))
   vertices[k]=t<1?1:clavicle
   vertices[k+1]=t<1?clavicle:arm
   vertices[k+2]=Math.round(255*(t<1?t:t-1))
  }
  return vertices
 }
 // Some oversized tops were scanned with the sleeve welded to the side.
 // Insert a fold along each shared edge so lifting an arm unfolds the cloth
 // through the armpit instead of stretching a triangle from elbow to waist.
 function foldSleeves(vertices,indices,near){
  const view=new DataView(vertices.buffer,vertices.byteOffset,vertices.length)
  const arm=i=>{const b=vertices[16*i+13];return b>=3&&b<=5||b>=9&&b<=11}
  const low=i=>view.getInt16(16*i+4,true)<1.29*8192
  const extra=[],faces=[],edges=new Map()
  function fold(a,b){
   const key=min(a,b)*65536+max(a,b)
   if(edges.has(key))return edges.get(key)
   const id=(vertices.length+extra.length)/16
   edges.set(key,id)
   const row=Uint8Array.from(vertices.subarray(a*16,a*16+16)),v=new DataView(row.buffer)
   const avg=k=>(view.getInt16(a*16+k,true)+view.getInt16(b*16+k,true))/2
   v.setInt16(0,Math.sign(avg(0))*.155*8192,true)
   v.setInt16(2,avg(2),true)
   v.setInt16(4,1.34*8192,true)
   if(near){
    const uv=(i,k)=>vertices[i*16+9+k]+256*((vertices[i*16+11]>>(4*k))&15)
    const u=(uv(a,0)+uv(b,0))>>1,t=(uv(a,1)+uv(b,1))>>1
    row.set([u,t,(u>>8)+16*(t>>8)],9)
   }else for(let k=9;k<=11;k++)row[k]=(row[k]+vertices[b*16+k])/2
   row.set([1,1,0],13)
   extra.push(...row)
   return id
  }
  for(let k=0;k<indices.length;k+=3){
   let a=indices[k],b=indices[k+1],c=indices[k+2]
   if(arm(a)===arm(b)&&arm(b)===arm(c)){faces.push(a,b,c);continue}
   if(arm(a)===arm(b))[a,b,c]=[c,a,b]
   else if(arm(a)===arm(c))[a,b,c]=[b,c,a]
   const ab=low(a)||low(b),ac=low(a)||low(c)
   const p=ab?fold(a,b):b,q=ac?fold(a,c):c
   faces.push(a,p,q)
   if(ab)faces.push(p,b,c)
   if(ac)faces.push(p,c,q)
  }
  for(let i=0;i<vertices.length/16;i++){
   const j=vertices[16*i+14]
   if(low(i)&&arm(i)!==(j>=3&&j<=5||j>=9&&j<=11))vertices[16*i+15]=0
  }
  const combined=new Uint8Array(vertices.length+extra.length)
  combined.set(vertices);combined.set(extra,vertices.length)
  return [combined,new Uint16Array(faces)]
 }
 function prepareMesh(k,source,indices){
  const vertices=Uint8Array.from(source)
  // DJ, female DJ, Baggy and Jungle have joined sleeves in both LODs.
  const [points,faces]=[0,1,4,6].includes(k>>1)
   ?foldSleeves(vertices,indices,k%2===0):[vertices,indices]
  return [shoulders(points),faces]
 }
 return {pose,mode,weights,prepareMesh,count:17}
})()
if(typeof module!=='undefined')module.exports=ClubRig

;
function mirrorPlane(x,y,z){
 if(y> -10&&z>8.1)return 8
 if(y<=-10)return -1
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
 uniform mat4 bones[${ClubRig.count}];
 uniform int pass;
 uniform float tint;
 uniform highp int outfit;
 out vec3 P,N,rest;
 uniform highp int look;
 out vec2 texcoord;
 flat out int kind;
 `+project+`
 void main(){
  int i=int(skinInfo.y),j=int(skinInfo.z);
  float w=skinInfo.w/255.;
  mat4 tr=bones[i]*(1.-w)+bones[j]*w;
  rest=point/8192.;
  if(outfit>0&&rest.z<.24&&(skinInfo.x==0.||skinInfo.x==5.)){
   float boot=1.-smoothstep(.12,.24,rest.z);
   rest.x+=boot*.14*(rest.x-sign(rest.x)*.098);
   rest.y*=1.+.14*boot;
  }
  P=(tr*vec4(rest,1.)).xyz;
  N=mat3(tr)*norm;
  kind=int(skinInfo.x);
  // Both detail levels use the same pair of packed 12-bit UVs.
  ivec3 packedUV=ivec3(round(dye*255.));
  vec2 uv=vec2(packedUV.xy+256*ivec2(packedUV.z&15,packedUV.z>>4))/4095.;
  texcoord=(vec2(look%4,look/4)+clamp(uv,.001,.999))/vec2(4.,2.);
  vec3 v=P;if(pass==1)v.z=2.*mirrorZ-v.z;
  gl_Position=project(v);
 }`
 const fs=`#version 300 es
 precision highp float;
 in vec3 P,N,rest;
 in vec2 texcoord;
 uniform sampler2D wardrobe;
 uniform highp int look;
 uniform highp float tint;
 flat in highp int kind;
 uniform highp int outfit;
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
  if(P.y< -38.){
   hot=vec3(.99,.52,.24);blue=vec3(.42,.56,.81);
   light=blue*(.14+.52*max(0.,n.z))+(hot+.42)*max(.0,n.y+.16)*(.31+7./(2.+abs(P.y+39.)));
  }else if(P.z<-.31&&P.x>11.5&&P.y> -33.){
   hot=vec3(1.,.73,.46);blue=vec3(.56,.71,.86);
   float shade=.68+.32*smoothstep(.18,.44,abs(fract((P.y+.32*P.z)/.344)-.5));
   light=vec3(.38,.33,.32)+hot*shade*(.31+max(.0,dot(n,normalize(vec3(.51,-.32,1.)))))+blue*cold*.54;
  }else if(P.z>11.63&&P.y< -10.){
   hot=vec3(1.,.15,.048);blue=vec3(.45,.12,1.);
   light=vec3(.28,.11,.14)+hot*stage+blue*cold;
  }else if(P.z<-.31){
   hot=vec3(1.,.22,.072);blue=vec3(.39,.29,.26);
   light=vec3(.28,.11,.08)+hot*max(.06,n.z+.21)+blue*cold;
  }else if(P.y>12.){
   hot=vec3(.11,.52,.67);blue=vec3(.59,.7,1.);
   light=vec3(.25,.25,.3)+hot*stage+blue*cold;
  }else if(P.x>11.4&&P.z>4.44){
   hot=vec3(1.,.52,.23);blue=vec3(.92,.83,.76);
   light=vec3(.39,.25,.17)+hot*stage+blue*cold;
  }else if(P.y< -10.&&P.y> -17.2&&((P.x>=-6.65&&P.x<=2.65&&P.z<3.7)||(P.z>=8.&&P.z<11.5&&P.x>=-1.87&&P.x<=5.57))){
   hot=P.z>7.?vec3(1.,.51,.21):vec3(.92,.89,.79);
   blue=vec3(.52,.67,.91);
   light=vec3(.27,.29,.315)+hot*max(.04,.32+n.z*.55)+blue*max(.0,n.x*(P.z>7.?-.72:.72));
  }else if(P.z>=8.){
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
  vec3 dye=texture(wardrobe,texcoord,-.45).rgb;
  // Continuous front patch for the smallest UV islands. Fade out at the
  // temples, hairline and jaw so the profile keeps its original material.
  if(rest.z>1.55&&rest.z<1.735&&abs(rest.x)<.083){
   vec2 patchUV=vec2(3072+256*(look%4)+128,1024+512*(look/4))
    +1000.*vec2(rest.x,1.89-rest.z);
   float depth=look==0||look==1||look==4?.086:.018;
   float mask=smoothstep(depth,depth+.045,rest.y)*(1.-smoothstep(.05,.083,abs(rest.x)))
    *smoothstep(1.55,1.59,rest.z)*(1.-smoothstep(1.708,1.735,rest.z));
   dye=mix(dye,textureLod(wardrobe,patchUV/vec2(4096.,2048.),clamp(log2(dist*.62),0.,3.)).rgb,mask);
  }
  vec3 base=dye*dye;
  // Preserve faces, exposed skin, hair and the highlights on accessories.
  bool skin=dye.r>dye.g*1.055&&dye.g>dye.b*.97&&dye.r-dye.b>.047;
  bool fabric=kind==5&&!skin&&rest.z<1.50;
  if(fabric&&tint<0.){
   float value=dot(base,vec3(.21,.72,.07));
   base=vec3(.92,.95,1.)*(-tint)*(.004+.073*value);
  }else if(fabric)base*=.54+.46*tint;
  float fold=kind==5||kind==0?.97+.03*sin(31.*rest.x+4.*sin(16.*rest.z+13.*rest.y)):1.;
  vec3 a=base*light*fold*(.58+.42*smoothstep(.04,1.02,rest.z));
  if(outfit>0&&fabric){
   float leather=.075+.12*pow(1.-abs(dot(v,n)),2.);
   if(rest.z<.23){
    float sole=1.-smoothstep(.035,.05,rest.z);
    a*=.68+.18*step(.5,fract(rest.y*42.));
    gloss=mix(leather,.015,sole);
   }else if(outfit==1)gloss=leather;
   else if(outfit==2){
    gloss=.15+.19*rim;
    a+=.13*light*pow(max(0.,dot(r,normalize(vec3(.4,.1,1.)))),28.);
   }else if(rest.z>1.02&&rest.z<1.48&&abs(rest.x)<.215){
    if(outfit==3){
     vec2 grid=vec2(rest.x+rest.z,rest.x-rest.z)*45.;
     vec2 thread=abs(fract(grid)-.5);
     float weave=1.-smoothstep(.055,.16,min(thread.x,thread.y));
     a*=mix(1.,.51+weave,1.-smoothstep(2.,5.,dist));
    }else if(outfit==4){
     float band=min(abs(abs(rest.x)-abs(rest.z-1.25)*.66),abs(rest.z-1.09));
     float strap=1.-smoothstep(.014,.019,band);
     float buckle=1.-smoothstep(.004,.008,abs(length(rest.xz-vec2(0.,1.25))-.034));
     a=mix(a,vec3(.008,.009,.012)*light,strap);
     a+=buckle*(.17+.42*light);
     gloss+=.15*strap+.46*buckle;
    }
   }
  }
  a+=shine*gloss+rim*(.25+gloss)*edge;
  if(P.z>=8.&&P.y> -10.){
   float glow=lift*exp(-.14*abs(P.x+5.2));
   a+=vec3(1.,.76,.54)*glow*(base*(.68+3.5*cold)+rim*(.14+.92*cold)+.035*min(dist,9.));
  }
  if(rest.x>.2&&abs(rest.z-.875)<.019&&P.y> -38.)a=vec3(.65,1.,.04);
  if(kind==1){a+=base*vec3(.165,.102,.056);a/=1.+.38*max(0.,max(a.r,max(a.g,a.b))-.64);}
  a+=min(dist*.047,1.)*${typeof Berlin!=='undefined'?'(P.y< -38.?vec3(.036,.043,.058):P.z>=8.?vec3(.088,.022,.018):vec3(.053,.018,.048))':'vec3(.064,.013,.081)'};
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
 if(view.getUint32(0)!==0x50483037)throw Error('Character models are damaged')
 let offset=4
 for(let k=0;k<14;k++){
  const n=view.getUint32(offset,true),count=view.getUint32(offset+4,true);offset+=8
  const vao=g.createVertexArray()
  g.bindVertexArray(vao)
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
  const source=bytes.subarray(offset,offset+n*16)
  offset+=n*16
  const [vertices,indices]=ClubRig.prepareMesh(k,source,new Uint16Array(bytes.buffer,bytes.byteOffset+offset,count))
  g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
  for(const [i,num,type,unit,pos] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,3,g.UNSIGNED_BYTE,true,9],[3,4,g.UNSIGNED_BYTE,false,12]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,num,type,unit,16,pos)
  }
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer())
  g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW)
  offset+=count*2;meshes.push({vao,count:indices.length})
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
 // A small ember at the fingers and soft puffs in the open air.
 const smoke=program(`#version 300 es
 `+project+`
 uniform vec3 palm,mouth;
 uniform vec4 phase;
 out vec4 tint;
 void main(){
  float i=float(gl_VertexID);
  vec3 p;
  float diameter;
  if(i<14.){
   p=palm+vec3(vec2(sin(phase.w),cos(phase.w))*.006*i,.002*i);
   diameter=i<12.?.011:.019;
   tint=i<12.?vec4(.8,.73,.61,1.):vec4(1.,.28,.036,.68+.32*phase.y);
  }else{
   float age=fract(phase.x*.44+i*.618);
   bool breath=i>=25.;
   p=breath?mouth:palm;
   p+=vec3(.16*age+.055*sin(i+age*7.),.06*cos(i+age*5.),age*.65);
   diameter=.065+age*.26;
   tint=vec4(.82,.86,.96,(breath?.23*phase.z:.11)*(1.-age));
  }
  gl_Position=project(p);
  gl_PointSize=clamp(.565*size.x*diameter/max(.1,gl_Position.w),1.,96.);
 }`,`#version 300 es
 precision highp float;
 in vec4 tint;out vec4 color;
 void main(){
  float d=length(gl_PointCoord-.5);
  color=vec4(tint.rgb,tint.a*(1.-smoothstep(.04,.5,d)));
 }`)
 const smokeCam=uniforms(smoke),smokeLoc=['palm','mouth','phase'].map(n=>loc(smoke,n))
 function drawSmoke(w,h){
  let ready=false
  for(const a of visible){
   const actor=a.person
   if(actor.puff==null||!(a.passes&2))continue
   if(!ready){
    ready=true
    g.useProgram(smoke);perspective(smokeCam,w,h)
    g.enable(g.BLEND);g.depthMask(false);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   }
   const point=(j,x,y,z)=>[0,1,2].map(k=>{
    const i=16*j+k,b=a.bones
    return b[i+12]+x*b[i]+y*b[i+4]+z*b[i+8]
   })
   g.uniform3f(smokeLoc[0],...point(11,.16,0,.747))
   g.uniform3f(smokeLoc[1],...point(2,0,.17,1.57))
   g.uniform4f(smokeLoc[2],actor.cycle%100,actor.puff,actor.exhale,actor.yaw)
   g.drawArrays(g.POINTS,0,42)
  }
  if(ready){g.depthMask(true);g.disable(g.BLEND)}
 }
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
 const outfitLoc=loc(p,'outfit'),lookLoc=loc(p,'look'),wardrobeLoc=loc(p,'wardrobe')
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
   // The solid slab separates both dance floors, including reflected views.
   if(berlin&&y<10&&h.y<10&&y> -10&&h.y> -10&&((z>=8&&h.z<5)||(z<7.6&&h.z>=8)))continue
   seen.add(h.id)
   const dx=h.x-x,dy=h.y-y,d=hypot(dx,dy)
   const passes=inView(h)
   if((d<.43&&Math.abs(h.z-z)<2.7)||!Number.isFinite(h.z)||!passes)continue
   let a=actors.get(h.id)
   if(!a){
    a={bones:new Float32Array(ClubRig.count*16),weights:ClubRig.weights(h)}
    actors.set(h.id,a)
   }
   const mode=ClubRig.mode(h)
   for(let j=0;j<a.weights.length;j++){
    a.weights[j]+=((j===mode?1:0)-a.weights[j])*(1-Math.exp(-dt*(mode===6?17:11)))
   }
   ClubRig.pose(h,time,a.weights,a.bones)
   a.style=h.style*2;a.detail=d<(h.npc?4.6:7)
   const shade=.5+.5*sin(h.id*16.76)
   a.tint=h.npc?.052+(berlin?.19:.843)*shade:1
   if(berlin&&h.npc&&!h.staff&&!h.dj&&Math.abs(h.id)%10<(h.homeFloor===8?7:9))
    a.tint=-(.55+.72*shade)
   a.outfit=a.tint<0?1+Math.abs(h.id*7+Math.floor(h.id/5))%4:0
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
  g.uniform1i(vaporLoc,10);g.uniform1i(wardrobeLoc,12)
  g.uniform4fv(washLoc,lighting,0,4);g.uniform4fv(rigLoc,lighting,4,4)
  g.uniform1f(liftLoc,lift);g.uniform1f(timeLoc,time);g.uniform1f(beatLoc,beat);g.uniform1i(passLoc,pass)
  for(const a of visible){
   if(!(a.passes&pass))continue
   const near=pass===2&&a.detail
   const mesh=meshes[a.style+(near?0:1)]
   g.uniform1i(lookLoc,a.style/2)
   g.uniform1i(outfitLoc,a.outfit)
   g.bindVertexArray(mesh.vao);g.uniformMatrix4fv(poseLoc,false,a.bones);g.uniform1f(tintLoc,a.tint)
   g.drawElements(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0)
  }
  g.bindVertexArray(null)
  if(pass===2)drawSmoke(w,h)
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
// Only the audible Upstairs mix drives the windows, even from another floor.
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
// Follow the low-end returns marked in each track, including manual crossfades.
function crowdCue(mix,time,tracks,position){
 let level=0
 for(const [i,d] of mix.decks.entries()){
  const song=tracks[d.track]
  if(!d.on||time<d.at||!song?.lightCues)continue
  const beat=position(d,time)*song.bpm/60
  const gain=d.gain*(i?mix.fade:1-mix.fade)*Math.min(1,10**((d.bass??0)/20))
  for(const cue of song.lightCues){
   const q=beat-cue
   level=Math.max(level,gain*Math.min(1,(q+.75)/1.5,(10-q)/6))
  }
 }
 return Math.min(1,level*1.35)
}
function ClubLive({canvas,frame}){
 const {sin,cos,PI}=Math,wall=()=>performance.now()
 const colors=['#ff552d','#4c7bff','#b774ff','#36cda4','#f1e7ce','#ff579a','#c3ee56'],styles=['Night Shift DJ','Night Shift DJ II','Raver','Raver II','Baggy','Fashion','Jungle']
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
 try{$('nick').value=localStorage.getItem('phase-nick')||'';style=+localStorage.getItem('neverbeen-nightshift-fit')||0;if(!colors[style])style=0}catch{}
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
 function menu(code=''){
  isHost=false;mode='setup'
  $('setup').hidden=false;$('lobby').classList.add('setup')
  $('enter').before($('profile'))
  $('profile').disabled=false
  $('enter').disabled=false;$('enter').textContent='Join friends'
  $('error').textContent='';$('code').value=code
 }
 $('start').onclick=()=>{
  if(session||mode!=='home')return
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  isHost=false
  session=ClubRoom.connect({profile:{name:$('nick').value.trim()||'Guest',style},event:receive})
 }
 $('join').onclick=()=>menu()
 function resetLink(){history.replaceState(null,'',location.pathname+location.search)}
 function cancel(){
  session?.stop();session=null;ClubLibrary.clear();mode='home';resetLink()
  $('lobby').classList.remove('setup');$('setup').hidden=true
 }
 $('cancel').onclick=cancel
 function parseCode(s){return s.trim().split('#room=').pop().toUpperCase().replace(/[\s-]/g,'')}
 function invited(){
  if(location.hash.startsWith('#room=')&&!active){session?.stop();session=null;menu(parseCode(location.hash))}
 }
 invited();window.addEventListener('hashchange',invited)
 function profile(fallback){
  const name=$('nick').value.trim()
  try{localStorage.setItem('phase-nick',name);localStorage.setItem('neverbeen-nightshift-fit',style)}catch{}
  return {name:name||fallback,style}
 }
 $('setup').onsubmit=e=>{
  e.preventDefault()
  if(session)return
  const room=parseCode($('code').value)
  if(!ClubRoom.valid(room)){$('error').textContent='Enter the 10-character code or paste a link.';return}
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  $('error').textContent='';$('enter').disabled=true;$('enter').textContent='Connecting…'
  $('profile').disabled=true
  session=ClubRoom.connect({room,profile:profile('Guest '+room.slice(-3)),event:receive})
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
 const streams=new Float32Array(Berlin.wc.taps.length)
 function barHUD(third){
  const cup=self.cup,hand=$('hand')
  const bar=Berlin.barAt(self)
  const refill=Berlin.wc.tapAt(self)
  const hideOrder=self.seat!=null||wall()<sipUntil||(!refill&&(!!cup||!bar))
  const label=refill?'Refill water':bar==='Eisbar'?'Order':'Order drink'
  if(!hideOrder&&$('orderLabel').textContent!==label)$('orderLabel').textContent=label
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
   if(!active||held()||wall()<sipUntil)return
   if(Berlin.wc.tapAt(self)){
    pose(true);send({t:'refill'});canvas.focus();return
   }
   if(!at||self.cup)return
   $('barTitle').textContent=at
   menuAt(at)
   panel('barMenu')
   $('barList').firstElementChild.focus()
  }
  $('closeBar').onclick=()=>{panel();canvas.focus()}
  function menuAt(at){
   $('barList').replaceChildren()
   for(const [kind,[name,note,color]] of Berlin.drinks.entries()){
    if(!Berlin.serves(at,kind))continue
    const b=document.createElement('button')
    b.dataset.kind=kind
    b.style.setProperty('--drink',color)
    b.innerHTML='<i></i><span>'+name+'<small>'+note+'</small></span><kbd>'+(kind%3+1)+'</kbd>'
    b.onclick=()=>{
     if(!active||$('barMenu').hidden||self.cup)return
     panel();canvas.focus();pose(true);send({t:'order',kind})
    }
    $('barList').append(b)
   }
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
   if(i===3||i===5||i===6){
    const status=document.createElement('span')
    status.className='setInfo';status.id=i===6?'gardenSet':i===3?'mainSet':'panoSet'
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
  const crossing=position>0&&position<1&&Berlin.zone(self.x,self.y,self.z)!==11
  const index=crossing?-1:Berlin.zone(self.x,self.y,self.z)
  if(crossing)$('where').style.setProperty('--share',Math.round(position*100)+'%')
  if(index===lastZone)return
  lastZone=index
  $('where').classList.toggle('crossing',crossing)
  $('zone').textContent=crossing?'Main Floor ⇄ Upstairs':Berlin.stops[index][0]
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
  $('share').setAttribute('aria-expanded',String(!$('inviteBox').hidden))
 }
 function consoleOpen(on){
  if(on){panel();resetInput()}
  $('mixer').hidden=!on;$('session').classList.toggle('mixing',on)
 }
 function inviting(busy,message=''){
  $('getLink').disabled=$('profile').disabled=busy
  $('getLink').textContent=busy?'Connecting…':'Get invite link'
  $('network').textContent=message
 }
 function social(room){
  solo=!room
  $('publish').hidden=!solo;$('inviteReady').hidden=solo
  $('roomID').textContent=room
  $('roomLink').value=solo?'':location.origin+location.pathname+'#room='+room
  $('invitePrivacy').textContent=isHost?'Anyone with the link can join. Keep this tab open to host.':'Anyone with the link can join. Share it only with people you know.'
  inviting(false)
  for(const name of ['who','voiceBtn','showChat'])$(name).hidden=solo
  const title=solo?'My tracks':'Room tracks'
  $('library').title=title;$('library').setAttribute('aria-label',title)
  $('songs').querySelector('b').textContent=title
  $('soloHelp').hidden=!solo;$('sharedHelp').hidden=solo
  $('addSong').textContent=solo?'Add track':'Add to room'
  $('instructions').firstElementChild.textContent=solo?'WASD · Move   G · Map':'WASD · Move   V · Voice'
  if(solo){
   $('uploadNotice').before($('profile'))
  }else{
   lastNearby=''
   voice=ClubVoice.create({session,id:myID,ac:sound.context(),ground:Berlin.ground,position:()=>self.dance?{...self,yaw:self.yaw+orbit}:self,update:voices,duck:sound.speech})
   voiceVolume()
  }
  library()
 }
 let admitted=false,admissionTimer
 function dismissEntry(){
  clearTimeout(admissionTimer)
  $('admission').hidden=true
 }
 $('skipEntry').onclick=()=>{dismissEntry();canvas.focus()}
 function admit(){
  admitted=true
  $('msg').hidden=true
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   toast('No photos · Wristband on',1800);return
  }
  $('admission').hidden=false
  admissionTimer=setTimeout(dismissEntry,3300)
 }
 $('coat').onclick=()=>{
  if(held()||!Berlin.cloakroom(self)||self.seat!=null)return
  pose(true);send({t:'coat'});canvas.focus()
 }
 function enter({room='',id,solo:local=false}){
  admitted=false;$('stub').hidden=$('coat').hidden=true;$('coat').querySelector('span').textContent='Check coat'
  autoTimer=setInterval(updateAuto,50)
  window.wfClubStart?.(local ? 'solo' : 'guest')
  active=true;mode='play';myID=id;self=guest();self.style=style;cameraFloor=0
  hall=0;stages=[];lastZone=-2;sipUntil=0
  seatView=null;lowering=0;sitPending=false;lastPose='';nextSend=0;people=[];mix=null;dj=null;queue=[];returnSpot=null;boothRequestedUntil=0
  $('lobby').hidden=true;$('session').hidden=false
  if(room)history.replaceState(null,'','#room='+room)
  $('messages').replaceChildren();$('showChat').classList.remove('unread')
  $('say').value=''
  sound.start(now,true);sound.distance(self.x,self.y,self.z);resetInput()
  social(room)
  canvas.focus()
  toast(local?'Walk straight in. Invite friends anytime from the top left.':'You’re in. Use chat or enable your mic to talk nearby.',4700)
 }
 function leave(message){
  dismissEntry()
  window.wfClubEnd?.()
  const room=$('roomID').textContent
  clearInterval(autoTimer)
  voice?.stop();voice=null
  session?.stop();session=null;active=false;solo=false;mode='home';mix=null;stages=[];hall=0;dj=null;queue=[]
  mixer.reset();sound.stop();sound.clear();ClubLibrary.clear();mixer.refresh();$('import').reset();$('fileStatus').textContent='';$('addSong').disabled=false;resetInput();panel();consoleOpen(false)
  remotes.clear();$('labels').replaceChildren();$('session').hidden=true;$('lobby').hidden=false
  $('msg').hidden=true
  $('roomLink').value='';$('roomID').textContent=''
  $('messages').replaceChildren();$('say').value=''
  if(message){menu(room);$('error').textContent=message}
  else cancel()
 }
 function peers(players){
  for(const p of players){
   if(p.id===myID){
    self.name=p.name;self.style=p.style;self.waterCup=p.waterCup
    if(self.ticket!==p.ticket){
     self.ticket=p.ticket
     $('stub').hidden=!p.ticket
     $('stub').querySelector('b').textContent=p.ticket||''
     $('coat').querySelector('span').textContent=p.ticket?'Get coat':'Check coat'
     toast(p.ticket?'Coat checked · No. '+p.ticket:'Coat returned',2200)
    }
    if(dj===myID)$('djName').textContent='DJ '+p.name
    if(p.seat!==self.seat){
     self.seat=p.seat;sitPending=false
     if(p.seat!=null){
      Object.assign(self,{x:p.x,y:p.y,yaw:p.yaw,pitch:0,dance:0,walk:false})
      // Start looking between the two pillars, even from the end cushion.
      const seat=Berlin.seats[p.seat]
      if(seat?.name==='Swing')self.yaw=Math.atan2(-seat.x,-3.4-seat.y)
      resetInput()
     }
     actions()
    }
    if((p.cup?.left!==self.cup?.left||p.cup?.kind!==self.cup?.kind)){
     const old=self.cup
     self.cup=p.cup
     if(p.cup){
      const {kind,left}=p.cup,[name,,color]=Berlin.drinks[kind]
      if(kind===0&&left===3&&p.refill&&now()-p.refill.at<1400){
       toast('Water refilled',1400)
       const rise=43*(3-(old?.left||0))
       $('liquid').animate([{transform:'translateY('+rise+'px)'},{transform:'translateY(0)'}],850)
       $('surface').animate([{opacity:0},{opacity:0,offset:.87},{opacity:.55}],850)
      }
      else if(!old)toast(name+' · Enjoy!',1400)
      $('sipText').textContent=name+(kind===3?' · Eat ':' · Sip ')+left+'/3'
      $('hand').dataset.kind=kind
      $('hand').dataset.left=left
      $('hand').style.setProperty('--drink',color)
      $('surface').style.opacity=left===3 ? .55 : 0
      $('liquid').setAttribute('y',String(36+(3-left)*43))
     }else if(old?.kind===0)toast('Empty cup · Refill at a WC sink',3000)
     else if(old)toast(old.kind===3?'Gelato finished':'Drink finished',1300)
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
  const row=$(['mainSet','panoSet','gardenSet'][index])
  row.textContent=(s.dj?'DJ '+label(find(s.dj)):ClubRoom.consoles[index].artist)+' · '+(title||'Paused')
  row.classList.toggle('on',!!title)
 }
 function syncDesk(){
  const s=stages[hall]
  dj=s.dj;queue=s.queue;mix=s.mix
  sound.focus(hall);mixer.update(mix)
  const title=playing(mix)
  $('track').textContent=title||'Paused'
  $('now').classList.toggle('paused',!title)
  const who=dj?'DJ '+label(find(dj)):desk().artist+' · Auto mix'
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
   else{ClubLibrary.clear();session=null;menu($('code').value);$('error').textContent=m.message}
  }
  if(m.t==='joined'){enter(m);return}
  if(!active)return
  if(m.t==='inviteError'&&solo){
   inviting(false,m.message)
   if($('inviteBox').hidden)toast('Invite failed. Open Invite to try again.')
   return
  }
  if(m.t==='hosting'&&solo){
   isHost=true
   social(m.room)
   window.wfClubHost?.()
   if($('inviteBox').hidden)toast('Your invite is ready. Tap Invite to share it.')
   return
  }
  if(m.t==='library'){library();if(m.song)toast((solo?'Added · ':'Added to room · ')+m.song.name);return}
  if(m.t==='signal'){
   $('network').textContent=m.online?'':'Reconnecting. New friends may need to wait.'
   if(!m.online)toast('Waiting to reconnect.')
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
 $('closeInvite').onclick=()=>panel()
 $('publish').onsubmit=e=>{
  e.preventDefault()
  if(!active||!solo||$('getLink').disabled)return
  inviting(true)
  session.invite(profile('Host'))
 }
 $('who').onclick=()=>panel('roster')
 async function copyInvite(code){
  const link=$('roomLink'),origin=session
  if(!link.value)return
  try{
   await navigator.clipboard.writeText(code?$('roomID').textContent:link.value)
   if(session===origin)$('network').textContent=code?'Code copied':'Link copied'
  }catch{
   if(session!==origin)return
   if(code){
    const range=document.createRange()
    range.selectNodeContents($('roomID'))
    const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range)
   }else link.select()
   $('network').textContent='Copy the selected '+(code?'code':'link')+' manually.'
  }
 }
 $('copy').onclick=()=>copyInvite(false)
 $('copyCode').onclick=()=>copyInvite(true)
 $('showChat').onclick=()=>panel('chatPanel')
 $('closeChat').onclick=()=>panel()
 $('post').onsubmit=e=>{
  e.preventDefault()
  const text=$('say').value.trim()
  if(text){send({t:'say',text});$('say').value='';$('say').focus()}
 }
 $('quit').onclick=()=>{
  $('exitHead').textContent=isHost?'End the party?':'Leave the club?'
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
  dismissEntry()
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
  if(e.code==='Escape'&&!$('admission').hidden){dismissEntry();return}
  if(e.code==='Escape'&&!e.repeat){if(mouseLook.looking())mouseLook.release();else esc();return}
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='KeyE'&&!$('mixer').hidden&&!panels.some(id=>!$(id).hidden)){
   if(!e.repeat){consoleOpen(false);canvas.focus()}
   return
  }
  if(e.target.matches('input,select,textarea'))return
  if((e.code==='Enter'||e.code==='Space')&&e.target.closest('button'))return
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
  if(e.code==='KeyF'){
   if(!$('coat').hidden)$('coat').click()
   else if(!$('slide').hidden)$('slide').click()
  }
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
   const was=near(),outside=self.y< -38.69
   ;[self.x,self.y,self.z]=Berlin.walk(self.x,self.y,self.z,dx,dy)
   if(!admitted&&outside&&self.y>=-38.69&&self.z===-5)admit()
   if(was!==near())actions()
   self.walk=true;self.stride+=dt*speed*3.92
   sound.distance(self.x,self.y,self.z)
  }
  if(t>nextSend){pose();nextSend=t+65}
 }
 function remotePose(p,dt,beat,cam,swing){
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
  if(a.sit&&a.cushion.name==='Swing'){
   // Lift the whole rig, including the feet, instead of stretching the legs.
   actor.height-=Berlin.swing.lift
   actor.x+=swing.x*a.sit
   actor.z+=(Berlin.swing.lift+swing.z)*a.sit
  }
  const [x,y,z,yaw,pitch]=cam,dx=actor.x-x,dy=actor.y-y,dz=actor.z+1.91-z-.31*a.sit,u=dx*sin(yaw)+dy*cos(yaw)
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
 const consoleData=new Float32Array(12)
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
 const outings=clubOutings(Berlin),crowd=outings.crowd.concat(outings.gallery)
 const berlinTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 let lastMinute=-1,clubHour=0
 const cheers=[0,0,0]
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
  const caption=sitting?'Stand up':nearest?.name==='Swing'?'Swing':'Sit'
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
  const time=now(),s=time*.001,swing=Berlin.swing.motion(s)
  let beats=null,pulse=null,panoPower=0,glassBeat=0
  let cam,beat=(preview?(time-previewStart)*.001:s)*Tracks[0].bpm/60,power=.62,figures=[]
  if(active){
   move(dt,t);updateZone();updateDoors(dt);seatHUD(s)
   $('coat').hidden=held()||self.seat!=null||!Berlin.cloakroom(self)
   mixer.tick(time);sound.check()
   const rhythms=stages.map((stage,i)=>rhythm(stage.mix,time,i))
   beat=rhythms[hall].beat;power=rhythms[hall].power
   panoPower=rhythms[1]?.power??0
   if(rhythms[0].power>.003)glassBeat=rhythms[0].beat
   beats=rhythms.map(r=>r.beat)
   {
    const q=Berlin.blend(self.x,self.y,self.z)
    pulse=hall===2?rhythms[2].pulse:(1-q)*rhythms[0].pulse+q*rhythms[1].pulse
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
    if(seatView.name==='Swing'){cam[0]+=swing.x*f;cam[2]+=swing.z*f}
   }
   if(dj===myID&&!$('mixer').hidden){
    const focal=.565*innerWidth*Math.min(1.52,Math.max(1,.685*innerHeight/innerWidth))
    const center=(Math.max(64,$('hudtop').getBoundingClientRect().bottom)+$('mixer').getBoundingClientRect().top)*.5
    cam[3]=desk().booth.yaw;cam[4]=Math.atan((center-.5*innerHeight)/focal)-.113
   }
   if(self.dance){
    const angle=self.yaw+orbit,dist=behind(angle)
    if(dist>.47){
     cam=[self.x-dist*sin(angle),self.y-dist*cos(angle),z+1.25,angle,innerWidth<=720?-.047:-.12]
     figures.push({...self,z,beat})
    }
   }
   sound.listen(self.x,self.y,self.z,cam[3],self.walk,outings.circles)
   barHUD(figures.length>0)
   for(const p of people)if(p.id!==myID)figures.push(remotePose(p,dt,beats[Berlin.hallAt(p)],cam,swing))
  }else if(mode==='setup'){
   const narrow=innerWidth<=720
   const x=Berlin.annex.podiums[1],y=-.86,z=Berlin.ground(x,y,0)
   cam=narrow?[x,y-1.6,z+1.12,0,-.39]:[x-1.04,y-2.85,z+.99,0,-.035]
   figures.push({id:0,preview:true,x,y,z,yaw:(narrow?PI:3.48)+.18*sin(s),style,dance:1,beat})
  }else cam=Berlin.lobby(s,innerWidth/innerHeight)
  const minute=Math.floor(Date.now()/60000)
  if(minute!==lastMinute){
   const [hour,m]=berlinTime.format(minute*60000).split(':').map(Number)
   clubHour=hour+m/60;lastMinute=minute
  }
  for(let j=0;j<3;j++){
   const hit=active&&stages[j]?crowdCue(stages[j].mix,time,Tracks,ClubRoom.position):0
   cheers[j]+=(hit-cheers[j])*(1-Math.exp(-dt*6))
  }
  const service=[]
  for(let i=0;i<crowd.length;i++){
   if(!outings.present(i,clubHour))continue
   const [startX,startY,startZ,heading,still]=crowd[i]
   const walker=outings.company.has(i)?outings.converse(i,s):outings.trips.has(i)?outings.sample(i,s):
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
    if(b.name==='Lounge')walker.x-=1.17*shift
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
   const friend=outings.friends.get(i),watching=i>=outings.crowd.length
   const turn=friend?.leader??i
   const chat=friend?Math.max(0,sin(s*.43+turn*1.75))**2:0
   const yaw=friend?heading+.86*chat*Math.atan2(sin(friend.angle-heading),cos(friend.angle-heading)):
    heading+(watching?.23*sin(.46*s+i):0)
   const room=z===-5&&x>11.5?2:z>=8?1:0
   const cheer=still||walker?.walk||walker?.cup||walker?.rest!=null?0:cheers[room]
   figures.push({id:outings.company.has(i)?-500-i:-(i+1),homeFloor:startZ,x,y,z:floorZ,
    style:2+(i+Math.floor(i/7))%5,npc:true,watching,cheer,
    social:still&&!walker?.walk,dance:still?0:1+(i+Math.floor(i/4)*2)%5,yaw,...walker,
    beat:(beats?.[room]??beat)*(turn%4===0?.5:1)+(turn%3)*2})
  }
  // The door host uses the same rig and lighting as the guests.
  const entrance=Berlin.door
  figures.push({id:-401,x:entrance.x,y:entrance.y,z:entrance.z,style:2,npc:true,
   yaw:PI-.72+.14*sin(s*.65),dance:0,beat})
  figures.push({id:-410,x:3.24,y:-21.14,z:-5,worktop:1.13,staff:true,npc:true,style:4,yaw:PI,beat})
  for(const [i,[bar,x,y,z,style]] of Berlin.barStaff.entries()){
   const yaw=bar==='Klobar'||bar==='Garten'?PI:-PI/2
   const worktop=bar==='Eisbar'?1.05:bar==='Garten'?1.165:bar==='Klobar'?1.17:1.184
   figures.push({worktop,id:-300-i,x,y,z,style,yaw,npc:true,staff:true,handoff:service[i],beat:beats?.[z===-5?2:z===8?1:0]??beat})
  }
  if(!active||(!stages[0]?.dj))
   figures.push({...ClubRoom.booth,id:-207,dj:true,npc:true,style:0,beat:beats?.[0]??beat})
  if(!stages[1]?.dj)
   figures.push({...ClubRoom.consoles[1].booth,id:-208,dj:true,npc:true,style:1,beat:beats?.[1]??beat})
  if(!stages[2]?.dj)
   figures.push({...ClubRoom.consoles[2].booth,id:-209,dj:true,npc:true,style:0,beat:beats?.[2]??beat})
  const target=active&&stages[1]?panoramaCue(stages[1].mix,time,Tracks,ClubRoom.position):0
  shutters+=(target-shutters)*(1-Math.exp(-dt*3.8))
  if(active&&stages[0])mainLight(targetLight,stages[0].mix,time,Tracks,ClubRoom.position)
  else targetLight.set([.06,.15,.46,0,.76,0,0,.42])
  // Ease deck changes, including cue jumps and stops.
  for(let i=0;i<8;i++)lighting[i]+=(targetLight[i]-lighting[i])*(1-Math.exp(-dt*(i===4||i===5?4:14)))
  streams.fill(0)
  for(const {refill} of people)if(refill){
   const age=time-refill.at
   if(age>=0&&age<1300)streams[refill.tap]=Math.max(streams[refill.tap],1-age/1300)
  }
  frame(cam,figures,s,pulse??(power*Math.pow(.5+.5*cos(beat*2*PI),4)),consoleData,shutters,lighting,beats?.[1]??0,panoPower,swing,glassBeat,streams)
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
// Build once in the venue's 14-byte vertex format. 128 marks the moving frame,
// 192 marks a chain with its fixed pivot encoded in the two unused UV fields.
function buildSwing(props,sofa,swing){
 const {x,y,lift,top,bottom,ceiling}=swing
 const body=128,chain=192,links=29,steps=10,sides=5
 const data=new Uint8Array(14*(sofa.count+4*links*steps*sides*6+64*36))
 const out=new DataView(data.buffer)
 let k=0
 function vertex(p,n,mat,u=0,v=0){
  for(let i=0;i<3;i++){
   out.setInt16(k+2*i,Math.round(p[i]*480),true)
   out.setInt8(k+6+i,Math.round(n[i]*126))
  }
  out.setUint8(k+9,mat)
  out.setUint16(k+10,Math.round(u*65535),true)
  out.setUint16(k+12,Math.round(v*65535),true)
  k+=14
 }
 const quad=[0,1,2,0,2,3]
 function box(cx,cy,cz,w,d,h,mat){
  const size=[w,d,h]
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
   const n=[0,0,0];n[axis]=sign
   for(const j of quad){
    const p=[cx,cy,cz],a=(axis+1)%3,b=(axis+2)%3
    p[axis]+=sign*size[axis]/2
    p[a]+=(j===1||j===2?.5:-.5)*size[a]
    p[b]+=(j<2?-.5:.5)*size[b]*sign
    vertex(p,n,mat)
   }
  }
 }
 // Reuse the leather sofa's UVs and normals. Tuck its feet into the steel tray.
 const src=new DataView(props.buffer,props.byteOffset,props.byteLength)
 for(let i=sofa.first*14;i<(sofa.first+sofa.count)*14;i+=14){
  const local=j=>src.getInt16(i+j,true)/4096
  const normal=j=>src.getInt8(i+j)/126
  vertex([x+local(2),y-local(0),lift+Math.max(.09,local(4))],
   [normal(7),-normal(6),normal(8)],body+src.getUint8(i+9),
   src.getUint16(i+10,true)/65535,src.getUint16(i+12,true)/65535)
 }
 box(x,y,lift+.086,1.05,2.81,.088,body+4)
 box(x-.528,y,lift+.102,.016,2.81,.018,body+6)
 const pitch=(top-bottom)/links
 // One oval tube, repeated in perpendicular planes so the links interlock.
 const ring=[]
 for(let i=0;i<steps;i++){
  const a=i*2*Math.PI/steps,r=.038,h=pitch/2+.013
  const u=Math.cos(a),v=Math.sin(a),len=Math.hypot(u*h,v*r)
  for(let j=0;j<sides;j++){
   const b=j*2*Math.PI/sides,nx=u*h/len*Math.cos(b),ny=Math.sin(b),nz=v*r/len*Math.cos(b)
   ring.push([r*u+.012*nx,.012*ny,h*v+.012*nz,nx,ny,nz])
  }
 }
 for(const side of [-1,1]){
  const cy=y+side*1.436
  box(x,cy,lift+.084,1.06,.124,.116,body+5)
  for(const end of [-1,1]){
   const cx=x+.396*end
   box(cx,cy,ceiling-.024,.27,.25,.05,5)
   box(cx,cy,top+.036,.074,.112,.12,4)
   box(cx,cy,bottom-.04,.074,.112,.128,body+5)
   for(const height of [top,bottom])
    box(cx,cy,height,.114,.034,.034,height===top?6:body+6)
   for(const dx of [-.094,.094])for(const dy of [-.084,.084])
    box(cx+dx,cy+dy,ceiling-.058,.026,.026,.019,6)
   for(let link=0;link<links;link++){
    const angle=Math.PI*(.21+.5*(link%2)),c=Math.cos(angle),s=Math.sin(angle)
    const z=top-(link+.5)*pitch
    const tube=ring.map(([a,b,h,u,v,w])=>[
     [cx+c*a-s*b,cy+s*a+c*b,z+h],[c*u-s*v,s*u+c*v,w]
    ])
    for(let i=0;i<steps;i++)for(let j=0;j<sides;j++){
     const next=(i+1)%steps,m=(j+1)%sides
     const corners=[i*sides+j,i*sides+m,next*sides+m,next*sides+j]
     for(const corner of quad){
      const [p,n]=tube[corners[corner]]
      vertex(p,n,chain+6,cx/16,top/16)
     }
    }
   }
  }
 }
 // Soft shadow underneath, included in the existing translucent decal pass.
 for(const j of quad){
  const u=+(j===1||j===2),v=+(j>=2)
  vertex([x+(u-.5)*1.87,y+(v-.5)*3.76,.006],[0,0,1],body+58,u,v)
 }
 return data.subarray(0,k)
}
if(typeof module!=='undefined')module.exports=buildSwing

;
// Reuse the original packed turntables. Locate the contiguous equipment
// section after alpha sorting so the garden needs no second copy on the GPU.
function gardenGear(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const onDesk=j=>Math.abs(v.getInt16(j,true))<1008&&
  Math.abs(v.getInt16(j+2,true)-4419)<408&&v.getInt16(j+4,true)>264&&v.getInt16(j+4,true)<1334
 let start=-1
 for(let i=0;i<bytes.length;i+=42){
  if(onDesk(i)&&onDesk(i+14)&&onDesk(i+28)){
   if(start<0)start=i
  }else if(start>=0){
   if(i-start>420000)return {first:start/14,count:(i-start)/14}
   start=-1
  }
 }
 return {first:0,count:0}
}
function summerRooms(layout,{box,quad,cylinder}){
 const {cos,sin,PI}=Math
 // Turn a strip with a chamfered section into a solid. Also used for the
 // curved seat and the individual cast amber pieces in the glass case.
 function wrap(rings,material,closed=false){
  const n=rings[0].length
  for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
   const k=(j+1)%n
   quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],material)
  }
  if(!closed)for(const ring of [rings[0],rings.at(-1)])
   for(let i=1;i<n-1;i+=2)quad(ring[0],ring[i],ring[i+1],ring[(i+2)%n],material)
 }
 function section(u,v,w,h,b){
  return [[u+b,v],[w-b,v],[w,v+b],[w,h-b],[w-b,h],[u+b,h],[u,h-b],[u,v+b]]
 }
 // Precast shells with a small plinth, dark individual cushions and piping.
 for(const [x,y,z,c,s] of layout.concrete){
  const p=(a,d,h)=>[x+c*a+s*d,y+s*a-c*d,z+h]
  function part(l,r,d,D,h,H,b,id){
   wrap([l,r].map(t=>section(d,h,D,H,b).map(([v,w])=>p(t,v,w))),id)
  }
  part(-1.19,1.19,-.4,.4,0,.13,.02,4)
  part(-1.37,1.37,-.52,.51,.105,.36,.055,0)
  part(-1.37,1.37,-.52,-.32,.32,1.05,.05,0)
  for(const a of [-1.37,1.22])part(a,a+.15,-.41,.515,.33,.79,.05,0)
  for(let i=-1;i<=1;i++){
   const a=i*.805
   part(a-.395,a+.395,-.25,.515,.36,.53,.046,85)
   part(a-.396,a+.396,-.21,.519,.414,.43,.005,86)
   part(a-.394,a+.394,-.31,-.125,.53,1.01,.045,85)
  }
 }
 const {top,arc,flight}=layout
 // A narrow third flight alongside the existing upstairs WC. Its lid
 // remains intact. A wall separates the raised room from the stair void.
 const [front,back,L,R,z,Z,n]=flight
 box(L,R,front,-9.99,7.83,8,2)
 box(L,R,-17.32,back,Z-.2,Z,2)
 box(-1.94,L,-17.32,-10.07,Z-.055,Z,2)
 box(7.23,7.41,-17.4,-10,7.78,14.63,0)
 box(6.78,7.23,-10.18,-10,8,13.4,1)
 box(5.58,5.74,back,-10.1,8,14.6,1)
 box(5.74,6.78,-10.2,-10.12,10.95,13.46,0)
 box(-2.01,7.41,-17.46,-17.25,8,14.61,1)
 box(-2.01,7.41,-10.17,-10.02,13.31,14.61,1)
 box(-2.01,5.63,-10.27,-10.13,Z,13.39,1)
 box(-2.09,-1.89,-17.4,-10.02,Z-.08,14.64,1)
 box(-2.09,7.41,-17.47,-10,14.57,14.74,5)
 for(let i=0;i<n;i++){
  const y=front+(back-front)*i/n,Y=front+(back-front)*(i+1)/n,h=z+(Z-z)*(i+1)/n
  box(5.73,R,Y,y,h-(Z-z)/n-.017,h,5)
  box(5.82,R-.07,y-.027,y+.004,h-.032,h+.003,i%3===0?17:6)
 }
 for(const x of [5.8,7.17]){
  const rail=t=>[x,front+(back-front)*t,z+.93+(Z-z)*t]
  wrap([0,1].map(t=>section(-.032,0,.032,.064,.012).map(([d,h])=>{
   const [x,y,z]=rail(t);return [x+d,y,z+h]
  })),8)
  for(let j=0;j<=6;j++){
   const [X,y,h]=rail(j/6);box(X-.02,X+.02,y-.02,y+.02,h-.97,h,4)
  }
 }
 for(const y of [-11.2,-12.85,-14.5,-16.15]){
  const h=9.83+(-11-y)*.68
  box(7.16,7.24,y-.09,y+.09,h-.33,h+.33,6)
  box(7.13,7.16,y-.064,y+.064,h-.26,h+.26,17)
 }
 // Violet and orange glass. Deep concrete reveals and brass mullions.
 for(let i=0;i<5;i++){
  const y=-16.4+1.38*i
  box(-1.9,-1.72,y-.68,y+.68,11.87,14.42,4)
  box(-1.72,-1.7,y-.635,y+.635,11.95,14.34,87)
  box(-1.72,-1.65,y-.011,y+.011,11.95,14.34,8)
 }
 const curve=(a,d,h)=>[arc.x-d*cos(a),arc.y+d*sin(a),top+h]
 function bench(lo,hi,profile,id){
  const rings=Array.from({length:7},(_,i)=>profile.map(([r,h])=>curve(lo+(hi-lo)*i/6,r,h)))
  wrap(rings,id)
 }
 for(let i=0;i<5;i++){
  const a=-1.16+i*.464,b=a+.455
  bench(a,b,section(1.57,.01,2.4,.35,.046),0)
  bench(a,b,section(1.55,.35,2.19,.53,.05),85)
  bench(a,b,section(2.15,.42,2.42,1.04,.055),85)
  bench(a,b,section(1.562,.278,1.59,.297,.004),28)
 }
 for(const east of [false,true]){
  const panel=(l,r,b,t,h,H,id)=>east?
    box(4.83+b,4.83+t,l-17.79,r-17.79,top+h,top+H,id):
    box(l,r,-10.75+b,-10.75+t,top+h,top+H,id)
  panel(3.2,5.07,-.47,.47,0,.35,0)
  panel(3.2,5.07,-.47,.47,2.22,2.36,5)
  panel(3.27,5,-.43,.43,2.19,2.22,17)
  for(const x of [3.15,5.01])panel(x,x+.11,-.46,.46,0,2.31,4)
  for(const x of [3.69,4.57]){
   panel(x-.417,x+.417,-.445,.445,.35,.53,85)
   panel(x-.417,x+.417,.225,.415,.53,1.2,85)
  }
 }
 for(const x of [1.32,3.8]){
  cylinder(x,-13.65,14.12,14.58,.018,8)
  cylinder(x,-13.65,13.98,14.15,.37,4,.28,18)
  cylinder(x,-13.65,13.94,14,.32,17,.32,18)
 }
 // Klobar. Six individually bent loops appear cast in amber. The surface
 // facing the viewer is glass, with glints composited after the opaque pass.
 box(-6.575,-6.53,-13.99,-10.25,1.23,2.79,4)
 for(const h of [1.22,2.72]){
  box(-6.58,-6.095,-14.01,-10.24,h,h+.079,6)
  box(-6.31,-6.16,-13.98,-10.26,h+.073,h+.094,17)
 }
 for(let i=0;i<6;i++){
  const y=-13.65+.61*i
  box(-6.53,-6.515,y-.3,y+.3,1.31,2.72,88)
  const rings=[]
  for(let j=0;j<=30;j++){
   const a=j*PI/15,u=.15+.032*sin(3*a+i),v=.49-.055*cos(i)
   const r=.057+.03*cos(4*a+i)
   rings.push(Array.from({length:8},(_,k)=>{
    const b=k*PI/4
    return [-6.317+.053*sin(2*a+i)+r*sin(b),y+(u+r*cos(b))*cos(a)+.045*sin(i)*sin(a),
      2.01+(v+r*cos(b))*sin(a)]
   }))
  }
  wrap(rings,89,true)
 }
 for(let i=0;i<=3;i++){
  const y=-13.98+i*1.24
  box(-6.53,-6.08,y-.021,y+.021,1.28,2.76,8)
  if(i<3)quad([-6.1,y,1.3],[-6.1,y+1.24,1.3],[-6.1,y+1.24,2.72],[-6.1,y,2.72],90)
 }
 // A louvred sail above the garden sound system. Leave clear paths
 // to the kiosk, the picnic tables and the existing rings around the trees.
 const [gx,gy]=layout.decks
 box(gx-1.6,gx+1.6,gy-.42,gy+.42,-5,-4,4)
 box(gx-1.7,gx+1.7,gy-.54,gy+.54,-4.025,-3.928,39)
 for(let i=-16;i<=16;i++){
  const x=gx+i*.096
  box(x-.039,x+.039,gy+.42,gy+.486,-4.94,-4.06,37)
 }
 box(gx-1.59,gx+1.59,gy+.42,gy+.45,-4.08,-4.05,17)
 box(15.23,19.09,-29.95,-22.9,-5,-4.987,91)
 function driver(x,y,h,r){
  const rings=[[r,0],[r*.89,.038],[r*.79,.04],[r*.39,-.029],[r*.19,.027],[.001,.036]]
  for(let k=1;k<rings.length;k++){
   const point=(j,i)=>[x+rings[j][0]*cos(i*PI/10),y+rings[j][1],h+rings[j][0]*sin(i*PI/10)]
   for(let i=0;i<20;i++)quad(point(k-1,i),point(k-1,i+1),point(k,i+1),point(k,i),[4,6,9,5,4,8][k])
  }
 }
 for(const x of layout.speakers){
  for(const h of [-5,-4.24,-3.48]){
   box(x-.355,x+.355,-30.095,-29.345,h,h+.743,4)
   box(x-.312,x+.312,-29.348,-29.325,h+.052,h+.69,9)
   driver(x,-29.29,h+.37,.281)
  }
  cylinder(x,-29.7,-2.74,-.45,.052,4)
  box(x-.064,x+.064,-31.86,-24.88,-.43,-.31,4)
  for(const y of [-29.36,-26.44]){
   cylinder(x,y,-.55,-.4,.075,6)
   cylinder(x,y,-.58,-.54,.043,18)
  }
 }
 for(let j=0;j<20;j++){
  const y=-31.88+j*.344
  for(let i=0;i<8;i++){
   const p=(t,d)=>[14.28+t*5.31,y+d,-.31+.46*sin(PI*t)+.06*d]
   quad(p(i/8,0),p((i+1)/8,0),p((i+1)/8,.266),p(i/8,.266),92)
  }
 }
 // Draw clusters of overlapping leaves around the bare crowns. Seeded
 // per build so both sides of a shared room see the same gaps in the canopy.
 let seed=93
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function foliage(x,y,z,r){
  for(let i=0;i<30;i++){
   const a=random()*2*PI,b=random()*PI,t=random()*r
   const X=x+cos(a)*t,Y=y+sin(a)*t,Z=z+sin(7*a)*.41*r
   const length=r*(.21+.53*random()),width=length*(.3+.29*random())
   const rise=length*(random()-.45)
   const leaf=(l,w)=>[X+length*l*cos(b)-width*w*sin(b),Y+length*l*sin(b)+width*w*cos(b),Z+rise*l+.32*width*w]
   quad(leaf(-1,0),leaf(.2,-1),leaf(1,0),leaf(.04,1),94+Math.floor(random()*4))
  }
 }
 for(const [x,y] of [[13.8,-25.41],[13.8,-17.5],[21.2,-21.21],[21.2,-30.5]]){
  for(let j=0;j<52;j++){
   const a=2.4*j,d=2.28*Math.sqrt(random())
   const X=x+d*cos(a),Y=y+d*sin(a)
   if(X>11.86&&X<23.2&&Y> -32.9&&Y< -15.36)
    foliage(X,Y,3.54+.92*random()-.52*d,.52+.48*random())
  }
 }
 for(let i=0;i<30;i++)foliage(12.12+i*.364,-32.97,-1.91+random()*.28,.69)
 // The courtyard has its own sky, screened from the foyer by the facade.
 box(11.45,23.72,-33.16,-14.76,7.03,7.16,93)
 box(23.62,23.78,-33.16,-14.76,-4,7.12,93)
 for(const y of [-33.18,-14.81])box(11.45,23.78,y,y+.09,-4,7.12,93)
}
if(typeof module!=='undefined'){module.exports=summerRooms;module.exports.gardenGear=gardenGear}

;
// Local coordinates are x, depth in from the door, height above this floor.
// Materials 102–117 are shaded in BerlinLight. Nothing here needs a new draw call.
function washrooms({rooms,cubicles,bay,front,island},{quad,box,cylinder,leaf}){
 const steel=102,chrome=103,iron=104,brass=105,rubber=106,white=107,glass=108,
  gauze=109,bulb=110,ceiling=111,lining=112,satin=113,seal=114,gold=115,plate=116,grate=117
 for(const r of rooms){
  const upper=r.index===1,L=r.lo+.075,R=r.hi-.075
  const p=(x,d,h)=>[x,r.y-d,h+r.z]
  const B=(x,X,d,D,h,H,m)=>box(x,X,r.y-D,r.y-d,h+r.z,H+r.z,m)
  const post=(x,d,h,H,a,m,n=10)=>cylinder(x,r.y-d,r.z+h,r.z+H,a,m,a,n)
  // Horizontal round stock along X or depth. Close exposed ends only.
  function pipe(axis,x,d,h,len,a,m,cap=false,n=8){
   function vertex(i,t){
    const phi=2*Math.PI*i/n,b=a*Math.cos(phi),c=a*Math.sin(phi)
    return axis?p(x+b,d+t,h+c):p(x+t,d+b,h+c)
   }
   for(let i=0;i<n;i++){
    const A=vertex(i,0),C=vertex(i+1,len),D=vertex(i,len),F=vertex(i+1,0)
    quad(A,F,C,D,m)
    if(cap){
     const u=p(x,d,h),v=axis?p(x,d+len,h):p(x+len,d,h)
     quad(F,A,u,u,m);quad(D,C,v,v,m)
    }
   }
  }
  function transom(x,X,d,D){
   B(x+.011,X-.011,d,D,2.52,3.31,gauze)
   B(x+.002,X-.002,d-.02,D+.02,3.28,3.35,iron)
   B(x+.002,X-.002,d-.025,D+.025,2.49,2.56,chrome)
   const count=Math.ceil((X-x)/.58)
   for(let i=0;i<=count;i++){
    const a=x+.018+(X-x-.036)*i/count
    B(a-.018,a+.018,d-.013,D+.013,2.55,3.29,iron)
   }
  }
  function basin({x,X,d,s,outlets}){
   // Folded sheet trough, sloping to a channel at its back.
   const D=d+s*.527
   const part=(a,b,u,v,h,H,m)=>B(a,b,Math.min(u,v),Math.max(u,v),h,H,m)
   part(x+.004,X-.004,d,D,.656,.693,iron)
   part(x+.005,X-.005,D-.022,D+.022,.67,.87,steel)
   part(x-.004,X+.004,D-.028,D+.028,.852,.886,chrome)
   for(const a of [x,X-.027])part(a,a+.027,d,D,.68,.88,chrome)
   quad(p(x,d,.691),p(X,d,.691),p(X,D,.785),p(x,D,.785),steel)
   part(x+.031,X-.031,d,d+.041*s,.691,.708,seal)
   for(const {x:a,d:spout,id} of outlets){
    // Materials 118–124 identify individual streams. Hidden until a refill.
    post(a,spout,.735,1.056,.014,118+id)
    pipe(1,a,Math.min(d,d+s*.08),1.135,.08,.048,chrome,true)
    pipe(1,a,Math.min(d,d+s*.31),1.135,.31,.019,chrome)
    post(a,spout,1.055,1.154,.021,chrome)
    post(a,spout,1.055,1.075,.023,iron)
    part(a+.19,a+.296,d,d+.093*s,1.07,1.29,plate)
    part(a+.215,a+.271,d+.071*s,d+.111*s,1.024,1.075,iron)
    part(a+.23,a+.255,d+.093*s,d+.096*s,1.12,1.23,seal)
    post(a,d+.25*s,.318,.683,.032,chrome)
    post(a,d+.25*s,.526,.591,.05,plate)
    pipe(1,a,Math.min(d,d+s*.25),.336,.25,.034,chrome)
    post(a,d,.308,.507,.035,chrome)
   }
   for(const a of [x+.085,X-.085]){
    post(a,D-.062*s,.028,.68,.028,chrome)
    post(a,D-.062*s,.002,.055,.052,iron)
   }
  }
  function bowl(x){
   // One spun steel shell, rolled lip and recessed opening.
   const ring=(i,w,b,h)=>p(x+w*Math.cos(i*Math.PI/9),6.615+b*Math.sin(i*Math.PI/9),h)
   const profile=[[.15,.202,0],[.155,.205,.09],[.171,.22,.21],[.226,.315,.40],
    [.226,.315,.45],[.234,.324,.462],[.231,.32,.475],[.174,.253,.475],
    [.166,.247,.451],[.092,.133,.326],[0,0,.323]]
   for(let j=1;j<profile.length;j++)for(let i=0;i<18;i++){
    const a=profile[j-1],b=profile[j]
    quad(ring(i,...a),ring(i+1,...a),ring(i+1,...b),ring(i,...b),
     j===10?seal:j===9?iron:j>=5?chrome:steel)
   }
   B(x-.164,x+.164,6.85,7.08,.04,.448,steel)
   B(x-.18,x+.18,7.046,7.096,.955,1.165,plate)
   pipe(1,x,7.03,1.06,.023,.058,chrome,true,16)
   pipe(0,x-.89,5.973,.926,.135,.164,steel,true,18)
   pipe(0,x-.763,5.973,.926,.018,.041,iron,true)
   B(x-.829,x-.788,5.914,6.032,.644,.795,plate)
  }
  function cubicle(i){
   const c=cubicles[r.first+i],a=r.lo+i*bay,x=a+bay/2,b=c.x-.59
   B(a+.03,b+.001,front-.115,front-.052,.164,2.49,satin)
   B(a+.055,a+.087,front-.123,front-.042,.145,2.49,chrome)
   post(a+.126,front-.072,0,.18,.042,iron)
   B(b-.018,b+.004,front-.129,front-.043,.161,2.49,chrome)
   for(let j=0;j<2;j++){
    const l=b+j*.59,d=front-.009+.057*j
    leaf(c.id,-.59*(j+1))
    B(l+.002,l+.585,d,d+.035,.174,2.468,satin)
    B(l+.566,l+.589,d-.006,d+.042,.171,2.469,chrome)
    B(l,l+.588,d-.009,d+.046,.162,.183,iron)
    if(j){
     const u=l+.426
     B(u-.08,u+.08,d-.015,d+.044,.942,1.186,iron)
     B(u-.076,u+.076,d-.025,d+.047,.946,1.182,plate)
     pipe(1,u,d-.042,1.005,.1,.029,iron,true,12)
     pipe(1,u,d-.046,1.005,.109,.016,brass,true)
     pipe(1,u,d-.075,1.115,.159,.024,chrome)
     for(const v of [d-.067,d+.077])pipe(0,u-.149,v,1.115,.167,.019,chrome,true,10)
     for(const h of [.319,2.34])B(l+.54,l+.552,d-.008,d,h,h+.012,plate)
    }
   }
   leaf(-1,0)
   if(!upper){
    const u=a+.195
    post(u,4.14,.28,2.316,.041,white,12)
    for(const h of [.27,.86,1.765,2.318]){
     const t=h<.3||h>2?.054:.012
     post(u,4.14,h-t,h+t,.048,iron)
     B(u-.022,u+.022,4.17,4.24,h-.026,h+.026,chrome)
    }
   }else transom(a,a+bay,4.286,4.396)
   B(a+.041,a+bay-.041,7.09,7.14,.066,upper?2.54:3.34,steel)
   B(a+.05,a+bay-.05,7.073,7.093,.055,.093,iron)
   bowl(x)
   for(const d of [5.67,3.5]){
    if(upper&&d<4)continue
    post(x,d,3.275,3.349,.109,iron)
    post(x,d,3.266,3.277,.069,bulb)
   }
   for(const d of [5.23,3.43]){
    B(x-.108,x+.108,d-.108,d+.108,.003,.008,plate)
    B(x-.09,x+.09,d-.09,d+.09,.008,.01,grate)
   }
  }
  B(L,R,.238,7.15,-.003,.002,rubber)
  B(L,R,.238,7.15,3.344,3.37,ceiling)
  B(L,R,4.225,4.485,2.45,2.527,iron)
  B(L,R,4.218,4.23,2.451,2.476,chrome)
  for(let i=0;i<=r.n;i++){
   const x=r.lo+i*bay+(i===0?.105:i===r.n?-.105:0)
   B(x-.03,x+.03,4.336,7.134,.14,upper?2.55:3.338,steel)
   B(x-.043,x+.043,4.21,4.477,0,2.52,iron)
   B(x-.026,x+.026,4.2,4.22,.14,2.52,chrome)
   if(upper)B(x-.028,x+.028,4.4,7.134,2.55,3.34,gauze)
  }
  for(let i=0;i<r.n;i++)cubicle(i)
  // Deep industrial lights with steel glazing bars.
  const A=upper?L+.02:R-.059,d=upper?.53:2.706,D=upper?3.856:4.113,h=upper?1.033:.42
  B(A,A+.04,d,D,h,3.152,glass)
  for(let i=0;i<=(upper?6:3);i++){
   const t=d+(D-d)*i/(upper?6:3),w=i%3?.015:.038
   B(A-.041,A+.081,t-w,t+w,h,3.186,iron)
  }
  for(let i=0;i<5;i++){
   const z=h+(3.15-h)*i/4
   B(A-.036,A+.076,d,D,z-.021,z+.021,iron)
  }
  B(upper?L:A-.119,upper?A+.154:R,d-.03,D+.03,h-.062,h,plate)
  for(const b of r.basins)basin(b)
  if(upper){
   for(const a of [L,R-.049]){
    B(a,a+.049,.24,4.212,.09,1.013,lining)
    B(a-.009,a+.06,.24,4.212,1.011,1.04,chrome)
   }
   for(const [a,b] of [[L,r.entry-1.08],[r.entry+1.08,R]])B(a,b,.24,.258,.06,1.07,lining)
   const {x,d,w}=island,u=x-w/2,v=x+w/2
   B(u+.008,v-.008,d-.17,d+.17,.043,2.53,steel)
   transom(u,v,d-.168,d+.168)
   for(const a of [u-.011,v-.039])B(a,a+.05,d-.183,d+.183,0,2.53,plate)

   // Radiator connected to ceiling risers, warm bulkhead above.
   for(let i=0;i<19;i++)B(R-.194,R-.04,1.15+.09*i,1.196+.09*i,.175,.84,steel)
   for(const t of [1.01,2.957])post(R-.105,t,.172,3.346,.024,chrome)
   for(const z of [.245,.77])pipe(1,R-.105,1.01,z,1.96,.032,chrome)
   for(const a of [R-.375,L+.31]){
    for(const t of [.4,2.31]){
     B(a-.057,a+.057,t,t+1.61,3.198,3.345,iron)
     pipe(1,a,t+.055,3.173,1.5,.034,white,true)
    }
   }
   for(const h of [3.18,3.24])pipe(0,L,.411,h,R-L,.023,chrome)
   pipe(0,R-.106,2,2.04,.104,.217,brass,true,20)
   pipe(0,R-.148,2,2.04,.051,.172,gold,true,20)
   for(let i=-2;i<=2;i++)B(R-.166,R-.14,1.85,2.15,2.033+i*.056,2.047+i*.056,brass)
  }else{
   B(-2.772,.412,.255,.338,.126,2.481,steel)

   for(let i=0;i<3;i++){
    const a=-2.708+i*1.044
    B(a,a+.972,.34,.379,1.395,2.393,plate)
    pipe(0,a,.405,2.449,.973,.024,white,true)
   }
   for(const x of [-5.24,-3.56,-1.69,.2,1.75]){
    post(x,1.39,3.269,3.349,.109,iron)
    post(x,1.39,3.261,3.275,.067,bulb)
   }
  }
 }
}
if(typeof module!=='undefined')module.exports=washrooms

;
// Build directly in the venue's packed vertex format. All fixed details share
// its draw call, depth buffer, occlusion and dance floor reflection.
function extendVenue(source,layout){
 const raw=new DataView(source.buffer,source.byteOffset,source.byteLength)
 const out=new Uint8Array(source.length+2048*1024),data=new DataView(out.buffer)
 let end=0,slideId=-1,slideBy=0
 const {abs,sin,cos,PI}=Math
 function quad(a,b,c,d,id){
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i])
  const n=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-v[(i+1)%3]*u[(i+2)%3])
  const scale=126/Math.hypot(...n)
  for(const p of [a,b,c,a,c,d]){
   for(let j=0;j<3;j++){
    data.setInt16(end+2*j,Math.round(p[j]*480),true)
    data.setInt8(end+6+j,Math.round(n[j]*scale))
   }
   out[end+9]=id
   if(slideId>=0){
    data.setUint16(end+10,(slideId+1)*2048,true)
    data.setUint16(end+12,Math.round((.5+slideBy/3)*65535),true)
   }
   end+=14
  }
 }
 function box(x,X,y,Y,z,Z,id){
  const a=[x,y,z],b=[X,y,z],c=[X,Y,z],d=[x,Y,z]
  const e=[x,y,Z],f=[X,y,Z],g=[X,Y,Z],h=[x,Y,Z]
  quad(d,c,b,a,id);quad(e,f,g,h,id)
  quad(a,b,f,e,id);quad(c,d,h,g,id)
  quad(b,c,g,f,id);quad(d,a,e,h,id)
 }
 function cylinder(x,y,z,Z,r,id,R=r,count=12){
  const p=(a,h,r)=>[x+r*cos(a),y+r*sin(a),h]
  for(let i=0;i<count;i++){
   const a=2*PI*i/count,b=2*PI*(i+1)/count
   quad(p(a,z,r),p(b,z,r),p(b,Z,R),p(a,Z,R),id)
   quad(p(a,Z,R),p(b,Z,R),[x,y,Z],[x,y,Z],id)
   quad(p(b,z,r),p(a,z,r),[x,y,z],[x,y,z],id)
  }
 }
 // Replace just the front and back faces of four solid walls in the
 // exported shell. Leave all adjacent slabs, outer edges and props intact.
 const portals=[
  [11.1,16.02,-6.65,-6.43,0,4.2,11.56,13.43,3.04,1],
  [-11.5,11.5,11.975,12.265,0,7.6,8.12,10.6,3.16,0],
  [-5.88,7.28,10,10.24,8,13.36,4.88,6.7,11.04,1],
  [5,7.1,-10.12,-9.88,8,13.36,5.67,6.78,10.95,0]
 ]
 const walls=new Map()
 for(const p of portals)for(const y of p.slice(2,4))walls.set(Math.round(y*480),p)
 // Keep the shell, door casing, threshold and working Klobar. Replace
 // the old tiled overlay, decals, sinks, service runs and cubicle fittings.
 function oldFixture(i){
  if(source[i+9]<4)return false
  let y=raw.getInt16(i+2,true)/480
  if(y> -10.218||y< -17.19)return false
  const z=raw.getInt16(i+4,true)/480
  const r=layout.wc.rooms[z>7?1:0]
  let counter=!r.index,frame=true
  for(let j=i;j<i+42;j+=14){
   const x=raw.getInt16(j,true)/480,h=raw.getInt16(j+4,true)/480-r.z
   y=raw.getInt16(j+2,true)/480
   if(x<r.lo-.06||x>r.hi+.06||y< -17.19||y> -10.218||h<0||h>3.26)return false
   if(x<.77||x>2.36||y< -12.64||y> -10.26||h>2.69)counter=false
   if(Math.abs(x-r.entry)>1.09||y< -10.354||y> -10.335)frame=false
  }
  return !counter&&!frame
 }
 let start=0,removedWalls=0
 for(let i=0;i<source.length;i+=42){
  if(oldFixture(i)){
   out.set(source.subarray(start,i),end);end+=i-start;start=i+42
   continue
  }
  if(source[i+9]>1)continue
  const y=raw.getInt16(i+2,true),wall=walls.get(y)
  if(!wall||source[i+9]!==wall[9])continue
  const [a,b,,,c,d]=wall
  if(![i,i+14,i+28].every(j=>{
   const x=raw.getInt16(j,true)/480,z=raw.getInt16(j+4,true)/480
   return raw.getInt16(j+2,true)===y&&(abs(x-a)<.003||abs(x-b)<.003)&&(abs(z-c)<.003||abs(z-d)<.003)
  }))continue
  out.set(source.subarray(start,i),end);end+=i-start;start=i+42;removedWalls++
 }
 out.set(source.subarray(start),end);end+=source.length-start
 if(removedWalls!==portals.length*4)throw Error('Venue wall layout changed')
 for(const [x,X,y,Y,z,Z,a,b,h,id] of portals){
  box(x,a,y,Y,z,Z,id);box(b,X,y,Y,z,Z,id);box(a,b,y,Y,h,Z,id)
  for(const t of [a,b])box(t-.045,t+.045,y-.046,Y+.046,z,h,4)
  box(a-.09,b+.09,y-.05,Y+.05,h,h+.14,4)
  box(a+.2,b-.2,y-.057,Y+.057,h+.031,h+.063,z===8?18:17)
 }
 function rail(x,X,y,z,Z,id){
  for(const h of [.46,.91,.96]){
   const w=h===.96?.017:.033
   const pt=(a,b,c)=>[a,b,c+h]
   for(const s of [-1,1])quad(pt(x,y+w*s,z),pt(X,y+w*s,Z),pt(X,y+w*s,Z+.05),pt(x,y+w*s,z+.05),h===.96?id:4)
   quad(pt(x,y-w,z+.05),pt(X,y-w,Z+.05),pt(X,y+w,Z+.05),pt(x,y+w,z+.05),h===.96?id:6)
  }
  for(let i=0;i<=6;i++){
   const a=x+(X-x)*i/6,b=z+(Z-z)*i/6
   box(a-.027,a+.027,y-.025,y+.025,b-.15,b+1,4)
  }
 }
 function stairs([x,X,y,Y,z,Z,n],accent){
  const dx=(X-x)/n,dz=(Z-z)/n
  for(let i=0;i<n;i++){
   const a=x+i*dx,b=a+dx,h=z+(i+1)*dz
   box(Math.min(a,b),Math.max(a,b),y,Y,h-dz-.01,h,5)
   box(a-.014,a+.014,y+.05,Y-.05,h-.035,h+.003,i%4===0?accent:6)
  }
  for(const side of [y+.065,Y-.065])rail(x,X,side,z,Z,accent)
 }
 stairs(layout.lower,18);stairs(layout.upper,18);stairs(layout.cafe,17)
 // Double-height switchback behind the booth. The return is a bridge
 // over the approach, with an open middle landing against the windows.
 box(8.1,11.12,11.97,14.46,-.24,0,2)
 box(-1.22,2.34,12.12,16.92,3.74,4,2)
 box(8.1,11.12,12.12,16.92,7.74,8,2)
 box(4.88,11.12,10,12.12,7.74,8,2)
 box(-1.22,11.12,12.12,16.92,11.44,11.7,4)
 box(4.88,11.12,10.24,12.12,11.44,11.7,4)
 box(4.72,4.88,10.24,12.12,8,11.44,1)
 box(4.88,8.1,12,12.19,7.6,11.44,1)
 box(8.1,11.12,12,12.19,7.6,7.74,1)
 box(-1.23,4.88,12,12.19,7.6,11.44,0)
 box(-1.23,8.1,12,12.19,-.28,0,0)
 box(10.98,11.19,10.24,16.96,-.24,11.46,0)
 box(-1.38,-1.18,12,16.96,-.24,11.46,1)
 box(-1.2,11.13,12.1,16.92,-.38,-.24,4)
 box(8.1,8.2,12.12,14.57,8,9.04,4)
 box(8.1,8.2,12.12,14.57,9.04,9.08,18)
 box(8.09,11.12,14.39,14.55,-.24,1,1)
 box(8.09,11.12,14.39,14.55,1,1.05,6)
 box(-1.2,11.07,16.82,16.92,-.24,11.44,74)
 for(let i=0;i<=12;i++){
  const x=-1.14+i*1.006
  box(x-.036,x+.036,16.69,16.84,-.24,11.45,4)
  if(i%3===0)box(x-.022,x+.022,16.675,16.693,4.22,6.42,17)
 }
 for(const z of [.1,2.45,4.8,7.15,9.5,11.25])box(-1.2,11.08,16.71,16.84,z,z+.065,4)
 for(const x of [1,4.85,8.7]){
  box(x-.12,x+.12,12.2,16.8,11.15,11.45,5)
  box(x-.03,x+.03,12.54,16.38,11.13,11.16,17)
 }
 // Narrow passage from the blue bar. A warm line turns the corner at the landing.
 box(11.38,13.4,-8.84,-6.43,-.2,0,2)
 box(11.19,11.43,-8.96,-6.53,0,7.63,1)
 box(11.38,21.4,-8.96,-8.78,0,7.63,0)
 box(13.4,19.4,-6.73,-6.54,0,4.46,1)
 box(11.38,19.4,-6.7,-6.52,4.2,7.63,1)
 box(19.4,21.38,-8.78,-6.52,4.21,4.45,2)
 box(11.38,21.4,-8.96,1.14,7.63,7.83,1)
 box(11.38,21.4,-6.52,1.13,4.44,4.45,2)
 box(16,21.4,-6.52,1.13,4.21,4.44,0)
 box(11.22,11.45,-6.52,1.09,4.45,7.63,1)
 box(21.28,21.47,-8.96,1.19,4.2,7.66,77)
 box(11.38,21.28,1,1.19,4.45,7.63,77)
 box(11.48,13.3,-8.78,-8.74,2.26,2.32,17)
 for(const x of [14.2,16.6,19.1])box(x-.033,x+.033,-8.78,-8.73,1.54+(x-13.4)*.74,2.36+(x-13.4)*.74,17)
 // Enamel, stainless front, fluted kick, six pans and a rolled rail.
 box(18.9,19.73,-4.36,-.14,4.45,5.48,4)
 box(18.81,18.915,-4.33,-.17,4.6,5.39,77)
 box(18.76,19.78,-4.41,-.09,5.41,5.5,39)
 box(18.74,18.8,-4.36,-.14,5.37,5.41,17)
 box(18.88,18.92,-4.33,-.17,4.55,4.575,28)
 box(18.83,19.68,-4.33,-2.61,5.5,5.57,6)
 for(let i=0;i<6;i++){
  const x=19.05+.388*(i%2),y=-4.026+.548*Math.floor(i/2)
  box(x-.18,x+.18,y-.25,y+.25,5.55,5.6,4)
  // Shape the ridges left by a spatula in each pan.
  const cream=(a,b)=>{
   const u=a/4-1,v=b/9-1
   const rise=abs(u)===1||abs(v)===1?0:Math.pow((1-u*u)*(1-v*v),.34)
   return [x+.158*u,y+.232*v,5.599+rise*(.058+.021*cos(v*17+2.3*u+i)+.009*sin(7*u+i))]
  }
  for(let a=0;a<8;a++)for(let b=0;b<18;b++)
   quad(cream(a,b),cream(a+1,b),cream(a+1,b+1),cream(a,b+1),78+i)
 }
 for(const y of [-4.33,-2.61])for(const x of [18.84,19.62])box(x-.016,x+.016,y-.016,y+.016,5.53,6.01,6)
 box(18.8,19.69,-4.36,-2.58,6,6.055,39)
 box(18.805,18.835,-4.31,-2.63,5.977,6.006,17)
 for(let j=0;j<6;j++){
  const y=-1.89+.152*j
  cylinder(19.26,y,5.5,5.605,.04,7,.056,10)
  cylinder(19.26,y,5.605,5.61,.046,3,.046,10)
 }
 // Espresso machine, steam wand, cup rails and stoneware.
 box(18.92,19.62,-.99,-.22,5.5,5.58,6)
 box(19.34,19.62,-.99,-.22,5.56,6.01,4)
 box(18.93,19.65,-1.02,-.19,5.82,6.04,39)
 box(18.93,19.65,-1.02,-.19,6.04,6.07,6)
 for(let i=0;i<2;i++){
  const y=-.81+i*.38
  cylinder(19.12,y,5.75,5.84,.077,6)
  box(18.87,19.13,y-.027,y+.027,5.75,5.8,9)
  cylinder(19.11,y,5.58,5.67,.045,7,.065)
  for(let j=0;j<3;j++)box(18.916,18.94,y-.082+.066*j,y-.046+.066*j,5.93,5.97,j?7:28)
 }
 cylinder(19.06,-.27,5.61,5.82,.012,6)
 for(const z of [5.26,6.27,6.93]){
  box(20.96,21.28,-4.64,.18,z,z+.056,4)
  box(20.94,20.98,-4.63,.18,z-.015,z+.015,17)
  for(let i=0;i<16;i++){
   const y=-4.44+i*.284
   cylinder(21.11,y,z+.055,z+.26+(i%3)*.06,.082,i%4===1?8:5,.082,8)
   cylinder(21.11,y,z+.26+(i%3)*.06,z+.29+(i%3)*.06,.084,6,.084,8)
  }
 }
 for(const x of [13.25,17.92])for(const y of [-4.32,-2.32,-.32]){
  cylinder(x,y,6.99,7.64,.012,4)
  cylinder(x,y,6.96,7.06,.105,8)
  cylinder(x,y,6.77,6.99,.285,5,.1,18)
  cylinder(x,y,6.73,6.78,.26,17,.278,18)
 }
 // A continuous neon cone over the tiles, no directional signage.
 function neon(x,z,X,Z,id){
  const k=.017/Math.hypot(X-x,Z-z),dx=(Z-z)*k,dz=(x-X)*k
  quad([x-dx,.967,z-dz],[X-dx,.967,Z-dz],[X+dx,.967,Z+dz],[x+dx,.967,z+dz],id)
 }
 for(let i=0;i<32;i++){
  const a=i*PI/32,b=(i+1)*PI/32
  neon(16+.41*cos(a),6.32+.41*sin(a),16+.41*cos(b),6.32+.41*sin(b),84)
 }
 neon(15.56,6.27,16.44,6.27,17)
 for(const s of [-1,1])neon(16+.35*s,6.2,16,5.41,17)
 neon(15.75,5.99,16.22,5.86,17)
 neon(15.87,5.72,16.31,6.09,17)
 // Low table by the black vinyl sofa.
 cylinder(14.55,-2,4.45,4.52,.3,4)
 cylinder(14.55,-2,4.5,4.94,.053,6)
 cylinder(14.55,-2,4.91,4.98,.49,39,.49,24)
 cylinder(14.55,-2,4.98,5.08,.054,7,.071)
 // A reflected strip leads around the return corridor.
 box(5.18,10.95,11.95,11.995,8.48,8.53,18)
 box(10.91,10.98,10.52,16.65,8.48,8.53,18)
 box(7.28,11.06,10,10.24,8,11.45,0)
 // A triptych rhythm of leaded panes, also visible above the bottle racks.
 for(let i=0;i<9;i++){
  const x=1.94*(i-4)
  box(x-.94,x+.94,-9.88,-9.79,4.27,7.23,4)
  box(x-.88,x+.88,-9.79,-9.77,4.34,7.16,75)
  box(x-.94,x+.94,-9.8,-9.69,4.24,4.3,6)
 }
 for(let i=0;i<6;i++){
  const y=.54+1.6*(i-2.5)
  box(15.51,15.57,y-.76,y+.76,2.77,3.98,75)
 }
 for(const x of layout.podiums)for(let i=0;i<3;i++){
  const w=.96-i*.19,d=.74-i*.19,z=.18*i
  box(x-w,x+w,-.86-d,-.86+d,z,z+.146,4)
  box(x-w,x+w,-.86-d,-.86+d,z+.146,z+.18,39)
  for(const s of [-1,1]){
   const y=-.86+s*d
   box(x-w+.06,x+w-.06,y-.009,y+.009,z+.106,z+.124,17)
   box(x+w*s-.009,x+w*s+.009,-.86-d+.06,-.86+d-.06,z+.106,z+.124,17)
  }
 }
 // Two folded, counter-twisted blades on a concrete plinth. Each successive
 // section rotates its broad face, leaving a narrow exposed bronze edge.
 const [sx,sy]=layout.sculpture
 box(sx-1.11,sx+1.11,sy-1.11,sy+1.11,-5,-4.88,4)
 box(sx-1.2,sx+1.2,sy-1.2,sy+1.2,-4.88,-4.38,1)
 box(sx-.8,sx+.8,sy-.8,sy+.8,-4.38,-4.32,4)
 for(const s of [-1,1]){
  const sections=[[.18,0,.43,0],[.57,.82,.39,.7],[.78,1.51,.59,1.28],[.48,2.08,.44,2.38],[.65,2.71,.47,3.01],[1,3.36,.135,3.69]]
  let last
  for(const [r,h,w,a] of sections){
   const b=a*.92-.87,x=sx+s*r*cos(b),y=sy+s*r*sin(b)
   const edge=(u,v)=>[x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),-4.33+h*(s===1?1:.89)]
   const pts=[edge(w,.061),edge(-w,.061),edge(-w,-.061),edge(w,-.061)]
   if(last)for(let i=0;i<4;i++){
    const j=(i+1)%4
    quad(last[i],last[j],pts[j],pts[i],i%2?8:76)
   }
   last=pts
  }
  quad(...last,8)
  for(const v of [-1,1]){
   cylinder(sx+.94*s,sy+.94*v,-4.38,-4.34,.102,5)
   cylinder(sx+.94*s,sy+.94*v,-4.34,-4.33,.069,17)
  }
 }
 const dress=typeof summerRooms==='function'?summerRooms:require('./summer.js')
 dress(layout.summer,{quad,box,cylinder})
 const wash=typeof washrooms==='function'?washrooms:require('./washroom.js')
 wash(layout.wc,{quad,box,cylinder,leaf(id,by){slideId=id;slideBy=by}})
 return out.subarray(0,end)
}
if(typeof module!=='undefined')module.exports=extendVenue

;

const $=i=>document.getElementById(i), c=$('view'),g=c.getContext('webgl2',{alpha:false,antialias:false});
async function boot(){
if(!g)throw Error('This experience requires a browser with WebGL 2')
const vs=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float index;
layout(location=3) in vec2 uv0;out vec2 st;out vec3 P,N;flat out highp int material;
layout(location=4) in vec3 offset;
layout(location=5) in vec2 turn;
uniform vec3 eye,rightV,upV,front;

uniform highp vec3 show;uniform highp float slide[12],streams[7];
uniform vec4 consoleData[3];
uniform bool gardenRig;
uniform vec4 swingMotion;
uniform vec2 size;
uniform highp int pass;uniform highp float mirrorZ;
void main(){
 st=uv0;P=position/480.;N=normal/126.;int I=int(index);
 if(I>=94&&I<=97)P.xy+=vec2(.055,.027)*sin(2.4*P.z+P.x+show.x*1.22);
 // Opaque panels carry door number and travel instead of texture coordinates.
 if(I>=118&&I<=124){
  float remaining=streams[I-118];
  if(remaining<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
  float spout=P.z>4.?9.055:1.055;
  P.z=mix(spout,P.z,smoothstep(0.,.11,1.-remaining));
  P.z-=.32*(1.-smoothstep(0.,.12,remaining))*smoothstep(spout-.13,spout,P.z);
 }
 if((I<36||I>=102&&I<=117)&&st.x>0.02){
  int doorId=clamp(int(round(st.x*32.))-1,0,11);
  P.x+=(st.y-.5)*3.*slide[doorId];
 }
 // Small UV tags identify rotating labels and the two banks of LED meters.
 if(I<36 && st.x>0. && st.x<.02){
   int tag=int(round(st.x*256.));
   bool pano=P.z>4.;
   vec4 state=consoleData[gardenRig?2:(pano?1:0)];
   if(tag==1){
     vec2 hub=(pano?vec2(0.,7.856):vec2(0.,9.206))+vec2(.068+mix(-1.222,1.222,st.y),0.);
     float a=st.y>.5?state.x:state.y;
     mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a));
     P.xy=hub+r*(P.xy-hub);
     N.xy=r*N.xy;
   }else if(st.y>(tag==2?state.w:state.z)) I=5;
 }
 if(gardenRig){
   P=vec3(16.94,-30.46,-5.)+vec3(-P.x,9.206-P.y,P.z-.68);
   N.xy=-N.xy;
 }
 // Raise the slats together for a brief wash of morning light.
 if(I==10 && abs(P.x+5.21)<.077 && P.z>8.7 && P.z<12.57){
   float openAmount=show.z;
   P.z=mix(P.z,12.56,.86*openAmount);
 }
 if(I>=192){
   // Each chain pivots at a ceiling pin. Its lower end follows the frame.
   I-=192;
   vec2 pivot=16.*st;
   mat2 rot=mat2(swingMotion.w,swingMotion.z,-swingMotion.z,swingMotion.w);
   P.xz=pivot+rot*(P.xz-pivot);
   N.xz=rot*N.xz;
 }else if(I>=128){
   P.x+=swingMotion.x;
   if(I!=128+58)P.z+=swingMotion.y; // Keep the shadow on the floor.
 }else if(I>=40 && I<74 && I!=58){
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
 material=I;
 vec3 v=P;if(pass==1)v.z=2.*mirrorZ-v.z;
 vec3 q=v-eye;float zoom=clamp(.685*size.y/size.x,1.,1.52);float w=dot(q,front);
 gl_Position=vec4(dot(q,rightV)*zoom*1.13,dot(q,upV)*zoom*1.13*size.x/size.y,1.0008*w-.076,w);
 if(I==19)gl_Position.z=.99999*w;
}`;
const fs=`#version 300 es
precision highp float;
in vec2 st;in vec3 P,N;flat in highp int material;
uniform vec4 swingMotion;
out vec4 frag;
uniform vec4 pal[40];uniform highp int pass;uniform highp float mirrorZ;
uniform vec2 size;uniform vec3 eye,front;
uniform sampler2D marquee,mirrorMap,grain,ink,surface,detail,leather,furniture,finishMap;
float noise(vec2 p){return texture(grain,p/256.).r;}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
uniform vec2 panoRhythm;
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
 p-=vec3(18.2,0.,4.);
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
uniform vec2 glassCue; // Main beat within the phrase, smoothed intensity.
#define mainBeat glassCue.x
// Fixed lead tracery. The backlight travels behind the glass over 32 beats.
vec3 leaded(vec3 p,float grain){
 bool bar=p.x>12.;
 float a=bar?p.y-.54:p.x;
 float spacing=bar?1.6:1.94;
 vec2 q=vec2(a/spacing,(p.z-(bar?3.375:5.75))/(bar?1.21:2.82));
 float panel=floor(q.x+(bar?0.:.5));
 q.x=fract(q.x+(bar?0.:.5))-.5;
 q.y*=bar?.86:1.54;
 q.x+=.12*sin(2.4*panel);
 float r=length(q),angle=atan(q.y,q.x);
 vec2 grid=vec2(r*5.25,angle*1.90986+.38*floor(r*5.25));
 vec2 edge=abs(fract(grid)-.5);
 float lead=1.-smoothstep(.428,.495,max(edge.x,edge.y));
 float hue=hash(floor(grid)+panel*47.);
 vec3 color=hue<.32?vec3(.023,.16,1.3):hue<.53?vec3(.8,.014,.134):
            hue<.82?vec3(1.,.049,.009):vec3(1.,.48,.064);
 float wave=.5+.5*cos(panel*.74-mainBeat*.19635);
 float kick=pow(max(0.,cos(6.283185*mainBeat)),6.);
 float bloom=smoothstep(.15,.97,wave);
 color=mix(color,vec3(1.,.012,.012),(.38+.45*kick)*bloom*glassCue.y);
 return color*lead*(.51+grain)*(.042+glassCue.y*(.24+bloom*(1.33+.67*kick)))+.007;
}
// Evening silhouettes in two planes, with individual lit windows and parallax.
vec3 city(vec3 E,vec3 D,float t){
 vec2 slope=D.xz/max(D.y,.075);
 float horizon=exp(-abs(slope.y-.045)*4.6);
 float clouds=noise(slope*vec2(4.,17.)+t*.009);
 vec3 c=mix(vec3(.028,.069,.18),vec3(.87,.41,.26),horizon*.7);
 c+=vec3(.11,.18,.27)*clouds;
 for(int i=0;i<2;i++){
  vec2 q=E.xz+slope*((i==0?106.:45.)+16.8-E.y);
  float block=i==0?15.:12.;
  float id=floor(q.x/block);
  float h=(i==0?8.:2.)+hash(vec2(id,float(i)))*(i==0?13.:6.);
  float u=fract(q.x/block);
  float roof=h+step(.63,u)*step(u,.81)*1.6+step(.16,u)*step(u,.18)*4.;
  vec2 win=q/vec2(1.9,2.4);
  vec2 pane=fract(win);
  vec3 wall=i==0?vec3(.105,.102,.164):vec3(.026,.039,.079);
  float light=step(.73,hash(floor(win)))*step(.62,pane.x)*step(.49,pane.y)*step(q.y,h-1.);
  wall+=light*vec3(.84,.44,.17);
  c=mix(c,wall,1.-smoothstep(roof-.13,roof+.13,q.y));
 }
 return c;
}
// Geometry and projected colour share the same stained glass coordinates.
vec3 sunGlass(vec2 q){
 vec2 p=q-vec2(-13.65,13.07);
 float ring=length(p*vec2(.73,1.))+.16*sin(p.x*2.7);
 float arc=length((p-vec2(-1.73,.67))*vec2(.76,1.));
 float pane=floor(ring*2.9)+floor(arc*1.78);
 vec3 tint=mix(vec3(.26,.05,1.),vec3(1.,.092,.27),step(1.,mod(pane,3.)));
 if(mod(pane,3.)<.5)tint=vec3(1.,.49,.084);
 if(ring<.7)tint=vec3(1.,.33,.047);
 float seam=min(abs(fract(ring*2.9)-.5),abs(fract(arc*1.78)-.5));
 return tint*(.24+.76*smoothstep(.014,.053,seam));
}
// Slatted canopy and foliage cast the same pattern into the spray and onto the floor.
float gardenSun(vec3 q,float t){
 vec2 p=q.xy+vec2(.51,-.32)*(-.24-q.z);
 float roof=smoothstep(.0,.32,min(min(p.x-14.28,19.59-p.x),min(p.y+31.88,-25.)));
 float slat=smoothstep(.055,.155,abs(fract((p.y+31.88)/.344)-.39));
 float leaves=noise(p*2.9+vec2(.05*sin(t*.71+p.y),.08*cos(t*.62)))+.37*noise(p*10.4);
 return mix(.28,1.,smoothstep(.46,.79,leaves))*mix(1.,.18+.82*slat,roof);
}
float sq(vec2 v){return dot(v,v);}
float sq(vec3 v){return dot(v,v);}
void main(){
 int I=material&127;
 if(I==100){frag=texture(marquee,st);return;}
 if(I>=118&&I<=124){
  float ripple=sin(P.z*84.+show.x*33.)*.08+sin(P.z*139.+show.x*56.)*.055;
  float glint=.32+.57*pow(abs(N.x+.12),4.)+ripple;
  frag=vec4(mix(vec3(.29,.42,.49),vec3(.91,.97,1.),glint),1.);
  return;
 }
 int accent=I>=74&&I<118?I:0;
 if(accent>0)I=5;
 if(I==64)discard;
 if(pass==1 && (P.z<mirrorZ+.006||P.y< -10.||(mirrorZ==0.&&P.z>7.66))) discard;
 if(I==58){
   float r=length(st*2.-1.);
   frag=vec4(.023,.014,.028,.64*(1.-smoothstep(.21,1.,r)));
   return;
 }
 vec3 E=eye;if(pass==1)E.z=2.*mirrorZ-E.z;
 vec3 D=normalize(P-E),n=normalize(N);if(dot(n,D)>0.)n=-n;
 vec3 L=normalize(vec3(-1.,.68,.382)),S=vec3(1.,.59,.27),red=vec3(1.,.037,.013);
 vec2 uv=gl_FragCoord.xy/size;
 // World lighting, but keep the leather grain locked to the moving cushions.
 vec3 rest=P;
 if(material>=128)rest.xz-=swingMotion.xy;
 vec2 p=abs(n.z)>.65?rest.xy:(abs(n.y)>.65?rest.xz:rest.yz);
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

 // Formwork seams, paired tie holes and vertical rain traces in metres.
 if((I==0||I==1)&&abs(n.z)<.65){
   vec2 panel=mod(p,vec2(2.4,1.2));
   vec2 edge=min(panel,vec2(2.4,1.2)-panel);
   float aa=min(.06,max(fwidth(p.x),fwidth(p.y)));
   float joint=1.-smoothstep(.002,.009+aa,min(edge.x,edge.y));
   float hole=1.-smoothstep(.013,.023+aa,length(edge-vec2(.29,.22)));
   float streak=noise(p*vec2(9.,.28))*.7+noise(p*vec2(39.,.62))*.3;
   float tone=hash(floor(p/vec2(2.4,1.2)));
   m.rgb=mix(m.rgb,vec3(dot(m.rgb,vec3(.3,.58,.12))),.53)
        *(.56+.24*tone+.64*streak)*(1.-(.34*joint+.65*hole)*(.025/(.025+aa)));
 }
 if(I==6||I==7)m.rgb*=.79+.41*noise(p*vec2(3.,195.));
 if(I==9)m.rgb*=.88+.34*det;
 float k=I<=5?clamp(.97+(f-.5)*2.65+(det-.5)*.51,.18,2.):1.;
 if(I==0||I==1)k=mix(1.,k,.44);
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
 retryFile('berlin.bin?v=a464e5e1a373',path=>unpack(path,42,14)),
 retryFile('berlin-props.bin?v=7040ccd45eb5',unpack),
 retryFile('cast.bin?v=d28c0c4dfd70',path=>unpack(path,1,16)),
 picture('ink.webp?v=5e429fa56e38'),picture('surface.jpg?v=dbb2032ead0e'),picture('detail.jpg?v=177f06603e80'),picture('leather.jpg?v=f2fe24e015f7'),picture('furniture.jpg?v=ca958fd46508'),picture('finish.jpg?v=ed8c2a6fb6b5'),picture('nightshift.webp?v=ac0fa9a9cfd0')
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
const [shell,props,cast,atlas,surface,detail,leather,furniture,finishMap,wardrobe]=await assets
// Enamel sign on the front lip of the canopy. Use the existing static draw call.
const venue=extendVenue(shell,Berlin.annex)
const swingMesh=buildSwing(props,Haven.find(p=>p.model==='sofa_02'),Berlin.swing)
const bytes=new Uint8Array(venue.length+swingMesh.length+6*14)
bytes.set(venue)
bytes.set(swingMesh,venue.length)
const face=new DataView(bytes.buffer,venue.length+swingMesh.length)
for(const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]].entries()){
 const k=i*14
 face.setInt16(k,Math.round((u-.5)*4.16*480),true)
 face.setInt16(k+2,Math.round(-39.81*480),true)
 face.setInt16(k+4,Math.round((-2.15+.52*v)*480),true)
 face.setInt8(k+7,-126);face.setUint8(k+9,100)
 face.setUint16(k+10,u*65535,true);face.setUint16(k+12,v*65535,true)
}
// Separate the translucent print layer from the opaque venue before upload.
const transparent=i=>i===36||i===90||(i&127)===58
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
// The exported turntables, nearfields, mixer and cables form one run.
const gear=gardenGear(packed)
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
const plate=document.createElement('canvas')
plate.width=1024;plate.height=128
const ctx=plate.getContext('2d')
ctx.fillStyle='#141413';ctx.fillRect(0,0,1024,128)
ctx.fillStyle='#eeeada';ctx.font='900 92px Arial';ctx.textAlign='center'
ctx.fillText('NEVER BEEN',512,97)
ctx.fillStyle='#d3ff39'
for(const x of [90,868])for(let i=0;i<3;i++)ctx.fillRect(x+26*i,39,12,50)
bind(11,g.createTexture())
g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,plate)
g.generateMipmap(T);g.uniform1i(U('marquee'),11)
for(const [unit,name,picture] of [[4,'surface',surface],[7,'leather',leather],[8,'furniture',furniture],[5,'detail',detail],[9,'finishMap',finishMap]]){
 bind(unit,g.createTexture())
 if(unit===5)g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
 g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,picture)
 g.generateMipmap(T);g.uniform1i(U(name),unit)
}
g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.BROWSER_DEFAULT_WEBGL)
// Night Shift UVs use the original glTF top-left origin.
bind(12,g.createTexture())
g.texImage2D(T,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,wardrobe)
par(g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
g.generateMipmap(T)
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
 if(pass===2&&x>7&&y< -14&&z<0&&gear.count){
   g.uniform1i(U('gardenRig'),1)
   g.drawArrays(g.TRIANGLES,gear.first,gear.count)
   g.uniform1i(U('gardenRig'),0)
 }
 g.bindVertexArray(propVAO)
 for(const {model,first,count,instances,n} of batches){
   g.bindBuffer(g.ARRAY_BUFFER,instances)
   g.vertexAttribPointer(4,3,g.FLOAT,false,20,0)
   g.vertexAttribPointer(5,2,g.FLOAT,false,20,12)
   g.drawArraysInstanced(g.TRIANGLES,first,count,n)
 }
 g.bindVertexArray(null)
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
 function frame(cam,figures,t,beat,consoles,lift=0,lighting,panoBeat=0,panoPower=0,swing,mainBeat=0,streams){
  ;[x,y,z,yaw,pitch]=cam
  actors.prepare(figures,cam,t,beat,c.width/c.height,lift,lighting)
  g.useProgram(main);g.uniform3f(U('show'),t,beat,lift)
  g.uniform4f(U('swingMotion'),swing.x,swing.z,swing.s,swing.c)
  const phase=mainBeat%64
  // Leave the panes dark between phrases. Ramp up for the sweep and
  // let the reflected colour decay over the last four beats.
  const gate=Math.max(0,Math.min(1,phase/3,(32-phase)/4))
  g.uniform2f(U('glassCue'),phase,gate*gate*(3-2*gate))
  g.uniform2f(U('panoRhythm'),panoBeat,panoPower)
  g.uniform4fv(U('wash'),lighting,0,4)
  g.uniform4fv(U('rig'),lighting,4,4)
  if(consoles)g.uniform4fv(U('consoleData[0]'),consoles)
  g.uniform1fv(U('slide[0]'),Berlin.wc.travel)
  g.uniform1fv(U('streams[0]'),streams)
  render()
 }
 onresize=resize;resize();ClubLive({canvas:c,frame})
 $('load').classList.add('ready');$('load').setAttribute('aria-hidden','true')
}
boot().catch(err=>{console.error(err);$('load').textContent='Could not load the club. '+err.message})
