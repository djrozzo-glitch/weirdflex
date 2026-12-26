const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const Room=require('./room.js')
global.Berlin=require('./berlin.js')
global.Tracks=require('./tracks.js')
global.ClubLibrary=require('./library.js')
global.RTCPeerConnection=class {}
const peers=[]
global.Peer=class extends EventEmitter{
 constructor(id){super();this.id=id;peers.push(this)}
 destroy(){this.destroyed=true}
}
const feed=[],profile={name:'Host',style:3}
const last=t=>feed.findLast(m=>m.t===t)
const next=()=>new Promise(resolve=>setImmediate(resolve))
async function test(){
 const game=Room.connect({profile:{name:'Guest',style:1},event:m=>feed.push(structuredClone(m))})
 try{
  await next()
  assert.equal(peers.length,0)
  const {id}=last('joined')
  game.send({t:'move',x:12.23,y:-4.74,z:0,yaw:0})
  game.send({t:'order',kind:1})
  game.add('Test track',127,new Uint8Array([9,17,255]))
  game.send({t:'move',x:0,y:-6,z:0,yaw:0})
  game.send({t:'booth',hall:0})
  game.send({t:'mix',hall:0,side:1,key:'track',value:ClubLibrary.initial})
  game.send({t:'mix',hall:0,side:1,key:'fade',value:.87})
  const before=last('mix').mix
  global.loadClubNetwork=async()=>{throw Error('offline')}
  game.invite(profile);await next()
  assert.ok(last('inviteError'))
  assert.ok(!last('error'))
  assert.equal(peers.length,0)
  global.loadClubNetwork=async()=>{}
  game.invite(profile);game.invite(profile);await next()
  assert.equal(peers.length,1)
  peers[0].emit('error',{type:'unavailable-id'})
  assert.ok(peers[0].destroyed)
  game.invite(profile);await next()
  peers[0].emit('open')
  assert.ok(!last('hosting'))
  const peer=peers[1]
  assert.equal(game.peer(),peer)
  peer.emit('open');peer.emit('open')
  game.invite(profile);await next()
  assert.equal(peers.length,2)
  assert.ok(Room.valid(last('hosting').room))
  assert.equal(feed.filter(m=>m.t==='hosting').length,1)
  assert.equal(feed.filter(m=>m.t==='joined').length,1)
  const guest=new EventEmitter(),received=[]
  guest.open=true;guest.peer='guest';guest.send=m=>received.push(structuredClone(m))
  peer.emit('connection',guest)
  guest.emit('data',{t:'hello',profile:{name:'Friend'}})
  const state=received.find(m=>m.t==='state')
  assert.equal(state.people.length,2)
  assert.equal(state.addresses[id],peer.id)
  assert.equal(state.addresses[2],'guest')
  const host=state.people[0]
  assert.equal(host.name,profile.name);assert.equal(host.style,profile.style)
  assert.equal(host.id,id);assert.ok(Room.consoles[0].near(host))
  assert.deepEqual(host.cup,{kind:1,left:3})
  assert.equal(host.mic,false)
  assert.equal(state.stages[0].dj,id)
  assert.deepEqual(state.stages[0].mix,before)
  assert.equal(received.find(m=>m.t==='song').name,'Test track')
  assert.equal(received.find(m=>m.t==='chunk').data,'CRH/')
  guest.emit('data',{t:'say',text:'Hi'})
  assert.equal(last('say').name,'Friend')
  game.send({t:'say',text:'Hey'})
  assert.equal(received.at(-1).text,'Hey')
  guest.emit('close')
  assert.equal(last('state').people.length,1)
 }finally{game.stop();ClubLibrary.clear()}
 assert.ok(peers[1].destroyed)
 const closed=Room.connect({profile,event:()=>{}})
 await next();closed.invite(profile);closed.stop();await next()
 assert.equal(peers.length,2)
 console.log('PASS invite from decks, failed connection, retry, host identity, cup, shared track, chat, stop')
}
test().catch(error=>{console.error(error);process.exitCode=1})
