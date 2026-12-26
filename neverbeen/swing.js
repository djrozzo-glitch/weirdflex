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
