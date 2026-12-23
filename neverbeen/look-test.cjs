const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const events={},listen=(key,fn)=>events[key]=fn
const document={addEventListener:listen,exitPointerLock(){this.pointerLockElement=null;events.pointerlockchange()}}
const canvas={classList:new Set(),addEventListener:listen,requestPointerLock(){document.pointerLockElement=this;events.pointerlockchange()}}
canvas.classList.remove=canvas.classList.delete
const changes=[]
const control=vm.runInNewContext(fs.readFileSync(__dirname+'/look.js','utf8')+';clubLook',{document})(canvas,()=>true,(...p)=>changes.push(p))
const press=button=>control.start({button,pointerId:1,clientX:21,clientY:20,preventDefault(){}})
for(const button of [0,2]){
 press(button)
 assert.ok(canvas.classList.has('looking'))
 events.mousemove({buttons:button||1,movementX:70,movementY:-22,clientX:21,clientY:20})
 assert.deepEqual(changes.pop(),[70,-22])
 events.mouseup({buttons:0})
 assert.ok(!control.looking()&&!canvas.classList.size)
}
let suppressed=false
events.contextmenu({preventDefault(){suppressed=true}})
assert.ok(suppressed)
press(0);document.exitPointerLock();assert.ok(!control.looking())
press(0);control.release();assert.ok(!control.looking())
const grant=canvas.requestPointerLock
canvas.requestPointerLock=()=>{}
press(2);events.mouseup({buttons:0});grant.call(canvas)
assert.ok(!control.looking())
delete canvas.requestPointerLock
press(0);events.mousemove({buttons:1,clientX:28,clientY:11})
assert.deepEqual(changes.pop(),[7,-9])
events.pointercancel({pointerId:1})
assert.ok(!control.looking())
console.log('PASS mouse look, context menu, cancellation, delayed grant and drag fallback')
