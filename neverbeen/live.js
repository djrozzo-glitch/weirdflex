// Beat numbers selected from low-frequency energy returns in the club masters.
// Only the audible Upstairs mix drives the windows, even from another floor.
function panoramaCue(mix,time,tracks,position){
 let opening=0
 for(let i=0;i<2;i++){
  const d=mix.decks[i],song=tracks[d.track]
  if(!d.on||!song?.lightCues)continue
  const beat=position(d,time)*song.bpm/60
  const weight=Math.min(1,d.gain*(i?mix.fade:1-mix.fade)*1.6)
  for(const cue of song.lightCues){
   const u=Math.max(0,Math.min(1,(beat-cue+4)/4,(cue+20-beat)/9))
   opening=Math.max(opening,weight*u*u*(3-2*u))
  }
 }
 return opening
}
// Follow the low-end returns marked in each track, including manual crossfades.
function crowdCue(mix,time,tracks,position){
 let level=0
 for(const [i,d] of mix.decks.entries()){
  const song=tracks[d.track]
  if(!d.on||time<d.at||!song?.lightCues)continue
  const beat=position(d,time)*song.bpm/60
  const gain=d.gain*(i?mix.fade:1-mix.fade)*Math.min(1,10**((d.bass??0)/20))
  for(const cue of song.lightCues){
   const q=beat-cue
   level=Math.max(level,gain*Math.min(1,(q+.75)/1.5,(10-q)/6))
  }
 }
 return Math.min(1,level*1.35)
}
function ClubLive({canvas,frame}){
 const {sin,cos,PI}=Math,wall=()=>performance.now()
 const colors=['#ff552d','#4c7bff','#b774ff','#36cda4','#f1e7ce','#ff579a','#c3ee56'],styles=['Night Shift DJ','Night Shift DJ II','Raver','Raver II','Baggy','Fashion','Jungle']
 const guest=()=>({x:0,y:-9.75,z:0,yaw:0,pitch:.055,dance:0,walk:false,stride:0})
 let cameraFloor=0,seatView=null,lowering=0
 let session=null,active=false,solo=false,isHost=false,self=guest(),myID,style=0,people=[],dj=null,queue=[],mix=null,mode='home',muted=false,preview=false
 let nextSend=0,lastPose='',msgTimeout,keys={},joy=[0,0],previewStart=0,lastFrame=0
 const remotes=new Map(),contacts=new Map()
 let shutters=0
 let stages=[],hall=0,autoTimer
 const desk=()=>ClubRoom.consoles[hall]
 const near=()=>desk().near(self)
 const stageOf=id=>stages.findIndex(s=>s.dj===id||s.queue.includes(id))
 const atDesk=id=>stages.some(s=>s.dj===id)
 let orbit=0,returnSpot=null,boothRequestedUntil=0
 const moves=['Dance','Groove','Hands up','Two-step','Shuffle','Wave']
 for(const [i,title] of moves.entries()){
  const b=document.createElement('button')
  b.textContent=i?title:'Stop';b.title=i?String(i)+' · '+title:'Stop dancing'
  b.onclick=()=>dance(i)
  $('dances').append(b)
 }
 const send=m=>session?.send(['mix','release','booth'].includes(m.t)?{...m,hall}:m)
 const now=()=>session?.time()??wall()
 const sound=clubAudio(toast),mixer=clubMixer(sound,send)
 const label=p=>p?.name||'Guest'
 const find=id=>people.find(p=>p.id===id)
 function toast(s,duration=3200){
  $('msg').hidden=false;$('msg').textContent=s
  clearTimeout(msgTimeout);msgTimeout=setTimeout(()=>$('msg').hidden=true,duration)
 }
 function rotate(dx,dy){
  if(self.dance)orbit+=dx*.009
  else{self.yaw+=dx*.0046;self.pitch=Math.min(1.3,Math.max(-1.3,self.pitch-dy*.0046))}
 }
 const mouseLook=clubLook(canvas,()=>active&&!held(),rotate)
 function resetInput(){mouseLook.release();keys={};contacts.clear();joy=[0,0]}
 const sym=(id,key)=>$(id).querySelector('use').setAttribute('href','#'+key)
 document.querySelectorAll('.bars').forEach(el=>{
  for(let i=0;i<11;i++){const bar=document.createElement('i');bar.style.setProperty('--n',i);el.append(bar)}
 })
 try{$('nick').value=localStorage.getItem('phase-nick')||'';style=+localStorage.getItem('neverbeen-nightshift-fit')||0;if(!colors[style])style=0}catch{}
 function look(n){
  style=n;$('styleName').textContent=styles[n]
  Array.from($('looks').children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===style)))
 }
 for(let i=0;i<colors.length;i++){
  const el=document.createElement('button');el.type='button';el.style.setProperty('--dye',colors[i])
  el.setAttribute('aria-label',styles[i]);el.onclick=()=>look(i);$('looks').append(el)
 }
 look(style)
 function togglePreview(){
  preview=!preview
  if(preview){
   sound.open();sound.mute(false);sound.start(wall);sound.distance(0,-4)
   const d={at:wall(),pos:0,rate:1,gain:.65,bass:0,mid:0,high:0}
   previewStart=d.at
   sound.set({decks:[{...d,on:true,track:0},{...d,on:false,track:1}],fade:0})
  }else sound.stop()
  $('listen').classList.toggle('on',preview);sym('listen',preview?'silent':'sound')
  $('listen').querySelector('span').textContent=preview?'Stop preview':'Preview set'
 }
 $('listen').onclick=togglePreview
 function menu(code=''){
  isHost=false;mode='setup'
  $('setup').hidden=false;$('lobby').classList.add('setup')
  $('enter').before($('profile'))
  $('profile').disabled=false
  $('enter').disabled=false;$('enter').textContent='Join friends'
  $('error').textContent='';$('code').value=code
 }
 $('start').onclick=()=>{
  if(session||mode!=='home')return
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  isHost=false
  session=ClubRoom.connect({profile:{name:$('nick').value.trim()||'Guest',style},event:receive})
 }
 $('join').onclick=()=>menu()
 function resetLink(){history.replaceState(null,'',location.pathname+location.search)}
 function cancel(){
  session?.stop();session=null;ClubLibrary.clear();mode='home';resetLink()
  $('lobby').classList.remove('setup');$('setup').hidden=true
 }
 $('cancel').onclick=cancel
 function parseCode(s){return s.trim().split('#room=').pop().toUpperCase().replace(/[\s-]/g,'')}
 function invited(){
  if(location.hash.startsWith('#room=')&&!active){session?.stop();session=null;menu(parseCode(location.hash))}
 }
 invited();window.addEventListener('hashchange',invited)
 function profile(fallback){
  const name=$('nick').value.trim()
  try{localStorage.setItem('phase-nick',name);localStorage.setItem('neverbeen-nightshift-fit',style)}catch{}
  return {name:name||fallback,style}
 }
 $('setup').onsubmit=e=>{
  e.preventDefault()
  if(session)return
  const room=parseCode($('code').value)
  if(!ClubRoom.valid(room)){$('error').textContent='Enter the 10-character code or paste a link.';return}
  if(preview)togglePreview()
  sound.open();sound.mute(muted)
  $('error').textContent='';$('enter').disabled=true;$('enter').textContent='Connecting…'
  $('profile').disabled=true
  session=ClubRoom.connect({room,profile:profile('Guest '+room.slice(-3)),event:receive})
 }
 let voice,lastNearby=''
 function voices({mic,pending,problem,near,talkers,connected}){
  const btn=$('voiceBtn'),toggle=$('micToggle'),status=$('micStatus')
  if(mic!==btn.classList.contains('armed'))sym('voiceBtn',mic?'micIcon':'micOff')
  btn.classList.toggle('armed',mic);btn.classList.toggle('talking',talkers.has(myID))
  btn.title=mic?'Mic on · V':'Voice chat · V'
  toggle.classList.toggle('armed',mic);toggle.setAttribute('aria-pressed',String(mic))
  function write(el,s){if(el.textContent!==s)el.textContent=s}
  write(toggle.querySelector('span'),mic?'Mute mic':pending?'Cancel':'Enable mic')
  status.classList.toggle('issue',!!problem)
  write(status,problem||(pending?'Allow microphone access in your browser':mic?
   (talkers.has(myID)?'Speaking':'Mic on')+' · Connected '+connected:
   muted||!+$('voiceLevel').value?'Voices muted':'Listening only'))
  for(const [id,p] of remotes)p.el.classList.toggle('talking',talkers.has(id))
  const key=JSON.stringify(near),list=$('neighbors')
  if(key!==lastNearby){
   lastNearby=key;list.replaceChildren()
   if(!near.length){
    const empty=document.createElement('small');empty.textContent='Nobody nearby';list.append(empty)
   }
   for(const p of near){
    const row=document.createElement('div'),name=document.createElement('span'),mute=document.createElement('button')
    row.className='bar';name.textContent=p.name
    name.title=p.mic?(p.linked?'Mic on':'Connecting…'):'Listening'
    mute.className='plain';mute.textContent=p.blocked?'Unmute':'Mute'
    mute.setAttribute('aria-label',mute.textContent+' · '+p.name)
    mute.onclick=()=>voice?.block(p.id)
    row.append(name,mute);list.append(row)
   }
  }
  near.forEach((p,i)=>list.children[i].classList.toggle('talking',talkers.has(p.id)))
 }
 function voiceVolume(){
  const v=+$('voiceLevel').value
  $('voicePercent').textContent=v+'%';voice?.level(v/100,muted)
 }
 $('voiceLevel').oninput=voiceVolume
 $('voiceBtn').onclick=()=>panel('voicePanel')
 $('closeVoice').onclick=()=>panel()
 $('micToggle').onclick=()=>voice?.toggle()
 const panels=['inviteBox','roster','songs','chatPanel','voicePanel','confirm']
 const wc=Berlin.wc
 let doors=wc?.cubicles.map(c=>c.initial),promptKey=''
 function receiveDoors(states,first=false){
  if(!wc||!Array.isArray(states)||states.length!==wc.travel.length)return
  const old=doors
  doors=states.slice()
  if(first)wc.travel.set(doors)
  for(let i=0;i<doors.length;i++)wc.closing[i]=!doors[i]&&wc.travel[i]>0
  // Reconcile an entrance crossed locally while a remote close was in flight.
  const c=wc.nearDoor(self)
  if(c&&old[c.id]&&!doors[c.id]&&wc.threshold(c,self)){
   self.y=c.y+(wc.stall(self)===c.id?-.41:.41)*c.s
   pose(true)
  }
  sound.distance(self.x,self.y,self.z)
 }
 function updateDoors(dt){
  const c=self.seat==null?wc.nearDoor(self):null
  let changed=false
  for(let i=0;i<doors.length;i++){
   const to=+doors[i],a=wc.travel[i]
   if(to===a)continue
   wc.travel[i]=a+Math.sign(to-a)*Math.min(dt/.42,Math.abs(to-a))
   if(!wc.travel[i])wc.closing[i]=false
   if(c?.id===i)changed=true
  }
  if(changed)sound.distance(self.x,self.y,self.z)
  const id=c?.id,busy=c&&wc.stall(self)!==id&&people.some(p=>p.id!==myID&&wc.stall(p)===id)
  const key=c?[id,doors[id],busy].join('/'):'-'
  if(key===promptKey)return
  promptKey=key
  const b=$('slide')
  b.hidden=!c
  if(!c)return
  b.disabled=!!busy
  b.querySelector('span').textContent=(busy?'Occupied':doors[id]?'Close':'Open')+' · '+String(id-wc.rooms[c.room].first+1).padStart(2,'0')
  b.classList.toggle('shut',!doors[id])
 }
 $('slide').onclick=()=>{
  const c=wc.nearDoor(self)
  if(!c||!active||held())return
  if(doors[c.id]&&wc.threshold(c,self)){toast('Step away from the door.');return}
  pose(true)
  send({t:'slide',id:c.id,open:!doors[c.id]})
  canvas.focus()
 }

 let sipUntil=0
 const streams=new Float32Array(Berlin.wc.taps.length)
 function barHUD(third){
  const cup=self.cup,hand=$('hand')
  const bar=Berlin.barAt(self)
  const refill=Berlin.wc.tapAt(self)
  const hideOrder=self.seat!=null||wall()<sipUntil||(!refill&&(!!cup||!bar))
  const label=refill?'Refill water':bar==='Eisbar'?'Order':'Order drink'
  if(!hideOrder&&$('orderLabel').textContent!==label)$('orderLabel').textContent=label
  if($('order').hidden!==hideOrder)$('order').hidden=hideOrder
  if($('sip').hidden!==!cup)$('sip').hidden=!cup
  const hide=third||held()||(!cup&&wall()>=sipUntil)
  hand.toggleAttribute("hidden",hide)
  if(!hide){
   const lift=Math.max(0,Math.sin(Math.PI*Math.max(0,sipUntil-wall())/800))
   const bob=self.walk?sin(self.stride)*3:sin(wall()*.002)*1.3
   hand.style.transform='translate('+(-20*lift)+'vw,'+(bob-13*lift*innerHeight/100)+'px) rotate('+(-4-19*lift+bob*.4)+'deg)'
  }
 }
 let lastZone=-1
 {
  panels.push('floors','barMenu')
  $('order').onclick=()=>{
   const at=Berlin.barAt(self)
   if(!active||held()||wall()<sipUntil)return
   if(Berlin.wc.tapAt(self)){
    pose(true);send({t:'refill'});canvas.focus();return
   }
   if(!at||self.cup)return
   $('barTitle').textContent=at
   menuAt(at)
   panel('barMenu')
   $('barList').firstElementChild.focus()
  }
  $('closeBar').onclick=()=>{panel();canvas.focus()}
  function menuAt(at){
   $('barList').replaceChildren()
   for(const [kind,[name,note,color]] of Berlin.drinks.entries()){
    if(!Berlin.serves(at,kind))continue
    const b=document.createElement('button')
    b.dataset.kind=kind
    b.style.setProperty('--drink',color)
    b.innerHTML='<i></i><span>'+name+'<small>'+note+'</small></span><kbd>'+(kind%3+1)+'</kbd>'
    b.onclick=()=>{
     if(!active||$('barMenu').hidden||self.cup)return
     panel();canvas.focus();pose(true);send({t:'order',kind})
    }
    $('barList').append(b)
   }
  }
  $('sip').onclick=()=>{
   if(!active||held()||!self.cup||wall()<sipUntil)return
   sipUntil=wall()+800
   send({t:'sip'});canvas.focus()
  }
  $('where').onclick=()=>panel('floors')
  $('hideFloors').onclick=()=>panel()
  for(const [i,[name,description,x,y,z,yaw,pitch]] of Berlin.stops.entries()){
   const b=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('small')
   if(i>=7)b.title=description
   title.textContent=name;detail.textContent=description;b.append(title,detail)
   b.onclick=()=>{
    panel()
    if(wall()<boothRequestedUntil||stageOf(myID)>=0){toast('End your set or leave the DJ queue first.');return}
    if(self.dance)dance(0)
    place({x,y,z,yaw,pitch});actions();canvas.focus()
   }
   if(i===3||i===5||i===6){
    const status=document.createElement('span')
    status.className='setInfo';status.id=i===6?'gardenSet':i===3?'mainSet':'panoSet'
    b.append(status)
   }
   $('destinations').append(b)
  }
 }
 function updateZone(){
  const next=Berlin.hallAt(self)
  if(next!==hall&&stageOf(myID)<0&&stages.length){
   hall=next;mixer.reset();syncDesk();peopleList();actions()
  }
  const position=Berlin.blend(self.x,self.y,self.z)
  const crossing=position>0&&position<1&&Berlin.zone(self.x,self.y,self.z)!==11
  const index=crossing?-1:Berlin.zone(self.x,self.y,self.z)
  if(crossing)$('where').style.setProperty('--share',Math.round(position*100)+'%')
  if(index===lastZone)return
  lastZone=index
  $('where').classList.toggle('crossing',crossing)
  $('zone').textContent=crossing?'Main Floor ⇄ Upstairs':Berlin.stops[index][0]
  for(const [i,b] of [...$('destinations').children].entries())b.setAttribute('aria-current',String(i===index))
 }
 function panel(id){
  const opening=id&&$(id).hidden
  $('session').classList.toggle('has-panel',!!opening)
  $('msg').hidden=true
  for(const key of panels)$(key).hidden=!(opening&&id===key)
  $('voiceBtn').setAttribute('aria-expanded',String(!$('voicePanel').hidden))
  resetInput()
  if(opening&&id==='chatPanel'){
   $('showChat').classList.remove('unread');$('say').focus();$('messages').scrollTop=$('messages').scrollHeight
  }else $('say').blur()
  $('share').setAttribute('aria-expanded',String(!$('inviteBox').hidden))
 }
 function consoleOpen(on){
  if(on){panel();resetInput()}
  $('mixer').hidden=!on;$('session').classList.toggle('mixing',on)
 }
 function inviting(busy,message=''){
  $('getLink').disabled=$('profile').disabled=busy
  $('getLink').textContent=busy?'Connecting…':'Get invite link'
  $('network').textContent=message
 }
 function social(room){
  solo=!room
  $('publish').hidden=!solo;$('inviteReady').hidden=solo
  $('roomID').textContent=room
  $('roomLink').value=solo?'':location.origin+location.pathname+'#room='+room
  $('invitePrivacy').textContent=isHost?'Anyone with the link can join. Keep this tab open to host.':'Anyone with the link can join. Share it only with people you know.'
  inviting(false)
  for(const name of ['who','voiceBtn','showChat'])$(name).hidden=solo
  const title=solo?'My tracks':'Room tracks'
  $('library').title=title;$('library').setAttribute('aria-label',title)
  $('songs').querySelector('b').textContent=title
  $('soloHelp').hidden=!solo;$('sharedHelp').hidden=solo
  $('addSong').textContent=solo?'Add track':'Add to room'
  $('instructions').firstElementChild.textContent=solo?'WASD · Move   G · Map':'WASD · Move   V · Voice'
  if(solo){
   $('uploadNotice').before($('profile'))
  }else{
   lastNearby=''
   voice=ClubVoice.create({session,id:myID,ac:sound.context(),ground:Berlin.ground,position:()=>self.dance?{...self,yaw:self.yaw+orbit}:self,update:voices,duck:sound.speech})
   voiceVolume()
  }
  library()
 }
 let admitted=false,admissionTimer
 function dismissEntry(){
  clearTimeout(admissionTimer)
  $('admission').hidden=true
 }
 $('skipEntry').onclick=()=>{dismissEntry();canvas.focus()}
 function admit(){
  admitted=true
  $('msg').hidden=true
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   toast('No photos · Wristband on',1800);return
  }
  $('admission').hidden=false
  admissionTimer=setTimeout(dismissEntry,3300)
 }
 $('coat').onclick=()=>{
  if(held()||!Berlin.cloakroom(self)||self.seat!=null)return
  pose(true);send({t:'coat'});canvas.focus()
 }
 function enter({room='',id,solo:local=false}){
  admitted=false;$('stub').hidden=$('coat').hidden=true;$('coat').querySelector('span').textContent='Check coat'
  autoTimer=setInterval(updateAuto,50)
  window.wfClubStart?.(local ? 'solo' : 'guest')
  active=true;mode='play';myID=id;self=guest();self.style=style;cameraFloor=0
  hall=0;stages=[];lastZone=-2;sipUntil=0
  seatView=null;lowering=0;sitPending=false;lastPose='';nextSend=0;people=[];mix=null;dj=null;queue=[];returnSpot=null;boothRequestedUntil=0
  $('lobby').hidden=true;$('session').hidden=false
  if(room)history.replaceState(null,'','#room='+room)
  $('messages').replaceChildren();$('showChat').classList.remove('unread')
  $('say').value=''
  sound.start(now,true);sound.distance(self.x,self.y,self.z);resetInput()
  social(room)
  canvas.focus()
  toast(local?'Walk straight in. Invite friends anytime from the top left.':'You’re in. Use chat or enable your mic to talk nearby.',4700)
 }
 function leave(message){
  dismissEntry()
  window.wfClubEnd?.()
  const room=$('roomID').textContent
  clearInterval(autoTimer)
  voice?.stop();voice=null
  session?.stop();session=null;active=false;solo=false;mode='home';mix=null;stages=[];hall=0;dj=null;queue=[]
  mixer.reset();sound.stop();sound.clear();ClubLibrary.clear();mixer.refresh();$('import').reset();$('fileStatus').textContent='';$('addSong').disabled=false;resetInput();panel();consoleOpen(false)
  remotes.clear();$('labels').replaceChildren();$('session').hidden=true;$('lobby').hidden=false
  $('msg').hidden=true
  $('roomLink').value='';$('roomID').textContent=''
  $('messages').replaceChildren();$('say').value=''
  if(message){menu(room);$('error').textContent=message}
  else cancel()
 }
 function peers(players){
  for(const p of players){
   if(p.id===myID){
    self.name=p.name;self.style=p.style;self.waterCup=p.waterCup
    if(self.ticket!==p.ticket){
     self.ticket=p.ticket
     $('stub').hidden=!p.ticket
     $('stub').querySelector('b').textContent=p.ticket||''
     $('coat').querySelector('span').textContent=p.ticket?'Get coat':'Check coat'
     toast(p.ticket?'Coat checked · No. '+p.ticket:'Coat returned',2200)
    }
    if(dj===myID)$('djName').textContent='DJ '+p.name
    if(p.seat!==self.seat){
     self.seat=p.seat;sitPending=false
     if(p.seat!=null){
      Object.assign(self,{x:p.x,y:p.y,yaw:p.yaw,pitch:0,dance:0,walk:false})
      // Start looking between the two pillars, even from the end cushion.
      const seat=Berlin.seats[p.seat]
      if(seat?.name==='Swing')self.yaw=Math.atan2(-seat.x,-3.4-seat.y)
      resetInput()
     }
     actions()
    }
    if((p.cup?.left!==self.cup?.left||p.cup?.kind!==self.cup?.kind)){
     const old=self.cup
     self.cup=p.cup
     if(p.cup){
      const {kind,left}=p.cup,[name,,color]=Berlin.drinks[kind]
      if(kind===0&&left===3&&p.refill&&now()-p.refill.at<1400){
       toast('Water refilled',1400)
       const rise=43*(3-(old?.left||0))
       $('liquid').animate([{transform:'translateY('+rise+'px)'},{transform:'translateY(0)'}],850)
       $('surface').animate([{opacity:0},{opacity:0,offset:.87},{opacity:.55}],850)
      }
      else if(!old)toast(name+' · Enjoy!',1400)
      $('sipText').textContent=name+(kind===3?' · Eat ':' · Sip ')+left+'/3'
      $('hand').dataset.kind=kind
      $('hand').dataset.left=left
      $('hand').style.setProperty('--drink',color)
      $('surface').style.opacity=left===3 ? .55 : 0
      $('liquid').setAttribute('y',String(36+(3-left)*43))
     }else if(old?.kind===0)toast('Empty cup · Refill at a WC sink',3000)
     else if(old)toast(old.kind===3?'Gelato finished':'Drink finished',1300)
    }
    continue
   }
   if(!remotes.has(p.id)){
    const el=document.createElement('span');$('labels').append(el)
    remotes.set(p.id,{...p,el,stride:0})
   }
  }
  for(const [id,p] of remotes)if(!players.some(a=>a.id===id)){p.el.remove();remotes.delete(id)}
  people=players
 }
 // Run even when the canvas is hidden. Timestamps, not timer counts, drive the mix.
 function updateAuto(){
  if(!active)return
  const time=now()
  stages.forEach((s,i)=>{
   if(!s.auto||(!s.auto.release&&time<s.auto.start-25000))return
   const before=playing(s.mix)
   if(!ClubRoom.advance(s,Tracks,time))return
   sound.set(s.mix,i)
   if(before!==playing(s.mix)){setInfo(i);if(i===hall)syncDesk()}
  })
 }
 function playing(state){
  return state.decks.filter((d,i)=>d.on&&d.gain>0&&(i?state.fade>.012:state.fade<.988))
   .map(d=>Tracks[d.track]?.name||'Loading…').join(' × ')
 }
 function setInfo(index){
  const s=stages[index],title=playing(s.mix)
  const row=$(['mainSet','panoSet','gardenSet'][index])
  row.textContent=(s.dj?'DJ '+label(find(s.dj)):ClubRoom.consoles[index].artist)+' · '+(title||'Paused')
  row.classList.toggle('on',!!title)
 }
 function syncDesk(){
  const s=stages[hall]
  dj=s.dj;queue=s.queue;mix=s.mix
  sound.focus(hall);mixer.update(mix)
  const title=playing(mix)
  $('track').textContent=title||'Paused'
  $('now').classList.toggle('paused',!title)
  const who=dj?'DJ '+label(find(dj)):desk().artist+' · Auto mix'
  $('artist').textContent=who+' · '+desk().name
  {
   $('session').classList.toggle('panorama',hall===1)
   $('mixer').querySelector('.air').textContent=desk().name
   $('booth').title=desk().name+' · E'
  }
 }
 function peopleList(){
  $('count').textContent=people.length+' / 15';$('roster').replaceChildren()
  for(const p of people){
   const el=document.createElement('div'),index=stageOf(p.id),stage=stages[index]
   const role=stage?(stage.dj===p.id?'DJ':'#'+(stage.queue.indexOf(p.id)+1)):''
   el.textContent=p.name+(p.id===myID?' (you)':'')+(p.id===1?' · host':'')+
    (role?' · '+role+' · '+ClubRoom.consoles[index].name:'')
   $('roster').append(el)
  }
  $('line').textContent=queue.length?'Up next · '+label(find(queue[0])):''
 }
 function receive(m){
  if(m.t==='error'){
   if(active)leave(m.message)
   else{ClubLibrary.clear();session=null;menu($('code').value);$('error').textContent=m.message}
  }
  if(m.t==='joined'){enter(m);return}
  if(!active)return
  if(m.t==='inviteError'&&solo){
   inviting(false,m.message)
   if($('inviteBox').hidden)toast('Invite failed. Open Invite to try again.')
   return
  }
  if(m.t==='hosting'&&solo){
   isHost=true
   social(m.room)
   window.wfClubHost?.()
   if($('inviteBox').hidden)toast('Your invite is ready. Tap Invite to share it.')
   return
  }
  if(m.t==='library'){library();if(m.song)toast((solo?'Added · ':'Added to room · ')+m.song.name);return}
  if(m.t==='signal'){
   $('network').textContent=m.online?'':'Reconnecting. New friends may need to wait.'
   if(!m.online)toast('Waiting to reconnect.')
   return
  }
  if(m.t==='doors')receiveDoors(m.doors)
  if(m.t==='blocked'){boothRequestedUntil=0;sitPending=false;toast(m.message)}
  if(m.t==='poses'){peers(m.people);voice?.sync(people)}
  if(m.t==='state'){
   const first=!people.length,previous=dj,oldQueue=queue
   if(!first){
    const fresh=m.people.find(p=>!find(p.id)),gone=people.find(p=>!m.people.some(n=>n.id===p.id))
    if(fresh)toast(fresh.name+' joined the club')
    if(gone)toast(gone.name+' left the club')
   }
   peers(m.people)
   receiveDoors(m.doors,first)
   stages=(m.stages||[m]).map(s=>structuredClone({dj:s.dj,queue:s.queue,mix:s.mix,auto:s.auto}))
   stages.forEach((s,i)=>{ClubRoom.advance(s,Tracks,now());sound.set(s.mix,i);setInfo(i)})
   const assigned=stageOf(myID)
   if(assigned>=0)hall=assigned
   syncDesk()
   if(first){Object.assign(self,find(myID));cameraFloor=self.z;sound.distance(self.x,self.y,self.z)}
   if(dj===myID&&previous!==myID){
    atBooth()
    $('djName').textContent='DJ '+label(self);consoleOpen(true);$('msg').hidden=true
   }else if(previous===myID&&dj!==myID){consoleOpen(false)
    restoreSpot()
    toast('Set ended')}
   else if(dj&&previous!==dj)toast('On the decks '+label(find(dj)))
   if(queue.includes(myID)&&!oldQueue.includes(myID)){
    const p=find(myID)
    place({x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:-.16})
    toast('Booth occupied. Your queue position is '+(queue.indexOf(myID)+1)+'.')
   }else if(oldQueue.includes(myID)&&!queue.includes(myID)&&dj!==myID)restoreSpot()
   peopleList();actions();voice?.sync(people,m.addresses)
  }
  if(m.t==='mix'){
   const i=m.hall??0
   if(!stages[i])return
   stages[i].mix=m.mix;sound.set(m.mix,i);setInfo(i)
   if(i===hall)syncDesk()
  }
  if(m.t==='say'){
   const el=document.createElement('div'),b=document.createElement('b')
   b.textContent=m.name+'  ';el.append(b,document.createTextNode(m.text));$('messages').append(el)
   if($('messages').children.length>80)$('messages').firstChild.remove()
   $('messages').scrollTop=$('messages').scrollHeight
   if($('chatPanel').hidden&&m.id!==myID){toast(m.name+' · '+m.text);$('showChat').classList.add('unread')}
  }
 }
 function library(){
  mixer.refresh()
  const canAdd=solo||isHost
  $('import').hidden=!canAdd||Tracks.length>=ClubLibrary.initial+ClubLibrary.max
  $('guestHelp').hidden=canAdd
  $('catalog').replaceChildren()
  Tracks.forEach((s,i)=>{
   const el=document.createElement('div'),detail=document.createElement('small')
   detail.textContent=s.pending?'Loading…':s.bpm+' BPM'
   el.append(document.createTextNode(s.artist?s.artist+' — '+s.name:s.name),detail);$('catalog').append(el)
  })
 }
 $('library').onclick=()=>panel('songs')
 $('closeSongs').onclick=()=>panel()
 $('import').onsubmit=async e=>{
  e.preventDefault()
  const file=$('mp3').files[0],bpm=+$('tempo').value,origin=session
  if(!file||(!isHost&&!solo)||!session)return
  const status=$('fileStatus')
  if(file.size>ClubLibrary.limit||!file.name.toLowerCase().endsWith('.mp3')){
   status.textContent='Choose an MP3 under 12 MB.';return
  }
  $('addSong').disabled=true;status.textContent='Checking audio…'
  try{
   const bytes=new Uint8Array(await file.arrayBuffer())
   const duration=await sound.inspect(bytes)
   if(session!==origin)return
   if(!Number.isFinite(duration)||duration>360||duration<1){status.textContent='Choose a track between one second and six minutes long.';return}
   origin.add(file.name.slice(0,-4),bpm,bytes)
   $('import').reset();status.textContent='Track available on both decks.'
  }catch{if(session===origin)status.textContent='Cannot read this file. Try another MP3.'}
  finally{if(session===origin)$('addSong').disabled=false}
 }
 $('share').onclick=()=>panel('inviteBox')
 $('closeInvite').onclick=()=>panel()
 $('publish').onsubmit=e=>{
  e.preventDefault()
  if(!active||!solo||$('getLink').disabled)return
  inviting(true)
  session.invite(profile('Host'))
 }
 $('who').onclick=()=>panel('roster')
 async function copyInvite(code){
  const link=$('roomLink'),origin=session
  if(!link.value)return
  try{
   await navigator.clipboard.writeText(code?$('roomID').textContent:link.value)
   if(session===origin)$('network').textContent=code?'Code copied':'Link copied'
  }catch{
   if(session!==origin)return
   if(code){
    const range=document.createRange()
    range.selectNodeContents($('roomID'))
    const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range)
   }else link.select()
   $('network').textContent='Copy the selected '+(code?'code':'link')+' manually.'
  }
 }
 $('copy').onclick=()=>copyInvite(false)
 $('copyCode').onclick=()=>copyInvite(true)
 $('showChat').onclick=()=>panel('chatPanel')
 $('closeChat').onclick=()=>panel()
 $('post').onsubmit=e=>{
  e.preventDefault()
  const text=$('say').value.trim()
  if(text){send({t:'say',text});$('say').value='';$('say').focus()}
 }
 $('quit').onclick=()=>{
  $('exitHead').textContent=isHost?'End the party?':'Leave the club?'
  $('exitInfo').textContent=solo?'Your deck settings and imported tracks will be cleared.':isHost?'This will close the room for everyone.':'You can rejoin with the link while the room is open.'
  panel('confirm')
 }
 $('stay').onclick=()=>panel()
 $('leave').onclick=()=>leave()
 window.addEventListener('pagehide',()=>{if(session)leave()})
 $('volume').onclick=()=>{
  muted=!muted;sound.mute(muted);voiceVolume()
  sym('volume',muted?'silent':'sound');$('volume').setAttribute('aria-label',muted?'Unmute audio':'Mute audio')
 }
 function pose(force=false){
  if(self.seat!=null||sitPending)return
  const p={t:'move',x:+self.x.toFixed(3),y:+self.y.toFixed(3),z:self.z,yaw:+self.yaw.toFixed(3)}
  const key=JSON.stringify(p)
  if(force||lastPose!==key){lastPose=key;send(p)}
 }
 function behind(angle){
  let dist=0
  const steps=Math.min(53,Math.max(28,Math.ceil(innerWidth/innerHeight*21)))
  for(let i=1;i<=steps;i++){
   const x=self.x-sin(angle)*i*.09,y=self.y-cos(angle)*i*.09
   if(!Berlin.walkable(self.x,self.y,x,y,self.z))break
   dist=i*.09
  }
  return dist
 }
 function dance(d){
  if(self.seat!=null||sitPending)return
  if(dj===myID)return
  if(d&&!self.dance){
   orbit=0
   if(behind(self.yaw)<2.05)for(const a of [PI,PI/2,-PI/2]){
    if(behind(self.yaw+a)>behind(self.yaw+orbit))orbit=a
   }
  }
  self.dance=d;send({t:'dance',d});actions()
 }
 function actions(){
  const booth=$('booth'),waiting=queue.indexOf(myID)
  const caption=dj===myID?'Show decks':waiting>=0?'Leave queue · '+(waiting+1):dj?'Join queue':'Take the decks'
  const move=moves[self.dance]
  $('dances').hidden=!self.dance
  for(const [i,b] of Array.from($('dances').children).entries())b.setAttribute('aria-pressed',String(i===self.dance))
  if(booth.querySelector('span').textContent!==caption)booth.querySelector('span').textContent=caption
  booth.classList.toggle('hot',near())
  $('move').hidden=dj===myID||self.seat!=null
  $('move').querySelector('span').textContent=move;$('move').classList.toggle('hot',!!self.dance)
 }
 function place(point){
  dismissEntry()
  if(self.seat!=null||sitPending){send({t:'seat',id:null});self.seat=undefined;sitPending=false}
  boothRequestedUntil=0
  resetInput()
  Object.assign(self,point,{dance:0,walk:false})
  seatView=null;lowering=0
  cameraFloor=self.z=Berlin.ground(self.x,self.y,point.z)
  pose(true);sound.distance(self.x,self.y,self.z)
  updateZone()
 }
 function atBooth(){
  place({...desk().booth,pitch:-.18})
 }
 function restoreSpot(){
  if(near()&&returnSpot){
   const c=wc?.nearDoor(returnSpot)
   if(c&&!doors[c.id]&&wc.threshold(c,returnSpot))returnSpot.y=c.y+.51*c.s
   place(returnSpot)
  }
  returnSpot=null
 }
 $('move').onclick=()=>{
  if(dj===myID)return
  dance((self.dance+1)%6)
  if(self.dance===1)toast('Drag to rotate. Move to stop dancing.',2600)
 }
 $('booth').onclick=()=>{
  if(self.seat!=null||sitPending||Berlin.deckHall(self)!==hall)return
  if(dj===myID){atBooth();consoleOpen(true);return}
  if(queue.includes(myID)){send({t:'release'});return}
  if(wall()<boothRequestedUntil)return
  boothRequestedUntil=wall()+2500
  const {x,y,z,yaw,pitch}=self
  returnSpot={x,y,z,yaw,pitch}
  resetInput()
  updateZone();pose(true)
  send({t:'booth'})
 }
 $('give').onclick=()=>send({t:'release'})
 $('fold').onclick=()=>consoleOpen(false)
 function held(){return !$('mixer').hidden||panels.some(id=>!$(id).hidden)}
 function esc(){
  if(!active){if(mode==='setup')cancel();return}
  if(panels.some(id=>!$(id).hidden))panel()
  else if(!$('mixer').hidden)consoleOpen(false)
  else $('quit').click()
 }
 window.onkeydown=e=>{
  if(e.code==='Escape'&&!$('admission').hidden){dismissEntry();return}
  if(e.code==='Escape'&&!e.repeat){if(mouseLook.looking())mouseLook.release();else esc();return}
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='KeyE'&&!$('mixer').hidden&&!panels.some(id=>!$(id).hidden)){
   if(!e.repeat){consoleOpen(false);canvas.focus()}
   return
  }
  if(e.target.matches('input,select,textarea'))return
  if((e.code==='Enter'||e.code==='Space')&&e.target.closest('button'))return
  if(!$('barMenu').hidden&&/^Digit[1-3]$/.test(e.code)){
   if(!e.repeat)$('barList').children[Number(e.code.slice(-1))-1].click()
   return
  }
  if(!$('barMenu').hidden&&e.code==='Enter')return
  if(e.code==='KeyG'&&!e.repeat&&$('mixer').hidden&&$('confirm').hidden){$('where').click();return}
  if(!solo&&e.code==='KeyV'&&!e.repeat&&$('confirm').hidden){$('voiceBtn').click();return}
  if(!solo&&e.code==='Enter'&&!e.repeat&&$('confirm').hidden){e.preventDefault();panel('chatPanel');return}
  if(held())return
  keys[e.code]=1
  if(['Space','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyC'&&!$('seat').hidden)$('seat').click()
  if(e.code==='KeyB'&&!$('order').hidden)$('order').click()
  if(e.code==='KeyR'&&!$('sip').hidden)$('sip').click()
  if(e.code==='KeyF'){
   if(!$('coat').hidden)$('coat').click()
   else if(!$('slide').hidden)$('slide').click()
  }
  if(e.code==='KeyM')$('volume').click()
  if(e.code==='KeyE')$('booth').click()
  if(/^Digit[1-5]$/.test(e.code))dance(Number(e.code.slice(-1)))
  if(e.code==='Space')$('move').click()
 }
 window.onkeyup=e=>keys[e.code]=0
 window.onblur=resetInput
 document.addEventListener('visibilitychange',()=>{resetInput();if(document.hidden)voice?.hide();else if(active){sound.open();sound.check()}})
 canvas.onpointerdown=e=>{
  if(!active)return
  if(held()){if($('confirm').hidden)esc();return}
  canvas.focus()
  if(e.pointerType==='mouse'){mouseLook.start(e);return}
  canvas.setPointerCapture(e.pointerId)
  contacts.set(e.pointerId,[e.clientX,e.clientY,e.pointerType==='touch'&&e.clientX<innerWidth*.46])
 }
 canvas.onpointermove=e=>{
  const p=contacts.get(e.pointerId)
  if(!p||held())return
  const dx=e.clientX-p[0],dy=e.clientY-p[1]
  if(p[2])joy=[dx/41,-dy/41]
  else{
   rotate(dx,dy)
   p[0]=e.clientX;p[1]=e.clientY
  }
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{if(contacts.get(e.pointerId)?.[2])joy=[0,0];contacts.delete(e.pointerId)}
 function move(dt,t){
  // Don't send a stale floor position between requesting the booth and the host's reply.
  if(boothRequestedUntil&&wall()<boothRequestedUntil)return
  const k=key=>keys[key]||0
  let f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')+joy[1]
  let r=k('KeyD')-k('KeyA')+joy[0]
  self.yaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.94
  self.walk=false
  if(self.seat!=null||sitPending){
   if((f||r)&&!held()&&!sitPending)toggleSeat()
   return
  }
  if((f||r)&&!held()){
   if(self.dance)dance(0)
   const speed=k('ShiftLeft')||k('ShiftRight')||Math.hypot(...joy)>1.65?4.65:2.87
   const step=dt*speed/Math.max(1,Math.hypot(f,r))
   const a=sin(self.yaw),b=cos(self.yaw),dx=(f*a+r*b)*step,dy=(f*b-r*a)*step
   const was=near(),outside=self.y< -38.69
   ;[self.x,self.y,self.z]=Berlin.walk(self.x,self.y,self.z,dx,dy)
   if(!admitted&&outside&&self.y>=-38.69&&self.z===-5)admit()
   if(was!==near())actions()
   self.walk=true;self.stride+=dt*speed*3.92
   sound.distance(self.x,self.y,self.z)
  }
  if(t>nextSend){pose();nextSend=t+65}
 }
 function remotePose(p,dt,beat,cam,swing){
  const b=Berlin.seats[p.seat]
  const a=remotes.get(p.id),distance=Math.hypot(p.x-a.x,p.y-a.y)
  const f=distance>1.3?1:1-Math.exp(-dt*13)
  a.x+=(p.x-a.x)*f;a.y+=(p.y-a.y)*f;a.stride+=distance*f*4.2
  a.yaw+=Math.atan2(sin(p.yaw-a.yaw),cos(p.yaw-a.yaw))*f
  a.cup=p.cup;a.walk=distance>.065;a.dance=p.dance;a.dj=atDesk(p.id);a.beat=beat
  a.z=Berlin.ground(a.x,a.y,p.z)
  a.sit=Math.max(0,Math.min(1,(a.sit||0)+(b?1:-1)*dt*1.9))
  if(b){a.cushion=b;a.height=b.height;a.yaw=b.yaw;a.walk=false}
  if(!Number.isFinite(a.z))a.z=p.z
  const actor=a.sit?{...a,x:a.x+(a.cushion.x-a.x)*a.sit,y:a.y+(a.cushion.y-a.y)*a.sit}:a
  if(a.sit&&a.cushion.name==='Swing'){
   // Lift the whole rig, including the feet, instead of stretching the legs.
   actor.height-=Berlin.swing.lift
   actor.x+=swing.x*a.sit
   actor.z+=(Berlin.swing.lift+swing.z)*a.sit
  }
  const [x,y,z,yaw,pitch]=cam,dx=actor.x-x,dy=actor.y-y,dz=actor.z+1.91-z-.31*a.sit,u=dx*sin(yaw)+dy*cos(yaw)
  const depth=u*cos(pitch)+dz*sin(pitch),zoom=Math.min(1.52,Math.max(1,.685*innerHeight/innerWidth)),focal=.565*innerWidth*zoom
  const sx=innerWidth*.5+(dx*cos(yaw)-dy*sin(yaw))*focal/depth
  const sy=innerHeight*.5-(dz*cos(pitch)-u*sin(pitch))*focal/depth
  const visible=depth>.5&&depth<14&&sx>15&&sx<innerWidth-15&&sy>38&&sy<innerHeight&&
   !Berlin.wall(self,a)
  a.el.hidden=!visible
  if(visible){
   const name=(a.dj?'DJ · ':'')+a.name
   if(a.el.textContent!==name)a.el.textContent=name
   a.el.style.transform='translate('+sx+'px,'+sy+'px) translate(-50%,-100%)'
   a.el.style.borderBottom='2px solid '+colors[a.style]
  }
  return actor
 }
 const lighting=new Float32Array(8),targetLight=new Float32Array(8)
 const consoleData=new Float32Array(12)
 function rhythm(state,time,hallIndex){
  const [a,b]=state.decks
  const left=a.on?a.gain*(1-state.fade):0,right=b.on?b.gain*state.fade:0
  const main=left>=right?a:b,power=Math.min(1,left+right)
  const beat=power>.003?ClubRoom.position(main,time)*(Tracks[main.track]?.bpm||120)/60:time*.00025
  // Spin at 33 1/3 rpm in playback time. LEDs follow the musical grid and mix.
  for(let i=0;i<2;i++){
   const deck=state.decks[i],pos=ClubRoom.position(deck,time)
   const phase=pos*(Tracks[deck.track]?.bpm||120)/60
   consoleData[4*hallIndex+i]=(pos%1.8)*2*PI/1.8
   consoleData[4*hallIndex+i+2]=Math.sqrt(i?right:left)*(.66+.39*Math.pow(.5+.5*cos(phase*2*PI),4))
  }
  return {beat,power,pulse:power*Math.pow(.5+.5*cos(beat*2*PI),4)}
 }
 const outings=clubOutings(Berlin),crowd=outings.crowd.concat(outings.gallery)
 const berlinTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 let lastMinute=-1,clubHour=0
 const cheers=[0,0,0]
 Berlin.ground.resting=outings.resting
 let sitPending=false,nearest=null
 const yielding=new Map()
 const occupied=id=>people.some(p=>p.seat===id)
 function seatHUD(s){
  const button=$('seat'),sitting=self.seat!=null
  nearest=null
  if(!sitting&&stageOf(myID)<0){
   let best=Infinity
   for(const b of Berlin.seats){
    const d=Berlin.seatDistance(self,b)
    if(d<best&&!occupied(b.id)&&!outings.resting(b.id,s)){best=d;nearest=b}
   }
  }
  button.hidden=!sitting&&!nearest
  button.disabled=sitPending
  const caption=sitting?'Stand up':nearest?.name==='Swing'?'Swing':'Sit'
  if(button.querySelector('span').textContent!==caption)button.querySelector('span').textContent=caption
  const booth=$('booth')
  booth.disabled=sitting||sitPending||Berlin.deckHall(self)!==hall
 }
 function toggleSeat(){
  if(!active||held()||sitPending||(!nearest&&self.seat==null))return
  const id=self.seat!=null?null:nearest.id
  pose(true);sitPending=true
  send({t:'seat',id})
  canvas.focus()
 }
 $('seat').onclick=toggleSeat
 function scene(t){
  requestAnimationFrame(scene)
  if(document.hidden||t-lastFrame<(active?16:33))return
  const dt=Math.max(.001,Math.min(.08,(t-lastFrame)/1000))
  lastFrame=t
  const time=now(),s=time*.001,swing=Berlin.swing.motion(s)
  let beats=null,pulse=null,panoPower=0,glassBeat=0
  let cam,beat=(preview?(time-previewStart)*.001:s)*Tracks[0].bpm/60,power=.62,figures=[]
  if(active){
   move(dt,t);updateZone();updateDoors(dt);seatHUD(s)
   $('coat').hidden=held()||self.seat!=null||!Berlin.cloakroom(self)
   mixer.tick(time);sound.check()
   const rhythms=stages.map((stage,i)=>rhythm(stage.mix,time,i))
   beat=rhythms[hall].beat;power=rhythms[hall].power
   panoPower=rhythms[1]?.power??0
   if(rhythms[0].power>.003)glassBeat=rhythms[0].beat
   beats=rhythms.map(r=>r.beat)
   {
    const q=Berlin.blend(self.x,self.y,self.z)
    pulse=hall===2?rhythms[2].pulse:(1-q)*rhythms[0].pulse+q*rhythms[1].pulse
   }
   // Feet use the exact tread height. Ease only the eye over each riser.
   const z=self.z
   cameraFloor+=(z-cameraFloor)*(1-Math.exp(-dt*22))
   cam=[self.x,self.y,cameraFloor+1.61+(self.walk?.017*sin(self.stride*2):0),self.yaw,self.pitch]
   const seat=Berlin.seats[self.seat]
   if(seat)seatView=seat
   lowering=Math.max(0,Math.min(1,lowering+dt*(seat?2.45:-3.8)))
   if(seatView&&lowering){
    const f=lowering*lowering*(3-2*lowering)
    cam[0]+=(seatView.x-cam[0])*f;cam[1]+=(seatView.y-cam[1])*f
    cam[2]+=(seatView.z+seatView.height+.78-cam[2])*f
    if(seatView.name==='Swing'){cam[0]+=swing.x*f;cam[2]+=swing.z*f}
   }
   if(dj===myID&&!$('mixer').hidden){
    const focal=.565*innerWidth*Math.min(1.52,Math.max(1,.685*innerHeight/innerWidth))
    const center=(Math.max(64,$('hudtop').getBoundingClientRect().bottom)+$('mixer').getBoundingClientRect().top)*.5
    cam[3]=desk().booth.yaw;cam[4]=Math.atan((center-.5*innerHeight)/focal)-.113
   }
   if(self.dance){
    const angle=self.yaw+orbit,dist=behind(angle)
    if(dist>.47){
     cam=[self.x-dist*sin(angle),self.y-dist*cos(angle),z+1.25,angle,innerWidth<=720?-.047:-.12]
     figures.push({...self,z,beat})
    }
   }
   sound.listen(self.x,self.y,self.z,cam[3],self.walk,outings.circles)
   barHUD(figures.length>0)
   for(const p of people)if(p.id!==myID)figures.push(remotePose(p,dt,beats[Berlin.hallAt(p)],cam,swing))
  }else if(mode==='setup'){
   const narrow=innerWidth<=720
   const x=Berlin.annex.podiums[1],y=-.86,z=Berlin.ground(x,y,0)
   cam=narrow?[x,y-1.6,z+1.12,0,-.39]:[x-1.04,y-2.85,z+.99,0,-.035]
   figures.push({id:0,preview:true,x,y,z,yaw:(narrow?PI:3.48)+.18*sin(s),style,dance:1,beat})
  }else cam=Berlin.lobby(s,innerWidth/innerHeight)
  const minute=Math.floor(Date.now()/60000)
  if(minute!==lastMinute){
   const [hour,m]=berlinTime.format(minute*60000).split(':').map(Number)
   clubHour=hour+m/60;lastMinute=minute
  }
  for(let j=0;j<3;j++){
   const hit=active&&stages[j]?crowdCue(stages[j].mix,time,Tracks,ClubRoom.position):0
   cheers[j]+=(hit-cheers[j])*(1-Math.exp(-dt*6))
  }
  const service=[]
  for(let i=0;i<crowd.length;i++){
   if(!outings.present(i,clubHour))continue
   const [startX,startY,startZ,heading,still]=crowd[i]
   const walker=outings.company.has(i)?outings.converse(i,s):outings.trips.has(i)?outings.sample(i,s):
    Berlin.walkers[i]?outings.local(i,s,active?self:null):null
   if(walker?.rest!=null){
    const b=Berlin.seats[walker.rest]
    // Give a seated visitor a clear view while the regular finishes a sip.
    const prev=yielding.get(i)??Number(occupied(b.id))
    const aside=prev+(Number(occupied(b.id))-prev)*(1-Math.exp(-dt*5))
    yielding.set(i,aside)
    const shift=walker.sit*aside
    walker.sit-=shift
    walker.height=b.height
    walker.x+=(b.x-walker.x)*walker.sit
    walker.y+=(b.y-walker.y)*walker.sit
    if(b.name==='Lounge')walker.x-=1.17*shift
    else walker.y+=(b.name==='Klobar'?1.1:-1.16)*shift
    walker.yaw+=Math.atan2(sin(b.yaw-walker.yaw),cos(b.yaw-walker.yaw))*walker.sit
   }
   else yielding.delete(i)
   const z=walker?.z??startZ
   if(walker?.server!=null)service[walker.server]=walker.serve
   const x=walker?.x??startX,y=walker?.y??startY
   if(mode==='setup'&&(Math.hypot(x-3.56,y)<4||z<0))continue
   const floorZ=z
   if(active&&(Math.hypot(x-cam[0],y-cam[1])<.65&&Math.abs(floorZ+1-cam[2])<1.6||
      people.some(p=>p.seat==null&&Math.abs(p.z-floorZ)<1&&Math.hypot(x-p.x,y-p.y)<.57)))continue
   if(mode==='setup'&&y< -3.2)continue
   const friend=outings.friends.get(i),watching=i>=outings.crowd.length
   const turn=friend?.leader??i
   const chat=friend?Math.max(0,sin(s*.43+turn*1.75))**2:0
   const yaw=friend?heading+.86*chat*Math.atan2(sin(friend.angle-heading),cos(friend.angle-heading)):
    heading+(watching?.23*sin(.46*s+i):0)
   const room=z===-5&&x>11.5?2:z>=8?1:0
   const cheer=still||walker?.walk||walker?.cup||walker?.rest!=null?0:cheers[room]
   figures.push({id:outings.company.has(i)?-500-i:-(i+1),homeFloor:startZ,x,y,z:floorZ,
    style:2+(i+Math.floor(i/7))%5,npc:true,watching,cheer,
    social:still&&!walker?.walk,dance:still?0:1+(i+Math.floor(i/4)*2)%5,yaw,...walker,
    beat:(beats?.[room]??beat)*(turn%4===0?.5:1)+(turn%3)*2})
  }
  // The door host uses the same rig and lighting as the guests.
  const entrance=Berlin.door
  figures.push({id:-401,x:entrance.x,y:entrance.y,z:entrance.z,style:2,npc:true,
   yaw:PI-.72+.14*sin(s*.65),dance:0,beat})
  figures.push({id:-410,x:3.24,y:-21.14,z:-5,worktop:1.13,staff:true,npc:true,style:4,yaw:PI,beat})
  for(const [i,[bar,x,y,z,style]] of Berlin.barStaff.entries()){
   const yaw=bar==='Klobar'||bar==='Garten'?PI:-PI/2
   const worktop=bar==='Eisbar'?1.05:bar==='Garten'?1.165:bar==='Klobar'?1.17:1.184
   figures.push({worktop,id:-300-i,x,y,z,style,yaw,npc:true,staff:true,handoff:service[i],beat:beats?.[z===-5?2:z===8?1:0]??beat})
  }
  if(!active||(!stages[0]?.dj))
   figures.push({...ClubRoom.booth,id:-207,dj:true,npc:true,style:0,beat:beats?.[0]??beat})
  if(!stages[1]?.dj)
   figures.push({...ClubRoom.consoles[1].booth,id:-208,dj:true,npc:true,style:1,beat:beats?.[1]??beat})
  if(!stages[2]?.dj)
   figures.push({...ClubRoom.consoles[2].booth,id:-209,dj:true,npc:true,style:0,beat:beats?.[2]??beat})
  const target=active&&stages[1]?panoramaCue(stages[1].mix,time,Tracks,ClubRoom.position):0
  shutters+=(target-shutters)*(1-Math.exp(-dt*3.8))
  if(active&&stages[0])mainLight(targetLight,stages[0].mix,time,Tracks,ClubRoom.position)
  else targetLight.set([.06,.15,.46,0,.76,0,0,.42])
  // Ease deck changes, including cue jumps and stops.
  for(let i=0;i<8;i++)lighting[i]+=(targetLight[i]-lighting[i])*(1-Math.exp(-dt*(i===4||i===5?4:14)))
  streams.fill(0)
  for(const {refill} of people)if(refill){
   const age=time-refill.at
   if(age>=0&&age<1300)streams[refill.tap]=Math.max(streams[refill.tap],1-age/1300)
  }
  frame(cam,figures,s,pulse??(power*Math.pow(.5+.5*cos(beat*2*PI),4)),consoleData,shutters,lighting,beats?.[1]??0,panoPower,swing,glassBeat,streams)
 }
 requestAnimationFrame(scene)
}
