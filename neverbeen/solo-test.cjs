const assert=require('node:assert/strict')
const Room=require('./room.js')
global.Berlin=require('./berlin.js')
global.Tracks=require('./tracks.js')
global.ClubLibrary=require('./library.js')
let network=0
global.loadClubNetwork=async()=>{network++;throw Error('Network disabled')}
global.Peer=class {constructor(){network++;throw Error('No PeerJS')}}
const profile={name:'Guest',style:2}
const next=()=>new Promise(resolve=>queueMicrotask(resolve))
async function test(){
 const feed=[]
 const event=m=>feed.push(structuredClone(m))
 const last=t=>feed.findLast(m=>m.t===t)
 const cancelled=Room.connect({profile,event})
 cancelled.stop()
 await next()
 assert.equal(feed.length,0)
 const game=Room.connect({profile,event})
 await next()
 const {id,room,solo}=last('joined')
 assert.equal(room,undefined);assert.equal(solo,true)
 const {people,stages}=last('state')
 assert.equal(people.length,1)
 assert.equal(people[0].y,Berlin.spawn(0).y)
 assert.deepEqual(stages.map(s=>Tracks[s.mix.decks[0].track].artist),['Sigma Lib','rozzo','Velvet 37'])
 assert.ok(stages.every(s=>s.mix.decks[0].on))
 const move=(x,y,z)=>game.send({t:'move',x,y,z,yaw:0})
 const c=Berlin.wc.cubicles[1]
 move(c.x,c.y+1,c.z)
 game.send({t:'slide',id:c.id,open:true})
 assert.equal(last('doors').doors[c.id],true)
 game.add('Local',125,new Uint8Array([1,2]))
 assert.equal(last('library').song.name,'Local')
 assert.equal(Tracks.length,ClubLibrary.initial+1)
 for(const hall of [0,1,2]){
  const [, ,x,y,z]=Berlin.stops[[3,5,6][hall]]
  move(x,y,z)
  game.send({t:'booth',hall})
  const p=last('state').people[0],desk=Room.consoles[hall]
  assert.equal(last('state').stages[hall].dj,id)
  assert.ok(desk.near(p));assert.equal(p.yaw,desk.booth.yaw)
  for(const [key,value] of [['track',[ClubLibrary.initial,3,8][hall]],['play',1],['fade',1]]){
   game.send({t:'mix',hall,side:1,key,value})
  }
  assert.equal(last('mix').mix.fade,1)
  game.send({t:'release',hall})
  assert.equal(last('state').stages[hall].dj,null)
 }
 assert.deepEqual(last('state').stages.map(s=>s.mix.decks[1].track),[ClubLibrary.initial,3,8])
 const count=feed.length
 game.stop();game.send({t:'booth',hall:1})
 assert.equal(feed.length,count)
 ClubLibrary.clear()
 const fresh=Room.connect({profile,event})
 await next()
 assert.ok(last('state').stages.every(s=>!s.dj&&s.mix.fade===0))
 assert.equal(last('state').doors[c.id],false)
 fresh.stop()
 assert.equal(network,0)
 console.log('PASS solo · no network, entrance, doors, local tracks, all three DJ booths, release and fresh start')
}
test().catch(error=>{console.error(error);process.exitCode=1})
