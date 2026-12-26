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
