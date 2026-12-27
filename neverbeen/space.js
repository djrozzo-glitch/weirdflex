// Speaker centres follow the front and rear stacks in berlin.py.
const stacks=[[[4.05,8.91,2.6],[-4.05,8.91,2.6],[5.42,-4.14,2],[-5.42,-4.14,2]],
 [[-4.37,8.01,9.4],[4.27,8.01,9.4]],[[14.6,-29.72,-3.6],[19.28,-29.72,-3.6]]]
function bearing(x,y,yaw,px,py){
 const u=px-x,v=py-y
 return (u*Math.cos(yaw)-v*Math.sin(yaw))/Math.hypot(u,v,1)
}
function speakerField(hall,x,y,z,yaw){
 let pan=0,total=0,nearest=Infinity
 for(const [px,py,pz] of stacks[hall]){
  const distance=Math.hypot(px-x,py-y,pz-z-1.6)
  const weight=1/(3+distance*distance)
  pan+=bearing(x,y,yaw,px,py)*weight
  total+=weight
  nearest=Math.min(nearest,distance)
 }
 const near=1/(1+(nearest/4)**2)
 if(hall===0&&x>11&&z>=0){
  const door=z>.1?[13.4,-7.62]:[11.23,y>1?4.5:-2.2]
  return {pan:.58*bearing(x,y,yaw,...door),gain:.9,send:.12}
 }
 const outside=hall===0&&(z< -2.5||x>11||y< -10)
 return {pan:outside?.58*bearing(x,y,yaw,y< -38?0:x>11?11.5:z<0?-9.2:9.2,y< -38?-38:x>11?-30:z<0?-19:-10):pan/total*(.42+.41*near),
  gain:.86+.31*near,send:(hall===2?.028:hall?.082:.15)*(1-.68*near)}
}
function clubSpace(ac,bus,filter,outputs){
 const target=(param,value,s=.085)=>param.setTargetAtTime(value,ac.currentTime,s)
 function gain(value=0){const g=ac.createGain();g.gain.value=value;return g}
 function tone(type,f,q=.7){
  const n=ac.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n
 }
 // Preserve the stereo master and mix quiet, filtered lateral wall returns.
 const rigs=outputs.map((out,i)=>{
  const balance=ac.createStereoPanner(),level=gain(.92),send=gain()
  out.connect(balance).connect(level).connect(filter)
  out.connect(send)
  for(const side of [-1,1]){
   const delay=ac.createDelay(.2),pan=ac.createStereoPanner()
   delay.delayTime.value=(i?.031:.053)+side*.009
   pan.pan.value=side*.82
   const damp=tone('lowpass',i?4100:2900)
   send.connect(delay).connect(damp).connect(pan).connect(filter)
   damp.connect(gain(i?.19:.31)).connect(delay)
  }
  return {balance,level,send}
 })
 const ambience=gain(),voices=gain(),air=gain(),talk=ac.createStereoPanner(),hush=tone('lowpass',2100)
 voices.connect(hush).connect(talk).connect(ambience)
 air.connect(ambience);ambience.connect(bus)
 let chatter,playing=false,session=0,last=-1,previous,steps=0,nextGlass=0,side=1
 const loops=[]
 function play(buffer,dest,pan=0,level=1,rate=1,loop=false,offset=0){
  const src=ac.createBufferSource(),stereo=ac.createStereoPanner()
  src.buffer=buffer;src.loop=loop;src.playbackRate.value=rate;stereo.pan.value=pan
  src.connect(stereo).connect(gain(level)).connect(dest)
  src.start(0,offset)
  if(loop)loops.push(src)
 }
 function buffer(seconds,sample){
  const b=ac.createBuffer(1,Math.floor(seconds*24000),24000)
  const data=b.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=sample(i/24000)
  return b
 }
 const noise=()=>Math.random()*2-1
 const shoe=buffer(.26,t=>Math.min(1,t*280)*(.43*Math.sin(6.283*t*(125-150*t))*Math.exp(-25*t)+noise()*(.18*Math.exp(-62*t)+.023*Math.exp(-18*t))))
 const metal=buffer(.51,t=>Math.min(1,t*400)*Math.exp(-12*t)*(.32*Math.sin(1460*t)+.19*Math.sin(3523*t)+.053*Math.sin(8187*t)))
 const glass=buffer(.69,t=>Math.min(1,t*780)*Math.exp(-7*t)*(.33*Math.sin(8104*t)+.16*Math.sin(16732*t)+.1*Math.sin(27677*t)))
 let steam
 function start(){
  if(playing)return
  playing=true
  const id=++session
  for(const sign of [-1,1]){
   const wind=tone('lowpass',sign<0?450:720)
   wind.connect(air)
   play(buffer(3.2,noise),wind,.7*sign,1,1,true)
  }
  chatter??=fetch('murmur.mp3',{priority:'low'}).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b)).catch(()=>{chatter=null;return null})
  chatter.then(b=>{
   if(!b||!playing||id!==session)return
   play(b,voices,-.76,.73,.975,true)
   play(b,voices,.75,.73,1.023,true,9.2)
  })
 }
 // Two dry voices per exchange, in three-second slots. Only one conversation
 // can surface above the room bed. Walking away fades both halves together.
 let bank,loading=false,nextTry=0,current=null,quietUntil=0,enabled=false
 const history=new Map(),recent=[]
 function silence(){
  if(!current)return
  for(const {src,volume} of current.parts){
   target(volume.gain,0,.035)
   src.stop(ac.currentTime+.17)
  }
  current=null
 }
 function overhear(t,x,y,z,yaw,circles){
  if(!enabled||!circles)return
  const area=Berlin.zone(x,y,z),listener={x,y,z}
  const distance=p=>Math.hypot(p.x-x,p.y-y)
  const audible=p=>Math.abs(p.z-z)<.55&&!Berlin.wall(listener,p)
  if(current){
   const {group,parts,end}=current
   if(t>=end)current=null
   else if(group.zone!==area||distance(group)>4.4||!audible(group))silence()
   else for(const {volume,pan,actor} of parts){
    const d=distance(actor)
    target(volume.gain,audible(actor)?.62*Math.min(1,Math.max(0,(4.1-d)/2.9))**1.5:0,.07)
    target(pan.pan,.85*bearing(x,y,yaw,actor.x,actor.y))
   }
   return
  }
  if(t<quietUntil)return
  let group,range=3.65
  for(const c of circles){
   if(area!==c.zone||distance(c)>range||!audible(c))continue
   const last=history.get(c)
   if(last&&t-last.time<65)continue
   group=c;range=distance(c)
  }
  if(!group)return
  if(!bank){
   if(!loading&&t>=nextTry){
    loading=true
    fetch('asides.mp3',{priority:'low'}).then(r=>r.arrayBuffer()).then(b=>ac.decodeAudioData(b))
     .then(b=>{bank=b}).catch(()=>{nextTry=ac.currentTime+60}).finally(()=>{loading=false})
   }
   return
  }
  if(range>2.65)return
  const last=history.get(group)
  const line=[group.line,1,3,7,0,2,6].find(id=>id!==last?.line&&!recent.includes(id))
  recent.push(line);if(recent.length>3)recent.shift()
  history.set(group,{time:t,line})
  const reply=[2.6,2.8,2.55,2.4,2.55,1.52,2.6,2.6][line]
  const parts=group.people.slice(0,2).map((actor,k)=>{
   const src=ac.createBufferSource(),pan=ac.createStereoPanner(),volume=gain()
   src.buffer=bank
   src.connect(pan).connect(volume).connect(ambience)
   src.start(t+.08+k*reply,line*6+k*3,2.95)
   return {src,pan,volume,actor}
  })
  current={parts,group,end:t+reply+3.1}
  quietUntil=t+10
 }
 function update(x,y,z,yaw,walking,circles){
  start()
  const t=ac.currentTime
  if(t-last<.03)return
  last=t
  overhear(t,x,y,z,yaw,circles)
  if(previous&&previous[0]===x&&previous[1]===y&&previous[2]===z&&previous[3]===yaw&&t<nextGlass){if(!walking)steps=0;return}
  rigs.forEach(({balance,level,send},i)=>{
   const field=speakerField(i,x,y,z,yaw)
   target(balance.pan,field.pan)
   target(level.gain,field.gain)
   target(send.gain,field.send)
  })
  const zone=Berlin.zone(x,y,z),wc=zone>=7&&zone<=8,outdoor=zone===0||zone===6
  let nearest=Infinity,bar
  for(const [,px,py,pz] of Berlin.barStaff){
   const d=Math.hypot(px-x,py-y,3*(pz-z))
   if(d<nearest){nearest=d;bar=[px,py]}
  }
  const desk=bearing(x,y,yaw,...bar)
  target(voices.gain,zone===11||zone===12?.027:wc?.043:outdoor?.115:.076+.156/(1+(nearest/4)**2),.32)
  target(hush.frequency,wc?680:outdoor?1740:2350,.22)
  target(talk.pan,desk*.48/(1+(nearest/5)**2))
  target(air.gain,outdoor?.078:.006,.5)
  if(wc||nearest>=4.2)nextGlass=t+1
  else if(t>nextGlass){
   if(zone===10){
    steam??=buffer(1.7,t=>noise()*.13*Math.min(1,t*6,(1.7-t)*4)*(.78+.18*Math.sin(t*35)))
    play(steam,ambience,bearing(x,y,yaw,19.1,-.6),.16/(1+.35*nearest))
    play(glass,ambience,desk,.066/(1+.19*nearest),1.69)
   }else play(glass,ambience,desk,.092/(1+.24*nearest),.75+Math.random()*.55)
   nextGlass=t+3+Math.random()*6
  }
  const travel=previous?Math.hypot(x-previous[0],y-previous[1]):0
  previous=[x,y,z,yaw]
  if(!walking||travel>.95){steps=0;return}
  steps+=travel
  if(steps>=.8){
   steps-=.8;side*=-1
   const rate=.91+Math.random()*.16
   play(shoe,ambience,side*.14,.175,rate)
   if(z> -5&&z<0||z>0&&z<8&&z!==4.45&&z!==4||z>8&&z<11.65)play(metal,ambience,side*.16,.096,rate)
  }
 }
 function stop(){
  silence();playing=false
  for(const src of loops.splice(0))src.stop(ac.currentTime+.25)
 }
 return {update,stop,volume(value){enabled=value>0;if(!enabled)silence();target(ambience.gain,value,.055)},reset(){silence();quietUntil=0;previous=null;steps=0;nextGlass=ac.currentTime+1}}
}
