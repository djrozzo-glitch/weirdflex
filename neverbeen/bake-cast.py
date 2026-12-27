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
tile=1024
atlas=Image.new('RGB',(tile*4,tile*2))
out=bytearray(b'PH07')
# Bind directly from the inverse skin matrices, never a frame of the idle clip.
def xyz(v):return v[..., [0,2,1]]*[-1,1,1]
def axis(a,b):
 z=(a-b)/np.linalg.norm(a-b)
 x=np.cross([0,1,0],z);x/=np.linalg.norm(x)
 return np.stack((x,np.cross(z,x),z),axis=1)
def face_patch(Q,I,uv,im):
 # Bake a continuous frontal sample into the spare eighth atlas tile.
 # Small disconnected UV islands otherwise pull black texels into cheeks.
 from PIL import ImageFilter
 rgb=np.asarray(im)
 xy=np.column_stack(((Q[:,0]+.128)*1000,(1.89-Q[:,2])*1000))
 tr=I.reshape(-1,3)
 ok=(Q[:,2]>1.45)&(Q[:,1]>-.03)&(abs(Q[:,0])<.15)
 tr=tr[ok[tr].any(1)]
 depth=np.full((512,256),-1.)
 out=np.zeros((512,256,3),dtype='uint8')
 for tri in tr:
  a,b,c=xy[tri]
  u,v=b-a,c-a
  det=u[0]*v[1]-u[1]*v[0]
  if abs(det)<.01:continue
  x0,y0=np.maximum(0,np.floor(np.minimum(np.minimum(a,b),c))).astype(int)
  x1,y1=np.minimum([256,512],np.ceil(np.maximum(np.maximum(a,b),c))).astype(int)
  if x1<=x0 or y1<=y0:continue
  y,x=np.mgrid[y0:y1,x0:x1]
  X=x+.5-a[0];Y=y+.5-a[1]
  f=(X*v[1]-Y*v[0])/det;g=(Y*u[0]-X*u[1])/det
  w=np.stack([1-f-g,f,g],axis=-1)
  z=w@Q[tri,1]
  mask=(w.min(2)>=-1e-6)&(z>depth[y,x])
  if not mask.any():continue
  y,x=y[mask],x[mask]
  depth[y,x]=z[mask]
  U,V=((w[mask]@uv[tri])*im.width).astype(int).clip(0,im.width-1).T
  out[y,x]=rgb[V,U]
 patch=Image.fromarray(out)
 median=patch.filter(ImageFilter.MedianFilter(5))
 return Image.blend(patch,median,.82)
for idx,name in enumerate(files):
 a,I,B,im=model(name)
 P=xyz(a['POSITION']);N=xyz(a['NORMAL']);B={k:xyz(v) for k,v in B.items()}
 uv=a['TEXCOORD_0']
 atlas.paste(im.resize((tile,tile),Image.Resampling.LANCZOS),(idx%4*tile,idx//4*tile))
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
 atlas.paste(face_patch(Q,I,uv,im),(3072+256*(idx%4),1024+512*(idx//4)))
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
 # Preserve the original head and the UV islands around eyes and lips.
 # Share split normals on coincident UVs before edge collapse. Include UV
 # distortion in the cost for both meshes so distant clothes stay intact.
 U,V=np.rint(uv*4095).astype('uint32').T
 coord=np.stack([U%256,V%256,U//256+16*(V//256)],1)
 _,rep,remap=np.unique(np.column_stack([inv,coord]),axis=0,return_index=True,return_inverse=True)
 data=remap[I].astype('<u4').tobytes()+spread[first[inv[rep]]].astype('<f4').tobytes()
 data+=uv[rep].astype('<f4').tobytes()+(Q[rep,2]>1.495).astype('u1').tobytes()
 js="""const s=require('meshoptimizer').MeshoptSimplifier
 const data=require('node:fs').readFileSync(0)
 const n=Number(process.argv[1]),m=Number(process.argv[2])
 const ix=new Uint32Array(data.buffer,data.byteOffset,n)
 const pos=new Float32Array(data.buffer,data.byteOffset+n*4,m*3)
 const uv=new Float32Array(data.buffer,data.byteOffset+n*4+m*12,m*2)
 const head=new Uint8Array(data.buffer,data.byteOffset+n*4+m*20,m)
 s.useExperimentalFeatures=true
 s.ready.then(()=>{
  const simplify=(count,lock)=>s.simplifyWithAttributes(ix,pos,3,uv,2,[.24,.24],lock,count*3,.1)[0]
  const near=simplify(10400,head),far=simplify(2600,null)
  process.stdout.write(Buffer.concat([Buffer.from(Uint32Array.of(near.length).buffer),Buffer.from(near.buffer),Buffer.from(far.buffer)]))
 })"""
 result=subprocess.run(['node','-e',js,str(len(I)),str(len(rep))],cwd=target,input=data,stdout=subprocess.PIPE,check=True)
 indices=np.frombuffer(result.stdout,dtype='<u4')
 print(name,end=' ')
 for lod in np.split(indices[1:],[indices[0]]):
  used,ix=np.unique(lod,return_inverse=True)
  sel=rep[used]
  rows=np.zeros((len(sel),16),dtype='uint8')
  rows[:,:6]=np.rint(Q[sel]*8192).astype('<i2').view('u1')
  rows[:,6:9]=np.rint(M[sel]*126).astype('i1').view('u1')
  rows[:,9:12]=coord[sel]
  rows[:,12]=np.where(bones[sel,0]==2,1,5)
  rows[:,13:15]=bones[sel];rows[:,15]=blend[sel]
  out+=struct.pack('<II',len(sel),len(ix))+rows.tobytes()+ix.astype('<u2').tobytes()
  print(len(sel),len(ix)//3,end=' ')
 print()
atlas.save(target/'nightshift.webp',quality=87,method=5)
(target/'cast.bin').write_bytes(gzip.compress(out,mtime=0))
