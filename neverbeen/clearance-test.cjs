const B=require('./berlin'),Rig=require('./rig'),R=require('./room')
const m=Buffer.from(require('./geometry')(require('zlib').gunzipSync(require('fs').readFileSync(__dirname+'/cast.bin')),16))
let k=4,meshes=[]
for(let i=0;i<14;i++){
 const n=m.readUInt32LE(k),l=m.readUInt32LE(k+4);k+=8
 const [v]=Rig.prepareMesh(i,m.subarray(k,k+n*16),new Uint16Array(m.buffer,m.byteOffset+k+n*16,l))
 const a=Buffer.from(v),points=[]
 for(let p=0;p<a.length;p+=16){
  const z=a.readInt16LE(p+4)/8192
  if(z>.50)points.push([a.readInt16LE(p)/8192,a.readInt16LE(p+2)/8192,z,a[p+13]*16,a[p+14]*16,a[p+15]/255])
 }
 meshes.push(points);k+=n*16+l*2
}
const assert=require('node:assert/strict')
// Check both detail levels against local counter edges and raised deck equipment.
const surfaces=[['coat',3.24,-21.14,-5,4],...B.barStaff,...R.consoles.map(({booth:b},i)=>['dj',b.x,b.y,b.z,i===1?1:0])]
const edge=[.31,.32,.32,.319,.319,.449,.269,.54,.375,.625,.49]
const top=[1.13,1.184,1.184,1.184,1.184,1.17,1.165,1.05,1.072,1.073,1.072]
const width=[1.33,1.38,1.38,1.38,1.38,1.27,.83,1.56]
const b=new Float32Array(Rig.count*16)
function check(n,h,time,customer=false){
 const [name,x,y,z]=surfaces[n],axis=[0,5,6,8,9,10].includes(n)?1:0
 Rig.pose(h,time,Rig.weights(h),b)
 for(const lod of [0,1]){
  for(const [X,Y,Z,i,j,w] of meshes[h.style*2+lod]){
   const at=q=>b[q+12]+b[q]*X+b[q+4]*Y+b[q+8]*Z
   const d=(at(i+axis)*(1-w)+at(j+axis)*w-(axis?y:x))*(n===10?1:-1)
   if(d<edge[n]-(customer?0:.01)||customer&&d>width[n])continue
   const height=at(i+2)*(1-w)+at(j+2)*w-z
   const limit=n>=8&&d>[.60,.77,.69][n-8]?1.27:top[n]
   if(!(height>=limit))assert.fail(`${name} LOD ${lod}, style ${h.style}, height ${height} below ${limit}`)
  }
 }
}
for(const [n,[name,x,y,z,style]] of surfaces.entries()){
 const h={id:n===0?-410:n<8?-299-n:-199-n,x,y,z,style,yaw:n===10?0:[0,5,6,8,9].includes(n)?Math.PI:-Math.PI/2,staff:n<8,dj:n>=8}
 if(h.staff)h.worktop=top[n]
 for(let t=0;t<80;t++){
  h.beat=t*.27
  check(n,h,t*.157)
 }
}
const o=require('./outings')(B)
for(const [id,t] of o.trips){
 const slot=t.steps.find(a=>a.action==='order')
 for(let u=0;u<5.6;u+=.06){
  const h={...o.sample(id,slot.start-t.offset+u),id:-id-1,style:2+(id+Math.floor(id/7))%5,beat:0}
  check(t.server+1,h,0,true)
 }
}
console.log('PASS staff, DJs and customers clear work surfaces at both detail levels')
