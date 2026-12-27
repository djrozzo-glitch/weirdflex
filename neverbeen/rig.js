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
