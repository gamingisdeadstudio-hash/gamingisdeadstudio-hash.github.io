'use strict'
// Subdivide long edges while retaining the original shading and UV seams.
function decode(data,Type){
  return new Type(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
}
const source=decode(vertices,Float32Array),indices=decode(faces,Uint16Array)
const points=[],midpoints=new Map(),cells=new Map(),allCells=[]
const key=(x,y,z)=>x+256*z+524288*y
const neighbors=[]
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)
  if(x||y||z)neighbors.push(key(x,y,z))
if(downhill)for(const axis of [2,512,1048576])neighbors.push(axis,-axis)
if(!downhill)for(let i=0;i<source.length;i+=8)points.push(Array.from(source.subarray(i,i+8)))
function mid(a,b){
  const k=Math.min(a,b)*1000000+Math.max(a,b)
  if(!midpoints.has(k))midpoints.set(k,points.push(points[a].map((v,j)=>(v+points[b][j])*.5))-1)
  return midpoints.get(k)
}
function dist(a,b){
  const p=points[a],q=points[b]
  return (p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2
}
function divide(a,b,c){
  const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a)
  if(Math.max(ab,bc,ca)>1.12){
    if(bc>=ab&&bc>=ca)[a,b,c]=[b,c,a]
    else if(ca>=ab)[a,b,c]=[c,a,b]
    const m=mid(a,b)
    divide(a,m,c);divide(m,b,c);return
  }
  const center=j=>Math.round((points[a][j]+points[b][j]+points[c][j])/3)
  const x=center(0),y=center(1),z=center(2),id=key(x,y,z)
  if(!cells.has(id))cells.set(id,{id,x,y,z,p:V(x,y,z).multiplyScalar(2),shade:y>95?0xe09926:y>34?0x569b89:0x938776,tris:[]})
  cells.get(id).tris.push(a,b,c)
}
if(!downhill)for(let j=0;j<indices.length;j+=3)divide(indices[j],indices[j+1],indices[j+2])
midpoints.clear()
for(const point of points)for(let j=0;j<3;j++)point[j]*=2
const shellVertices=points.length
if(!downhill)constructSite()

const geometry=new T.BufferGeometry()
if(downhill)buildDistricts(geometry)
else {
for(const [name,start,count] of [['position',0,3],['normal',3,3],['uv',6,2]]){
  const data=new Float32Array(points.length*count)
  points.forEach((v,i)=>{for(let j=0;j<count;j++)data[i*count+j]=v[start+j]})
  geometry.setAttribute(name,new T.BufferAttribute(data,count))
}
const pigments=new Float32Array(points.length*3).fill(1)
for(let i=shellVertices;i<points.length;i++)color.set(points[i][8]).toArray(pigments,i*3)
geometry.setAttribute('color',new T.BufferAttribute(pigments,3))
points.length=0
geometry.normalizeNormals()
}
allCells.push(...cells.values())
const total=cells.size
const index=downhill?null:new T.BufferAttribute(new Uint32Array(allCells.reduce((n,b)=>n+b.tris.length,0)),1)
if(index)geometry.setIndex(index)
const loader=new T.TextureLoader()
const map=downhill?new T.Texture():loader.load('data:image/jpeg;base64,'+patina),normalMap=downhill?new T.Texture():loader.load('data:image/jpeg;base64,'+relief)
map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;normalMap.anisotropy=4
const statue=new T.Mesh(geometry,[new T.MeshStandardMaterial({map,normalMap,side:T.DoubleSide,roughness:.79,normalScale:new T.Vector2(.65,.65)}),new T.MeshStandardMaterial({vertexColors:true,roughness:.72,map:timeAttack?facadeAtlas():null})])
statue.castShadow=statue.receiveShadow=true
if(downhill)createStreetMeshes(geometry,statue.material[1]);else scene.add(statue)
// Group the original textured skin and the new vertex-colored structure separately.
function drawSections(g,blocks,buffer){
  let n=0
  g.clearGroups()
  for(const b of blocks){
    for(let i=0;i<b.skin;i++)buffer[n++]=b.tris[i]
  }
  g.addGroup(0,n,0)
  const split=n
  for(const b of blocks){
    if(b.skin===b.tris.length)continue
    for(let i=b.skin;i<b.tris.length;i++)buffer[n++]=b.tris[i]
  }
  g.addGroup(split,n-split,1)
  g.setDrawRange(0,n)
}
function redraw(dirty){
  if(downhill){refreshStreet(dirty);return}
  drawSections(geometry,Array.from(cells.values()),index.array)
  index.needsUpdate=true
  renderer.shadowMap.needsUpdate=true
}
function build(){
  cells.clear()
  for(const b of allCells){b.active=true;cells.set(b.id,b)}
  redraw()
}
build()
// Cache the original graph and test active links without rebuilding a set on each impact.
const visitQueue=new Array(total)
let generation=0
for(const b of allCells){
  b.links=neighbors.map(step=>cells.get(b.id+step)).filter(Boolean)
  b.active=true;b.visited=0
}
function unsupported(lost){
  generation++
  if(downhill&&lost){
    // Only components bordering a removed cell can have lost their support.
    // Once a search reaches an anchor, every cell queued by it is supported.
    const falling=[]
    for(const [removed] of lost)for(const start of removed.links){
      if(!start.active||start.anchored||start.visited===generation)continue
      let head=0,tail=1,supported=false
      start.visited=generation;visitQueue[0]=start
      while(head<tail&&!supported){
        for(const next of visitQueue[head++].links){
          if(!next.active)continue
          if(next.anchored||next.supported===generation){supported=true;break}
          if(next.visited===generation)continue
          next.visited=generation
          visitQueue[tail++]=next
        }
      }
      for(let i=0;i<tail;i++){
        if(supported)visitQueue[i].supported=generation
        else falling.push(visitQueue[i])
      }
    }
    return falling
  }
  let head=0,tail=0
  for(const b of cells.values())if(downhill?b.anchored:!b.y){visitQueue[tail++]=b;b.visited=generation}
  while(head<tail){
    for(const next of visitQueue[head++].links){
      if(next.active&&next.visited!==generation){
        next.visited=generation
        visitQueue[tail++]=next
      }
    }
  }
  if(tail===cells.size)return []
  return Array.from(cells.values()).filter(b=>b.visited!==generation)
}
// Reject distant cell centers first. The largest panel fits inside a 4-unit sphere.
const pickRay=new T.Ray(),aPick=V(),bPick=V(),cPick=V(),atPick=V()
function hit(o,d,limit=Infinity){
  pickRay.set(o,d)
  let distance=limit*limit+1e-8,result
  const attr=geometry.attributes.position
  const candidates=Number.isFinite(limit)?nearSegment(o,d,limit):cells.values()
  for(const b of candidates){
    if(pickRay.distanceSqToPoint(b.p)>16)continue
    const ids=b.tris
    for(let i=0;i<ids.length;i+=3){
      aPick.fromBufferAttribute(attr,ids[i])
      bPick.fromBufferAttribute(attr,ids[i+1])
      cPick.fromBufferAttribute(attr,ids[i+2])
      if(pickRay.intersectTriangle(aPick,bPick,cPick,false,atPick)){
        const dist=o.distanceToSquared(atPick)
        if(dist<distance){distance=dist;result=atPick.clone()}
      }
    }
  }
  return result
}

// Look up only the cells crossed by this frame of travel, including panel overhangs.
function* nearSegment(o,d,length){
  const lo=[],hi=[]
  for(const axis of ['x','y','z']){
    const end=o[axis]+d[axis]*length
    lo.push(Math.ceil((Math.min(o[axis],end)-4)/2))
    hi.push(Math.floor((Math.max(o[axis],end)+4)/2))
  }
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){
    const cell=cells.get(key(x,y,z))
    if(cell)yield cell
  }
}
