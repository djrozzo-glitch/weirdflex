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
