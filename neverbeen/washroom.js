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
