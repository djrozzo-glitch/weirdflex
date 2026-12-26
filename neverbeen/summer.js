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
