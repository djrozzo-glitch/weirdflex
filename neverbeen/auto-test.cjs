const assert=require('node:assert/strict')
const Room=require('./room.js'),tracks=require('./tracks.js'),B=require('./berlin.js')
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
assert.equal(tracks.length,14)
let t=0,state
const hub=Room.authority(tracks,B.ground,()=>t)
const join=()=>hub.join({},m=>{if(m.t==='state')state=structuredClone(m)})
// Force two distinct Fisher-Yates permutations without probabilistic assertions.
const random=Math.random
try{
 for(const value of [0,.99999]){
  Math.random=()=>value
  Room.authority(tracks,B.ground,()=>0).join({},m=>{
   if(m.t!=='state')return
   for(const [i,s] of m.stages.entries()){
    const expected=tracks.flatMap((t,j)=>t.artist===Room.consoles[i].artist?[j]:[])
    if(!value)expected.push(expected.shift())
    assert.deepEqual(s.auto.list,expected)
    assert.equal(s.mix.decks[0].track,expected[0])
   }
  })
 }
}finally{Math.random=random}
const id=join()
for(const [hall,artist] of ['Sigma Lib','rozzo','Velvet 37'].entries()){
 const s=structuredClone(state.stages[hall]),first=structuredClone(s)
 const seen=new Set()
 for(let n=0;n<12;n++){
  const {start,end,side}=s.auto
  const d=s.mix.decks[side],next=s.mix.decks[1-side]
  assert.equal(tracks[d.track].artist,artist)
  assert.equal(tracks[next.track].artist,artist)
  assert.notEqual(d.track,next.track)
  seen.add(d.track)
  assert(next.lazy)
  Room.advance(s,tracks,start-24000)
  assert(!next.lazy&&!next.on)
  close(end-start,4000)
  const mid=(start+end)/2
  Room.advance(s,tracks,mid)
  assert(d.on&&next.on)
  close(s.mix.fade,.5)
  for(const deck of [d,next]){
   assert.equal(deck.rate,1)
   assert.equal(deck.bass,0)
  }
  close(Room.position(next,mid),2)
  close(Room.position(d,end),tracks[d.track].duration-tracks[d.track].offset-.25)
  const late=structuredClone(first)
  Room.advance(late,tracks,mid)
  assert.deepEqual(late.mix,s.mix)
  Room.advance(s,tracks,end)
  assert.equal(s.mix.fade,1-side)
  assert.equal(s.mix.decks[1-side].track,next.track)
 }
 assert.equal(seen.size,hall===2?4:5)
}
const down=state.stages[0]
t=(down.auto.start+down.auto.end)/2
Room.advance(down,tracks,t)
join()
assert.deepEqual(state.stages[0].mix,down.mix)
const send=(kind,more={})=>hub.recv(id,{t:kind,hall:0,...more})
send('move',{x:0,y:2,z:0,yaw:0})
send('booth')
assert.equal(state.stages[0].dj,id)
assert(!state.stages[0].auto)
assert.deepEqual(state.stages[0].mix,down.mix)
t+=60000
join()
assert.deepEqual(state.stages[0].mix,down.mix)
assert(state.stages[1].auto)
for(const [key,value] of [['track',2],['play',1],['fade',1]])send('mix',{side:0,key,value})
send('mix',{side:0,key:'fade',value:0})
send('release')
const resumed=state.stages[0]
Room.advance(resumed,tracks,t+30000)
assert.equal(tracks[resumed.mix.decks[resumed.auto.side].track].artist,'Sigma Lib')
send('booth')
for(const side of [0,1])send('mix',{key:'play',side,value:0})
send('release')
assert(state.stages[0].mix.decks[0].on)
console.log('PASS three playlists, 36 blends, native tempo, shuffle, late join, takeover, off-genre return and silence recovery')
