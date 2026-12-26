// Only the host accepts actions. Every timestamp on the wire is in the host's monotonic clock.
const ClubRoom=(()=>{
 const now=()=>performance.now()
 const limit=15, alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>alphabet[b%32]).join('')
 const clean=(s,max)=>typeof s==='string'?Array.from(s.replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,max).join(''):''
 const valid=s=>typeof s==='string'&&s.length===10&&[...s].every(ch=>alphabet.includes(ch))
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
 const booth=Object.freeze({x:0,y:10.14,z:.68,yaw:Math.PI,dance:0})
 const near=p=>!!p&&p.z===.68&&Math.abs(p.x)<2.78&&p.y>=10.03&&p.y<=11
 const waitingSpots=Array.from({length:limit-1},(_,index)=>{
  const side=index%2?1:-1,back=index<8
  const offset=back?.82+.60*Math.floor(index/2):1.22+.69*Math.floor((index-8)/2)
  return {x:side*offset,y:back?10.79:10.16,z:.68,yaw:Math.PI+side*.49,dance:0}
 })
 const panorama=Object.freeze({x:0,y:8.96,z:8,yaw:Math.PI,dance:0})
 const garden=Object.freeze({x:16.94,y:-31.49,z:-5,yaw:0,dance:0})
 const consoles=[
  {name:'Main Floor',booth,near,waitingSpots},
  {name:'Upstairs',booth:panorama,
   near:p=>!!p&&p.z===8&&Math.abs(p.x-panorama.x)<3.05&&p.y>=8.62&&p.y<=9.6,
   waitingSpots:waitingSpots.map((_,i)=>{
    const side=i%2?1:-1
    const dist=i<8?.77+.62*Math.floor(i/2):1.09+.62*Math.floor((i-8)/2)
    return {...panorama,x:panorama.x+side*dist,y:i<8?9.47:8.79,yaw:Math.PI+side*.49}
   })},
  {name:'Garten',booth:garden,
   near:p=>!!p&&p.z===-5&&Math.abs(p.x-garden.x)<2.33&&p.y>=-32.32&&p.y<=-31.25,
   waitingSpots:waitingSpots.map((_,i)=>({
    ...garden,x:garden.x+(i%2?1:-1)*(.59+.49*Math.floor((i%8)/2)),y:i<8?-32.1:-31.45
   }))}
 ]
 function position(d,t){
  const p=d.pos+(d.on?Math.max(0,t-d.at)*.001*d.rate:0)
  return d.loop&&p>=d.loop.end?d.loop.start+(p-d.loop.start)%(d.loop.end-d.loop.start):p
 }
 const deck=(track,on,at)=>({track,on,at,pos:0,rate:1,gain:.85,bass:0,mid:0,high:0,filter:0,loop:null,pads:[null,null,null,null]})
 // Each listener advances the same bar grid using the host clock. No per-frame packets.
 function automate(stage,hall,tracks,time,resume=false){
  const artist=hall?'rozzo':'Sigma Lib',bpm=hall===2?128:hall?126:140
  const list=tracks.flatMap((t,i)=>t.artist===artist&&t.duration?[i]:[])
  if(list.length<2)return
  if(hall===2)list.push(...list.splice(0,2))
  const {mix}=stage
  const level=mix.decks.map((d,i)=>d.on?d.gain*Math.sin((i?mix.fade:1-mix.fade)*Math.PI/2):0)
  const side=level[1]>level[0]?1:0
  const auto=stage.auto={list,bpm,side}
  if(resume&&level[side]>.001){
   // Fade out the quieter deck before reusing it, including after a manual blend.
   auto.release={time,fade:mix.fade,deck:{...mix.decks[side]}}
  }else{
   mix.decks[0]=deck(list[0],true,time)
   mix.decks[0].rate=bpm/tracks[list[0]].bpm
   plan(stage,tracks,time)
  }
 }
 function plan({auto,mix},tracks,time){
  const {list,bpm,side}=auto,d=mix.decks[side],song=tracks[d.track]
  const bar=240000/bpm,idx=list.indexOf(d.track)
  const bars=idx<0?0:Math.floor((song.duration-(song.offset||0))*song.bpm/240)
  const next=list[(idx+1)%list.length]
  const incoming=deck(next,false,time)
  incoming.rate=bpm/tracks[next].bpm
  mix.decks[1-side]=incoming
  mix.fade=side
  // Leave the outro tail outside the blend. Align both decks to a whole bar.
  const cursor=position(d,time)*song.bpm/240
  const remaining=bars-Math.ceil(cursor)
  const length=idx<0?8:remaining>=20?16:Math.max(2,Math.min(8,remaining-2))
  const start=remaining>=20?Math.floor((bars-length-1)/4)*4:Math.ceil(cursor)+1
  auto.start=time+(Math.max(start,Math.ceil(cursor))-cursor)*bar
  auto.end=auto.start+length*bar
  if(auto.start-time>25000)incoming.lazy=true
 }
 function advance(stage,tracks,time){
  const {auto,mix}=stage
  if(!auto||stage.dj)return false
  let changed=false
  if(auto.release){
   const {time:at,fade,deck:old}=auto.release,d=mix.decks[auto.side]
   const f=clamp((time-at)/2000,0,1)
   mix.fade=fade+(auto.side-fade)*f
   for(const k of ['bass','mid','high','filter','gain'])d[k]=old[k]*(1-f)+(k==='gain' ? .85 : 0)*f
   if(f<1)return true
   const t=tracks[d.track],rate=auto.bpm/t.bpm
   if(d.loop||d.rate!==rate||position(d,at+2000)>=t.duration-(t.offset||0)){
    d.pos=position(d,at+2000)
    if(t.duration)d.pos%=t.duration-(t.offset||0)
    d.at=at+2000;d.rate=rate;d.loop=null
   }
   delete auto.release
   plan(stage,tracks,at+2000)
   changed=true
  }
  // Catch up after a suspended tab, always anchoring to the scheduled transition.
  for(;;){
   const {side,start,end}=auto
   const out=mix.decks[side],incoming=mix.decks[1-side]
   if(incoming.lazy&&time>=start-25000){delete incoming.lazy;changed=true}
   if(time<start)return changed
   incoming.on=true;incoming.at=start
   if(time<end){
    const x=(time-start)/(end-start)
    mix.fade=side?1-x:x
    // Exchange bass around the middle so the kicks don't stack.
    incoming.bass=-18*clamp(1.5-3*x,0,1)
    out.bass=-18*clamp(3*x-1.5,0,1)
    return true
   }
   incoming.bass=0
   auto.side=1-side
   plan(stage,tracks,end)
   changed=true
  }
 }
 function authority(tracks,ground,clock=now){
  const people=new Map(), links=new Map()
  let changed=true,serial=0
  const born=clock()
  const dual=!!ground.hallAt
  const wc=ground.wc,doors=wc?.cubicles.map(c=>c.initial)
  const lastSlide=doors?.map(()=>-Infinity)
  const stages=Array.from({length:dual?consoles.length:1},(_,i)=>({
   dj:null,queue:[],mix:{decks:[deck((2*i)%tracks.length,true,born),deck((2*i+1)%tracks.length,false,born)],fade:0}
  }))
  if(dual)stages.forEach((s,i)=>automate(s,i,tracks,born))
  const role=id=>stages.findIndex(s=>s.dj===id||s.queue.includes(id))
  const roster=()=>[...people.values()]
  function all(msg){for(const link of links.values())link.send(msg)}
  function snapshot(){
   for(const stage of stages)advance(stage,tracks,clock())
   // Addresses come from the established data channels, never from a guest's profile.
   const addresses=Object.fromEntries([...links].map(([id,l])=>[id,l.address]))
   const state=dual?{stages,doors:doors?.slice()}:stages[0]
   all({t:'state',people:roster(),...state,addresses,now:clock()});changed=false
  }
  function promote(hall){
   const s=stages[hall],desk=consoles[hall]
   s.dj=null
   while(s.queue.length){
    const id=s.queue.shift(),p=people.get(id)
    if(desk.near(p)){s.dj=id;Object.assign(p,desk.booth);break}
   }
  }
  function release(id){
   const hall=role(id)
   if(hall===-1)return
   const s=stages[hall]
   s.queue=s.queue.filter(q=>q!==id)
   if(s.dj===id){
    promote(hall)
    if(dual&&!s.dj)automate(s,hall,tracks,clock(),true)
   }
  }
  function leave(id){
   if(!links.delete(id))return
   people.delete(id);release(id);snapshot()
  }
  function join(profile,send,close=()=>{},address=''){
   if(people.size>=limit){send({t:'error',message:'Room full. Limit 15 people'});return null}
   const id=++serial
   const nick=clean(profile?.name,18)||'Guest'
   const same=roster().some(p=>p.name===nick)
   const spot=Array.from({length:15},(_,j)=>j).find(s=>!roster().some(p=>p.spot===s))
   const p={id,name:same?nick+' · '+id:nick,style:Number.isInteger(profile?.style)?clamp(profile.style,0,5):0,spot,
    x:[0,-1.38,1.38,-2.74,2.74][spot%5],y:-9.75+Math.floor(spot/5)*1.12,z:0,yaw:0,dance:0,mic:false}
   if(ground.spawn)Object.assign(p,ground.spawn(spot))
   const t=clock()
   people.set(id,p);links.set(id,{address,send,close,seen:t,chat:-500,window:t,count:0})
   send({t:'welcome',id,now:t});snapshot()
   return id
  }
  function recv(id,m){
   const link=links.get(id),p=people.get(id)
   if(!link||!m||typeof m!=='object')return
   const t=clock()
   if(t-link.window>=1000){link.window=t;link.count=0}
   if(++link.count>85)return
   link.seen=t
   if(m.t==='ping'&&Number.isFinite(m.sent)){link.send({t:'pong',sent:m.sent,now:t});return}
   if(m.t==='coat'&&ground.cloakroom){
    if(ground.cloakroom(p)&&p.seat==null&&role(id)<0){
     p.ticket=p.ticket?null:101+p.spot
     changed=true;tick()
    }
    return
   }
   if(m.t==='seat'&&ground.seats){
    if(m.id===null){
     if(p.seat==null)return
     delete p.seat
    }else{
     const b=Number.isInteger(m.id)&&ground.seats[m.id]
     if(!b||p.seat!=null||role(id)>=0||!Number.isFinite(ground.seatDistance(p,b))||
        roster().some(q=>q.seat===b.id)||ground.resting?.(b.id,t*.001)){
      link.send({t:'blocked',message:'Seat unavailable'});return
     }
     Object.assign(p,{seat:b.id,x:b.X,y:b.Y,yaw:b.yaw,dance:0})
    }
    changed=true;tick();return
   }
   if(p.seat!=null&&['move','dance','booth','order','slide'].includes(m.t))return
   if(m.t==='refill'&&wc){
    const tap=wc.tapAt(p)
    if(!tap||stages.some(s=>s.dj===id)||t-(link.lastSip??-Infinity)<650)return
    p.cup={kind:0,left:3}
    p.refill={tap:tap.id,at:t}
    changed=true;tick();return
   }
   if(ground.barAt&&(m.t==='order'||m.t==='sip')){
    if(m.t==='order'){
     if(p.cup||!ground.serves(ground.barAt(p),m.kind)){
      link.send({t:'blocked',message:'Order at the counter with an empty hand.'});return
     }
     delete p.refill
     if(m.kind===0)p.waterCup=true
     p.cup={kind:m.kind,left:3}
    }else{
     if(!p.cup||t-(link.lastSip??-Infinity)<650)return
     link.lastSip=t
     p.cup=p.cup.left>1?{...p.cup,left:p.cup.left-1}:null
    }
    // Solo sessions have no periodic pose broadcast.
    changed=true;tick();return
   }
   if(m.t==='slide'&&wc){
    const c=wc.nearDoor(p),k=c?.id
    if(!c||k!==m.id||typeof m.open!=='boolean'||m.open===doors[k]||t-lastSlide[k]<480)return
    if(!m.open&&roster().some(q=>wc.threshold(c,q))){
     link.send({t:'blocked',message:'Step back from the doorway.'});return
    }
    if(wc.stall(p)!==k&&roster().some(q=>wc.stall(q)===k)){
     link.send({t:'blocked',message:'Stall occupied'});return
    }
    doors[k]=m.open;lastSlide[k]=t
    all({t:'doors',doors:doors.slice()})
    return
   }
   if(m.t==='move'){
    if(![m.x,m.y,m.yaw].every(Number.isFinite))return
    // The client identifies the storey. Derive the actual foot height from the venue.
    const z=ground(m.x,m.y,Number.isFinite(m.z)?m.z:p.z,doors)
    if(!Number.isFinite(z))return
    if(wc){
     const old=wc.stall(p),next=wc.stall({...m,z})
     if(next!==old&&next>=0&&!doors[next])return
    }
    p.x=m.x;p.y=m.y;p.z=z;p.yaw=m.yaw%(Math.PI*2);changed=true
    const hall=role(id)
    if(hall>=0&&!consoles[hall].near(p)){release(id);snapshot()}
   }else if(m.t==='mic'){
    if(typeof m.on==='boolean'&&p.mic!==m.on){p.mic=m.on;snapshot()}
   }else if(m.t==='dance'){
    if(!stages.some(s=>s.dj===id)&&Number.isInteger(m.d)&&m.d>=0&&m.d<=5){p.dance=m.d;changed=true}
   }else if(m.t==='say'){
    const text=clean(m.text,180)
    if(text&&t-link.chat>=420){link.chat=t;all({t:'say',id,name:p.name,text})}
   }else if(m.t==='booth'){
    // Derive the target from the host's validated pose. One guest has at most one role.
    const hall=ground.deckHall?ground.deckHall(p):dual?ground.hallAt(p):0
    if(hall<0){link.send({t:'blocked',message:'Enter a dance hall to take the decks.'});return}
    if((m.hall!==undefined&&m.hall!==hall)||role(id)!==-1)return
    const s=stages[hall],desk=consoles[hall]
    if(!s.dj){
     advance(s,tracks,t);delete s.auto
     for(const d of s.mix.decks)delete d.lazy
     s.dj=id;Object.assign(p,desk.booth)
    }
    else{
     const spot=desk.waitingSpots.find(a=>!s.queue.some(q=>{
      const other=people.get(q)
      return Math.hypot(a.x-other.x,a.y-other.y)<.29
     }))
     if(!spot)return
     Object.assign(p,spot);s.queue.push(id)
    }
    snapshot()
   }else if(m.t==='release'){
    const hall=role(id)
    if(hall<0||(m.hall!==undefined&&m.hall!==hall))return
    release(id);snapshot()
   }else if(m.t==='mix'){
    const hall=role(id)
    if(hall<0||stages[hall].dj!==id||!consoles[hall].near(p)||(dual&&m.hall!==hall))return
    const {mix}=stages[hall]
    const {key,value:v,side}=m
    if(!Number.isFinite(v)||![0,1].includes(side))return
    const d=mix.decks[side]
    if(key==='track'&&Number.isInteger(v)&&tracks[v]){
     Object.assign(d,deck(v,false,t))
    }else if(key==='pad'&&Number.isInteger(m.index)&&m.index>=0&&m.index<4){
     const old=d.pads[m.index]
     if(v<0)d.pads[m.index]=null
     else if(old===null)d.pads[m.index]=clamp(v,0,3600)
     else{d.pos=old;d.at=t+120;d.loop=null;d.on=true}
    }else if(['play','rate','cue','seek','sync','loop'].includes(key)){
     // Transport commands carry an absolute anchor, so a late listener never starts at zero.
     const at=t+120
     d.pos=position(d,at);d.at=at
     if(key==='play')d.on=!!v
     if(key==='cue'){d.on=false;d.pos=0;d.loop=null}
     if(key==='seek'){d.pos=clamp(v,0,3600);d.loop=null}
     if(key==='loop'){
      if(d.loop)d.loop=null
      else if(v>0&&v<=3600){
       const bar=240/tracks[d.track].bpm,local=d.pos%v
       const start=Math.max(0,Math.min(v-bar,Math.floor(local/bar)*bar))
       d.loop={start,end:Math.min(v,start+bar)}
       d.pos=local
      }
     }
     if(key==='rate')d.rate=clamp(v,.8,1.2)
     if(key==='sync'){
      d.loop=null
      const other=mix.decks[1-side],bpm=tracks[d.track].bpm,ref=tracks[other.track].bpm
      d.rate=clamp(ref*other.rate/bpm,.8,1.2)
      if(other.on){
       const beats=position(other,at)*ref/60
       d.pos=(4*Math.floor(d.pos*bpm/240)+beats%4)*60/bpm
       d.on=true
      }
     }
    }else if(key==='fade')mix.fade=clamp(v,0,1)
    else if(key==='filter')d.filter=clamp(v,-1,1)
    else if(key==='gain')d.gain=clamp(v,0,1)
    else if(['bass','mid','high'].includes(key))d[key]=clamp(v,-24,9)
    else return
    all({t:'mix',hall,mix})
   }
  }
  function tick(){
   for(const [id,l] of links)if(id!==1&&clock()-l.seen>45000){leave(id);l.close()}
   if(changed){all({t:'poses',people:roster()});changed=false}
  }
  // Only the local session may attach the host's address and update their profile.
  function publishHost(address,profile){
   const host=people.get(1)
   host.name=clean(profile.name,18)||'Host'
   if(Number.isInteger(profile.style))host.style=clamp(profile.style,0,5)
   links.get(1).address=address
   snapshot()
  }
  return {join,recv,leave,tick,publishHost,size:()=>people.size}
 }
 // Enter immediately with a local authority. An invitation adds transport to
 // that same authority so the clock, decks, seats and local player never reset.
 function connect({room,profile,event}){
  const hub=room===undefined?authority(Tracks,Berlin.ground):null
  let peer,conn,id,delta=0,best=Infinity,done=false,ready=false,interval,deadline,retry,last=now()
  let publishing=false
  const transfers=new Set()
  const download=!hub&&ClubLibrary.receiver(send,song=>tell('library',{song}))
  const tell=(type,data={})=>{if(!done)event({t:type,...data})}
  function stop(){
   if(done)return
   done=true;clearTimeout(deadline);clearTimeout(retry);clearInterval(interval)
   try{conn?.close();peer?.destroy()}catch{}
  }
  function fail(message){
   if(done)return
   if(hub){
    if(!publishing)return
    publishing=false;clearTimeout(deadline);deadline=null
    const old=peer;peer=null
    try{old?.destroy()}catch{}
    tell('inviteError',{message})
   }else{stop();event({t:'error',message})}
  }
  function send(m){if(done)return
   if(hub)hub.recv(id,m)
   else if(conn?.open)conn.send(m)
  }
  function receive(m){
   if(!m||done)return
   last=now()
   if(m.t==='song'||m.t==='chunk'){
    try{download(m)}catch{fail('Could not receive room tracks. Please rejoin.')}
    return
   }
   if(m.t==='error'){fail(m.message);return}
   if(m.t==='pong'){
    const rtt=last-m.sent
    if(rtt<best+5){best=Math.min(best,rtt);delta=m.now-(last+m.sent)*.5}
    return
   }
   if(m.t==='welcome'){id=m.id;delta=m.now-last}
   if(m.t==='state'&&id&&!ready){
    ready=true;clearTimeout(deadline)
    tell('joined',{id,room})
   }
   if(ready)event(m)
  }
  function host(c){
   if(done||!ready){c.close();return}
   if(hub.size()>=limit){c.on('open',()=>c.send({t:'error',message:'Room full. Limit 15 people'}));return}
   let guest=null
   const write=packet=>{if(c.open)c.send(packet)}
   const transfer=ClubLibrary.sender(write)
   const timer=setTimeout(()=>{if(!guest)c.close()},10000)
   function drop(){clearTimeout(timer);transfers.delete(transfer);if(guest){hub.leave(guest);guest=null}}
   c.on('data',m=>{
    if(done)return
    if(!guest&&m?.t==='hello'){
     guest=hub.join(m.profile,msg=>{
      write(msg)
      if(msg.t==='welcome'){transfers.add(transfer);transfer.hello()}
     },()=>c.close(),c.peer)
    }else if(guest&&m?.t==='receipt')transfer.ack(m)
    else if(guest)hub.recv(guest,m)
   })
   c.on('close',drop);c.on('error',drop)
  }
  async function dial(hostProfile){
   const key='berlin-gallery-v3-'+room
   if(done)return
   if(globalThis.loadClubNetwork){
    // A slow script load must not lock the invite button or restart a timed-out attempt.
    const timer=deadline=setTimeout(()=>fail('Loading multiplayer timed out. Please try again.'),20000)
    try{await globalThis.loadClubNetwork()}
    catch{
     if(timer===deadline)fail('Could not load multiplayer. Check your connection and try again.')
     return
    }
    if(done||timer!==deadline)return
    clearTimeout(timer)
   }
   try{
    if(!globalThis.Peer||!globalThis.RTCPeerConnection){fail('This browser does not support WebRTC. Try Chrome or Safari.');return}
    const current=peer=new Peer(hub?key:undefined,{debug:0,secure:true})
    deadline=setTimeout(()=>fail('Connection failed. Check your code and network or try another browser.'),20500)
    if(hub)peer.on('connection',c=>current===peer?host(c):c.close())
    peer.on('open',()=>{
     if(done||current!==peer)return
     clearTimeout(retry)
     if(ready){tell('signal',{online:true});return}
     if(conn)return
     if(hub){
      ready=true;publishing=false;clearTimeout(deadline)
      interval=setInterval(hub.tick,80)
      tell('hosting',{room})
      hub.publishHost(peer.id,hostProfile)
     }else{
      last=now()
      conn=peer.connect(key,{serialization:'json',reliable:true})
      conn.on('open',()=>{
       conn.send({t:'hello',profile})
       let n=0
       interval=setInterval(()=>{
        if(now()-last>26000){fail('Lost connection to the host. Please rejoin.');return}
        if(n++<6||n%12===0)send({t:'ping',sent:now()})
       },400)
      })
      conn.on('data',receive)
      conn.on('close',()=>fail('The host left or the connection dropped.'))
      conn.on('error',()=>fail('Could not join. Check your code and connection.'))
     }
    })
    peer.on('disconnected',()=>{
     if(done)return
     if(hub&&ready&&current===peer){
      tell('signal',{online:false})
      const reconnect=()=>{if(done||!peer.disconnected)return
       try{peer.reconnect()}catch{}
       retry=setTimeout(reconnect,5500)}
      retry=setTimeout(reconnect,2000)
     }
    })
    peer.on('error',e=>{
     if(done||ready||current!==peer)return
     fail(e.type==='peer-unavailable'?'Room not found. Check the code and ask the host to keep the tab open.':
      e.type==='unavailable-id'?'Code already in use. Try inviting again.':'Cannot reach PeerJS. Try again or switch networks.')
    })
   }catch{fail('Connection failed. Refresh the page.')}
  }
  queueMicrotask(()=>{
   if(done)return
   if(!hub){dial();return}
   hub.join(profile,m=>{
    if(done)return
    if(m.t==='welcome'){
     id=m.id
     tell('joined',{id,solo:true})
    }else event(m)
   })
  })
  function invite(hostProfile){
   if(!hub||!id||done||ready||publishing)return
   publishing=true
   room=code()
   dial(hostProfile)
  }
  function add(name,bpm,bytes){
   if(!hub||done||!id)return
   ClubLibrary.add(name,bpm,bytes)
   if(!ready)Tracks.at(-1).artist='My track'
   for(const transfer of transfers)transfer.more()
   tell('library',{song:Tracks.at(-1)})
  }
  return {send,stop,invite,add,peer:()=>peer,time:()=>now()+delta}
 }
 return {code,valid,limit,booth,near,consoles,position,advance,authority,connect}
})()
if(typeof module!=='undefined')module.exports=ClubRoom
