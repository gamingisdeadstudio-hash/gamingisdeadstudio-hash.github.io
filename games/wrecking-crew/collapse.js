'use strict'
const chunks=[],dust=[]
const spriteCanvas=document.createElement('canvas')
spriteCanvas.width=spriteCanvas.height=128
const brush=spriteCanvas.getContext('2d'),glow=brush.createRadialGradient(64,64,0,64,64,64)
glow.addColorStop(0,'#fff');glow.addColorStop(.4,'#ffffffaa');glow.addColorStop(1,'#ffffff00')
brush.fillStyle=glow;brush.fillRect(0,0,128,128)
const cloudMap=new T.CanvasTexture(spriteCanvas)
function behindHazards(material){
  if(timeAttack){
    material.stencilWrite=true
    material.stencilRef=1
    material.stencilFunc=T.NotEqualStencilFunc
  }
  return material
}
const fallingMaterial=timeAttack?behindHazards(statue.material[1].clone()):
  downhill?statue.material[1]:statue.material
const smokePool=[],flashPool=[]
function takeCloud(flash){
  const pool=flash?flashPool:smokePool
  return pool.pop()||new T.Sprite(behindHazards(new T.SpriteMaterial({
    map:cloudMap,depthWrite:false,blending:flash?T.AdditiveBlending:T.NormalBlending
  })))
}
function releaseCloud(mesh){
  mesh.removeFromParent()
  const pool=mesh.material.blending===T.AdditiveBlending?flashPool:smokePool
  pool.push(mesh)
}
function puff(p,r,c,life,flash=false){
  if(dust.length>=180)return
  const mesh=takeCloud(flash)
  mesh.material.color.set(c);mesh.material.opacity=1
  mesh.position.copy(p);mesh.scale.setScalar(r);scene.add(mesh)
  dust.push({mesh,r,life,max:life})
}
function collapse(falling,multiplier){
  const groups=new Map()
  for(const b of falling){
    const id=key(Math.floor((b.x+3)/7),Math.floor(b.y/7),Math.floor((b.z+3)/7))
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(b)
  }
  for(const group of groups.values()){
    const center=V(),g=new T.BufferGeometry()
    let count=0
    for(const b of group){center.add(b.p);count+=b.tris.length}
    center.divideScalar(group.length)
    for(const name of ['position','normal','uv','color'])g.setAttribute(name,geometry.attributes[name])
    // Three also uses the sphere for draw sorting. Computing it from the
    // shared position attribute would scan the entire map for every chunk.
    // Bound only the indexed vertices, including overhanging facade details.
    const ids=new Uint32Array(count)
    drawSections(g,group,ids)
    g.setIndex(new T.BufferAttribute(ids,1))
    const position=g.attributes.position,vertex=V()
    let radiusSq=0
    for(const index of ids){
      vertex.fromBufferAttribute(position,index)
      radiusSq=Math.max(radiusSq,center.distanceToSquared(vertex))
    }
    g.boundingSphere=new T.Sphere(center,Math.sqrt(radiusSq))
    // City fragments never use the island's textured shell. Even an empty
    // shell group would force compilation of its normal-map shader on impact.
    const mesh=new T.Mesh(g,fallingMaterial),pivot=new T.Group()
    if(timeAttack)mesh.renderOrder=2
    mesh.position.copy(center).negate()
    pivot.position.copy(center);pivot.add(mesh);scene.add(pivot)
    chunks.push({pivot,g,group,multiplier,v:V(Math.random()*9-4.5,0,Math.random()*9-4.5),spin:V().randomDirection()})
  }
}
function updateCollapse(dt,clear=false,replay=false){
  let pointsLanded=0,impactPoint
  for(let i=chunks.length-1;i>=0;i--){
    const {pivot,g,group,v,spin}=chunks[i]
    v.y-=12*dt;pivot.position.addScaledVector(v,dt);pivot.rotateOnAxis(spin,dt*.8)
    if(clear||pivot.position.y<roadY(pivot.position.z)+2){
      if(!clear&&!replay){
        pointsLanded+=group.length*chunks[i].multiplier*3
        impactPoint=pivot.position
        const force=Math.min(1,group.length/90)*Math.max(.15,1-pivot.position.distanceTo(eye.position)/100)
        shake=Math.max(shake,force*(timeAttack?.014:.052))
        if(now>impactTime){
          sound(68,.64,force*.6);sound(0,.84,force*.64,true);impactTime=now+.15
        }
        puff(pivot.position,16,0xb7aa96,1.3)
        for(let j=0;j<group.length;j+=8)fragment({p:pivot.position,shade:group[j].shade},null,true,false)
      }
      scene.remove(pivot)
      // Only the index belongs to this fragment.
      for(const name of ['position','normal','uv','color'])g.deleteAttribute(name)
      g.dispose();chunks.splice(i,1)
    }
  }
  if(pointsLanded)touchdown(impactPoint,pointsLanded)
  for(let j=dust.length-1;j>=0;j--){
    const f=dust[j],k=(f.life-=dt)/f.max
    if(clear||k<=0){
      releaseCloud(f.mesh);dust.splice(j,1);continue
    }
    f.mesh.position.y+=dt*4;f.mesh.scale.setScalar(f.r*(2-k))
    f.mesh.material.opacity=k
  }
}



