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
