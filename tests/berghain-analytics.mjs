import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
const file = name => readFileSync(new URL('../'+name, import.meta.url), 'utf8')
const script = file('assets/wf-analytics.js')
function setup(saved, club=true, browser='Instagram 123', url='https://weirdflex.online/neverbeen/?fbclid=discard#room=PRIVATE') {
  const handlers = {}, scripts = [], header = {}, dialog = {}
  let now = 0, tick
  const w = {
    URL, location:new URL(url), navigator:{userAgent:browser},
    addEventListener:(name,f)=>handlers[name]=f,
    performance:{now:()=>now}, setInterval:f=>(tick=f,1), clearInterval:()=>tick=null,
    localStorage:{getItem:()=>saved,setItem:(_,v)=>saved=v},
    document:{
      referrer:'', hidden:false, getElementById:()=>club, addEventListener:(name,f)=>handlers[name]=f,
      createElement:tag=>({tag,setAttribute:()=>{},addEventListener:(name,f)=>dialog[name]=f,showModal:()=>dialog.shown=true,close:()=>dialog.shown=false}),
      head:{append:node=>{if(node.tag==='script')scripts.push(node.src)}},body:{append:()=>{}},
      querySelector:()=>({append:b=>header.button=b})
    }
  }
  w.window=w
  runInNewContext(script,w)
  return {w,scripts,dialog,handlers,header,choose:value=>dialog.click({target:{closest:()=>({value})}}),
    advance:ms=>now+=ms, interval:()=>tick(), config:()=>w.posthog._i[0][1]}
}
test('first visit, decline, change preference, withdraw and saved refusal',()=>{
  const {w,scripts,dialog,header,choose,config}=setup()
  assert.ok(dialog.shown)
  choose('no')
  w.wfClubStart('solo')
  w.wfClubHost()
  assert.equal(scripts.length,0)
  assert.equal(setup('no').scripts.length,0)
  header.button.onclick()
  choose('yes')
  assert.deepEqual(scripts,['https://eu.i.posthog.com/static/array.js'])
  assert.equal(config().autocapture,false)
  assert.equal(config().disable_session_recording,true)
  choose('no')
  assert.equal(config().before_send({properties:{}}),null)
})
test('scrub room fragments and ad IDs, attribute Instagram and prefer explicit campaign tags',()=>{
  const {config,w}=setup('yes')
  const event=config().before_send({properties:{$current_url:w.location.href,$set_once:{url:w.location.href},fbclid:'discard'}})
  assert.equal(event.properties.wf_source,'instagram')
  assert.equal(event.properties.wf_page,'berghain')
  assert.doesNotMatch(JSON.stringify(event),/PRIVATE|discard/)
  const other=setup('yes',true,'Instagram','https://weirdflex.online/neverbeen/?utm_source=Newsletter&utm_campaign=launch#room=PRIVATE')
  const p=other.config().before_send({properties:{}}).properties
  assert.equal(p.wf_source,'newsletter')
  assert.equal(p.wf_campaign,'launch')
})
test('only confirmed starts, no duplicate intervals or hidden play time',()=>{
  const {w,advance,interval,handlers}=setup('yes')
  w.wfClubStart('host')
  w.wfClubStart('host')
  advance(60000);interval();advance(2000)
  w.document.hidden=true;handlers.visibilitychange();handlers.pagehide()
  advance(20000);w.document.hidden=false;handlers.visibilitychange();advance(3000)
  w.wfClubEnd();w.wfClubEnd()
  w.wfClubStart('guest');w.wfClubEnd();w.wfClubStart('solo')
  assert.deepEqual(Array.from(w.posthog,x=>x[1]),['berghain_start','berghain_room_created','berghain_play_time','berghain_play_time','berghain_play_time','berghain_leave','berghain_start','berghain_room_joined','berghain_leave','berghain_start'])
  assert.deepEqual(Array.from(w.posthog,x=>x[2].seconds).filter(Boolean),[60,2,3])
})
test('inviting during a walk changes mode without counting another start',()=>{
  const {w,advance}=setup('yes')
  w.wfClubStart('solo')
  advance(3000);w.wfClubHost();w.wfClubHost()
  advance(5000);w.wfClubEnd()
  assert.deepEqual(Array.from(w.posthog,x=>x[1]),['berghain_start','berghain_play_time','berghain_room_created','berghain_play_time','berghain_leave'])
  assert.deepEqual(Array.from(w.posthog,x=>[x[2].mode,x[2].seconds]).filter(x=>x[1]),[['solo',3],['host',5]])
})
test('preserve gallery and mascot hooks, work without storage, keep game script versions aligned',()=>{
  const {w,handlers}=setup('yes',false)
  handlers.click({target:{closest:()=>({getAttribute:()=>'/dances/'})}})
  w.wfTrack('shiba_pet')
  assert.deepEqual(Array.from(w.posthog,x=>x[1]),['project_open','shiba_pet'])
  const failed=setup()
  failed.w.localStorage.setItem=()=>{throw Error('blocked')}
  failed.choose('no')
  assert.equal(failed.scripts.length,0)
  const versions=file('neverbeen/index.html').match(/club\.js\?v=\w+/g)
  assert.equal(versions.length,2)
  assert.equal(versions[0],versions[1])
  const bundle=file('neverbeen/club.js')
  assert.match(bundle,/wfClubStart\?\.\(local \? 'solo' : 'guest'\)/)
  assert.match(bundle,/wfClubHost\?\.\(\)/)
})
