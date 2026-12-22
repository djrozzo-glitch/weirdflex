const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
const unpack=require('./geometry.js')
for(const [file,stride] of [['berlin.bin',14],['cast.bin',16]]){
 const bytes=z.gunzipSync(fs.readFileSync(__dirname+'/'+file))
 if(unpack(bytes,stride)!==bytes)continue
 const packed=Buffer.alloc(bytes.length+5)
 packed.set([66,72,49,0,stride])
 let k=5
 for(let lane=0;lane<stride;lane++){
  let prev=0
  for(let i=lane;i<bytes.length;i+=stride){
   packed[k++]=bytes[i]-prev
   prev=bytes[i]
  }
 }
 const zipped=z.gzipSync(packed,{level:9})
 assert.ok(bytes.equals(unpack(z.gunzipSync(zipped),stride)))
 fs.writeFileSync(__dirname+'/'+file,zipped)
}
