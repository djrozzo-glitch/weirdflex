// Planar byte deltas in a gzip stream. Accept raw Blender output as well.
// A 5-byte prefix distinguishes the packed data from a complete set of triangles.
function unpackClub(bytes,stride){
 if(stride===14?bytes.length%42===0:bytes[0]===80&&bytes[1]===72)return bytes
 if(bytes.length<=5||bytes[0]!==66||bytes[1]!==72||bytes[2]!==49||bytes[3]!==0||bytes[4]!==stride)
  throw Error('Invalid geometry header')
 const raw=new Uint8Array(bytes.length-5)
 let k=5
 for(let lane=0;lane<stride;lane++){
  let prev=0
  for(let i=lane;i<raw.length;i+=stride){
   prev=(prev+bytes[k++])&255
   raw[i]=prev
  }
 }
 return raw
}
if(typeof module!=='undefined')module.exports=unpackClub
