const assert=require('node:assert/strict')
const tracks=require('./tracks.js'),room=require('./room.js')
const read=file=>require('node:fs').readFileSync(__dirname+'/'+file,'utf8')
const {mainLight,ClubScore}=require('node:vm').runInNewContext(read('score.js')+'\n'+read('main-light.js')+'\n;({mainLight,ClubScore})')
const deck={on:true,track:0,at:0,rate:1,pos:0,gain:.85,high:0,bass:0,filter:0}
const mix={decks:[deck,{...deck,track:1}],fade:0}
const sample=t=>mainLight(new Float32Array(8),mix,t,tracks,room.position)
const readBeat=b=>sample(b*60000/tracks[deck.track].bpm)
for(const [track,song] of tracks.entries()){
 deck.track=track
 assert.ok(Math.abs(ClubScore[song.file].length-(song.duration-song.offset)*song.bpm/60)<2)
 for(const cue of song.lightCues){
  assert.ok(readBeat(cue-1)[7]<.06)
  assert.ok(readBeat(cue+.6)[7]>readBeat(cue-1)[7])
 }
}
deck.track=0
assert.ok(readBeat(160.6)[6]>.5)
assert.equal(readBeat(160.6)[4]>.45,true)
const normal=sample(4000)
deck.rate=2
assert.deepEqual(sample(2000),normal)
deck.rate=1
deck.loop={start:3,end:5}
assert.deepEqual(sample(6000),normal)
deck.loop=null
deck.bass=-24
assert.ok(sample(4000)[7]<normal[7])
deck.on=false
assert.ok(sample(4000).every(v=>v===0))
mix.fade=1
const right=sample(4000)
assert.ok(right[7]>0)
deck.on=true
assert.deepEqual(sample(4000),right)
tracks.push({bpm:123})
mix.decks[1].track=tracks.length-1
assert.ok(sample(4000).every(Number.isFinite))
