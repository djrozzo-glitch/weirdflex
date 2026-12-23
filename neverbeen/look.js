// Hold either mouse button to look. A rejected lock keeps ordinary drag usable.
function clubLook(canvas,enabled,rotate){
 let mouse=null,locked=false
 const owns=()=>document.pointerLockElement===canvas
 function release(){
  mouse=null
  canvas.classList.remove('looking')
  if(owns())document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{
  const wasLocked=locked
  locked=owns()
  if(locked&&(!mouse||!enabled())||wasLocked&&!locked)release()
 })
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 function start(e){
  if(e.button!==0&&e.button!==2)return
  mouse={x:e.clientX,y:e.clientY,id:e.pointerId}
  canvas.classList.add('looking')
  try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
 document.addEventListener('mousemove',e=>{
  if(!mouse)return
  if(!enabled()||!(e.buttons&3)){release();return}
  if(owns())rotate(e.movementX,e.movementY)
  else rotate(e.clientX-mouse.x,e.clientY-mouse.y)
  mouse.x=e.clientX;mouse.y=e.clientY
 })
 document.addEventListener('mouseup',e=>{if(mouse&&!(e.buttons&3))release()})
 document.addEventListener('pointerup',e=>{if(mouse?.id===e.pointerId&&!(e.buttons&3))release()})
 document.addEventListener('pointercancel',e=>{if(mouse?.id===e.pointerId)release()})
 return {start,release,looking:()=>!!mouse||owns()}
}
