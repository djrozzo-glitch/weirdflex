"""Bake NightShift/assets/characters (b1af8c2) into NEVER BEEN.

Run python3 bake-cast.py /path/to/NightShift/assets/characters then node build.cjs.
Offline build dependencies: numpy, Pillow with WebP, Node with meshoptimizer 0.22.
"""
from pathlib import Path
import gzip, io, json, struct, subprocess, sys
import numpy as np
from PIL import Image

source=Path(sys.argv[1])
target=Path(__file__).resolve().parent
files=['deejay','female_dj','raver_m','raver_f','baggy_m','fashion_f','jungle_f']
def load(f):
 global j,b
 raw=f.read_bytes();l=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+l]);b=raw[28+l:]
def view(i):
 v=j['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
def acc(i):
 a=j['accessors'][i];return np.frombuffer(view(a['bufferView']),{5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4'}[a['componentType']],offset=a.get('byteOffset',0)).reshape(a['count'],-1)
def model(name):
 f=source/(name+'_idle.glb')
 load(f)
 m=j['meshes'][0]['primitives'][0];a={k:acc(v) for k,v in m['attributes'].items()}
 sk=j['skins'][0];names=[j['nodes'][n]['name'].split(':')[-1] for n in sk['joints']]
 bones=dict(zip(names,np.linalg.inv(acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))[:,:3,3]))
 t=j['materials'][m['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
 im=Image.open(io.BytesIO(view(j['images'][j['textures'][t]['source']]['bufferView']))).convert('RGB')
 return a,acc(m['indices']).ravel(),bones,im
tile=640
atlas=Image.new('RGB',(tile*4,tile*2))
out=bytearray(b'PH07')
# Bind directly from the inverse skin matrices, never a frame of the idle clip.
def xyz(v):return v[..., [0,2,1]]*[-1,1,1]
def axis(a,b):
 z=(a-b)/np.linalg.norm(a-b)
 x=np.cross([0,1,0],z);x/=np.linalg.norm(x)
 return np.stack((x,np.cross(z,x),z),axis=1)
for idx,name in enumerate(files):
 a,I,B,im=model(name)
 P=xyz(a['POSITION']);N=xyz(a['NORMAL']);B={k:xyz(v) for k,v in B.items()}
 uv=a['TEXCOORD_0']
 atlas.paste(im.resize((tile,tile),Image.Resampling.LANCZOS),(idx%4*tile,idx//4*tile))
 color=np.asarray(im.resize((512,512)))[(uv[:,1]*511).round().astype(int),(uv[:,0]*511).round().astype(int)]
 ids={'Hips':0,'Spine':1,'Spine1':1,'Spine2':1,'Neck':2,'Head':2,'HeadTop_End':2,'headfront':2}
 for side,j in [('Left',3),('Right',9)]:
  for k,o in zip(['Shoulder','Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase'],[1,j,j+1,j+2,j+3,j+4,j+5,j+5]):ids[side+k]=o
 W=np.zeros((len(P),15))
 for k,bone in enumerate(B):W[:,ids[bone]]+=np.sum((a['JOINTS_0']==k)*a['WEIGHTS_0'],1)
 W/=W.sum(1,keepdims=True)
 Q=np.zeros_like(P);M=np.zeros_like(N)
 def bind(j,origin,target,R=np.eye(3)):
  w=W[:,j,None]
  Q[:]+=w*((P-origin)@R.T+target)
  M[:]+=w*(N@R.T)
 hip=(B['LeftUpLeg']+B['RightUpLeg'])/2
 neck=B['Neck']
 bind(0,hip,[0,0,.94])
 bind(1,hip,[0,0,.94],np.diag([1,1,.555/(neck[2]-hip[2])]))
 bind(2,neck,[0,.01,1.495])
 for side,s,j in [('Left',-1,3),('Right',1,9)]:
  arm,elbow,hand,thigh,knee,foot=[B[side+k] for k in ['Arm','ForeArm','Hand','UpLeg','Leg','Foot']]
  def segment(j,a,b,x,z,Z):
   R=np.diag([1,1,(z-Z)/np.linalg.norm(a-b)])@axis(a,b).T
   bind(j,a,[s*x,0,z],R)
  segment(j,arm,elbow,.2,1.415,1.118)
  segment(j+1,elbow,hand,.2,1.118,.858)
  bind(j+2,hand,[s*.2,0,.858],axis(elbow,hand).T)
  segment(j+3,thigh,knee,.098,.94,.51)
  segment(j+4,knee,foot,.098,.51,.092)
  bind(j+5,foot,[s*.098,0,.092],np.diag([1,1,.092/foot[2]]))
 Q[:,2]=np.maximum(Q[:,2],0)
 M/=np.maximum(np.linalg.norm(M,axis=1,keepdims=True),1e-6)
 bones=np.argsort(-W,axis=1)[:,:2]
 w=np.take_along_axis(W,bones,axis=1)
 blend=np.rint(w[:,1]/w.sum(1)*255)
 # Spread arms before simplifying so a hand never merges with a trouser leg.
 _,first,inv=np.unique(P.round(5),axis=0,return_index=True,return_inverse=True)
 spread=Q.copy()
 for j,s in [(3,-1),(9,1)]:
  w=W[:,j:j+3].sum(1)
  spread[:,0]+=s*w*(1.54-Q[:,2]).clip(0,1)*1.5
 # Pass geometry to meshoptimizer in memory. Keep UV seams on the near mesh.
 data=I.astype('<u4').tobytes()+spread[first[inv]].astype('<f4').tobytes()
 js="""const s=require('meshoptimizer').MeshoptSimplifier
 const data=require('node:fs').readFileSync(0)
 const n=Number(process.argv[1])
 const ix=new Uint32Array(data.buffer,data.byteOffset,n)
 const pos=new Float32Array(data.buffer,data.byteOffset+n*4,data.length/4-n)
 s.ready.then(()=>process.stdout.write(Buffer.from(s.simplify(ix,pos,3,6400*3,.025)[0].buffer)))"""
 result=subprocess.run(['node','-e',js,str(len(I))],cwd=target,input=data,stdout=subprocess.PIPE,check=True)
 U,V=np.rint(uv*4095).astype('uint32').T
 coord=np.stack([U%256,V%256,U//256+16*(V//256)],1)
 print(name,Q.min(0).round(2),Q.max(0).round(2),end=' ')
 for lod in ['near','far']:
  if lod=='near':
   orig=np.frombuffer(result.stdout,dtype='<u4')
   key=np.column_stack([np.rint(P[orig]*10000),coord[orig]])
   _,rep,ix=np.unique(key,axis=0,return_index=True,return_inverse=True)
   sel=orig[rep]
  else:
   for step in np.arange(.038,.1,.002):
    _,rep,group=np.unique(np.floor(spread/step),axis=0,return_index=True,return_inverse=True)
    tri=group[I].reshape(-1,3)
    tri=tri[(tri[:,0]!=tri[:,1])&(tri[:,1]!=tri[:,2])&(tri[:,0]!=tri[:,2])]
    if len(tri)<1380:break
   ix=tri.ravel();sel=rep
   def mean(arr):
    v=np.zeros((len(sel),3))
    np.add.at(v,group,arr)
    return v/np.bincount(group)[:,None]
   weights=np.column_stack([np.bincount(group,weights=v) for v in W.T])
   bones[sel]=np.argsort(-weights,axis=1)[:,:2]
   w=np.take_along_axis(weights,bones[sel],axis=1)
   blend[sel]=np.rint(w[:,1]/w.sum(1)*255)
   Q[sel]=mean(Q)
   m=mean(M);M[sel]=m/np.maximum(np.linalg.norm(m,axis=1,keepdims=True),1e-5)
   color=color.copy();color[sel]=mean(color)
  rows=np.zeros((len(sel),16),dtype='uint8')
  rows[:,:6]=np.rint(Q[sel]*8192).astype('<i2').view('u1')
  rows[:,6:9]=np.rint(M[sel]*126).astype('i1').view('u1')
  rows[:,9:12]=(coord if lod=='near' else color)[sel]
  rows[:,12]=np.where(bones[sel,0]==2,1,5)
  rows[:,13:15]=bones[sel];rows[:,15]=blend[sel]
  out+=struct.pack('<II',len(sel),len(ix))+rows.tobytes()+ix.astype('<u2').tobytes()
  print(len(sel),len(ix)//3,end=' ')
 print()
atlas.save(target/'nightshift.webp',quality=84,method=5)
(target/'cast.bin').write_bytes(gzip.compress(out,mtime=0))
