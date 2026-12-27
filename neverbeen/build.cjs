const fs=require('node:fs'),crypto=require('node:crypto')
require('./pack.cjs')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const write=(file,data)=>fs.writeFileSync(__dirname+'/'+file,data)
const url=file=>file+'?v='+crypto.createHash('sha256').update(fs.readFileSync(__dirname+'/'+file)).digest('hex').slice(0,12)
const scripts=['berlin','berlin-light','score','main-light','haven','tracks','library','room','space','sound','rig','people','mixer','outings','look','live','geometry','swing','summer','washroom','annex','renderer']
const styles=['live','mixer','berlin','techno'].map(s=>read(s+'.css')).join('\n')
const assets=['berlin.bin','cast.bin','nightshift.webp','berlin-props.bin','ink.webp','surface.jpg','detail.jpg','leather.jpg','furniture.jpg','finish.jpg','murmur.mp3','asides.mp3']
let code=scripts.map(s=>read(s+'.js')).join('\n;\n')
const hints=assets.map(file=>{
 const src=url(file)
 if(!code.includes("'"+file+"'"))throw Error('Missing asset '+file)
 code=code.replaceAll("'"+file+"'","'"+src+"'")
 if(file.endsWith('.mp3'))return ''
 const kind=file.endsWith('.bin')?'as="fetch" crossorigin':'as="image"'
 return '<link rel="preload" '+kind+' href="'+src+'">'
})
write('club.js',code)
const bundle=url('club.js')
hints.unshift('<link rel="preload" as="script" href="'+bundle+'" fetchpriority="high">')
write('index.html',read('page.tpl').replace('BUNDLE_URL',bundle).replace('<!-- critical -->',()=>hints.join('\n')+'\n<style>\n'+styles+'\n</style>'))
