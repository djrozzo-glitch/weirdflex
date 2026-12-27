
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
 retryFile('berlin.bin',path=>unpack(path,42,14)),
 retryFile('berlin-props.bin',unpack),
 retryFile('cast.bin',path=>unpack(path,1,16)),
 picture('ink.webp'),picture('surface.jpg'),picture('detail.jpg'),picture('leather.jpg'),picture('furniture.jpg'),picture('finish.jpg'),picture('nightshift.webp')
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
