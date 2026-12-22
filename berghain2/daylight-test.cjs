const assert=require('node:assert/strict')
const tracks=require('./tracks.js'),room=require('./room.js')
const source=require('node:fs').readFileSync(__dirname+'/live.js','utf8')
const cue=require('node:vm').runInNewContext(source+'\npanoramaCue')
for(const [track,song] of tracks.entries()){
 const deck={track,at:0,pos:0,on:true,gain:.85,rate:126/song.bpm}
 const mix={decks:[deck,{...deck,on:false}],fade:0}
 const light=beat=>cue(mix,beat*60000/126,tracks,room.position)
 assert.equal(light(0),0)
 for(const beat of song.lightCues){
  assert.ok((beat+20)*60/song.bpm<song.duration-song.offset)
  assert.ok(light(beat-2)>.45&&light(beat-2)<.55)
  assert.equal(light(beat),1)
  assert.equal(light(beat+21),0)
  mix.fade=1
  assert.equal(light(beat),0)
  mix.decks[1].on=true
  assert.equal(light(beat),1)
  mix.decks[1].on=false
  mix.fade=0
 }
}
