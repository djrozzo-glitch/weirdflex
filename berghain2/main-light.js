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
 float z=p.z-(p.y< -17.2?4.:0.);
 vec3 q=p*vec3(.058,.046,.092)+time*vec3(.009,-.003,.002);
 float a=textureLod(vapor,q*.32,0.).r;
 float b=textureLod(vapor,q*.83+vec3(0.,a*.037,time*.004),0.).r;
 float h=z-2.35+1.6*(a-.5);
 return smoothstep(.25,.78,.68*a+.32*b)/(1.+.39*h*h);
}
vec3 smoke(vec3 color,vec3 e,vec3 p,float time,float light){
 bool upper=e.y< -17.2;
 if(e.y>12.25||(!upper&&e.y< -10.)||e.x>11.4||e.z<(upper?4.:.1))return color;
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
