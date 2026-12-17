'use strict'
// A short row of beveled-looking pixel digits built as world-space geometry.
const glyphs={
  '+':[0,4,4,31,4,4,0],0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],
  2:[14,17,1,6,8,16,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],
  5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],
  8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14]
}
const pops=[],loot=[]
let popIndex=0,impactTotal=0,impactLeft=0,nextChord=0
function digitsMesh(value,accent){
  const text='+'+value,verts=[],rgb=[],ids=[]
  const face=new T.Color(accent),edge=new T.Color(0x17152d)
  function bar(x,y,z,w,h,d,c){
    const base=verts.length/3
    for(let i=0;i<24;i++){
      const p=cube.attributes.position
      verts.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d)
      rgb.push(c.r,c.g,c.b)
    }
    for(const id of cube.index.array)ids.push(base+id)
  }
  for(let i=0;i<text.length;i++)glyphs[text[i]].forEach((bits,row)=>{
    for(let x=0;x<5;x++){
      if(!(bits&(16>>x)))continue
      const start=x
      while(x<4&&bits&(16>>(x+1)))x++
      const cx=(i-(text.length-1)/2)*6.5+(start+x)/2-2,w=x-start+1
      bar(cx,2.88-row,-.38,w+.85,2.08,.72,edge)
      bar(cx,3-row,.15,w,1.015,.32,face)
    }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ids)
  return g
}
function removePop(i){
  const {mesh}=pops.splice(i,1)[0]
  scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()
}
function popPoints(point,amount,landing,mult){
  const wave=landing&&pops.find(p=>p.landing&&p.age<.33&&p.origin.distanceTo(point)<24)
  if(wave){
    wave.amount+=amount
    wave.mesh.geometry.dispose()
    wave.mesh.geometry=digitsMesh(wave.amount,wave.accent)
    return
  }
  const big=landing||amount>=1000
  const accent=landing?0xff89bd:mult>=5?0x73ffe6:0xffe569
  const mesh=new T.Mesh(digitsMesh(amount,accent),new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:true,fog:false
  }))
  const distance=point.distanceTo(eye.position)
  const unit=T.MathUtils.clamp(distance*.006, .018, .95)*(big?1.18:1)
  const origin=point.clone()
  const side=popIndex++%2?1:-1
  origin.addScaledVector(V(1,0,0).applyQuaternion(eye.quaternion),unit*side*6)
  origin.addScaledVector(V(0,1,0).applyQuaternion(eye.quaternion),unit*16)
  origin.lerp(eye.position,.085)
  scene.add(mesh)
  pops.push({mesh,amount,origin,unit,landing,age:0,life:big?1.2:.88,accent})
  if(pops.length>10)removePop(0)
  chime(3+mult,.01,.045,.14)
  if(big&&pointSounds&&audio&&!muted&&now>=nextChord){
    if(landing)track?.duck()
    sound(125,.27,.15,false,pointOutput())
    chime(7,.04,.05);chime(14,.09,.05);chime(19,.14,.04)
    nextChord=now+.34
  }
}
const coinMesh=new T.InstancedMesh(new T.CylinderGeometry(.55,.55,.16,10),
  new T.MeshStandardMaterial({color:0xffca26,emissive:0x9a4600,roughness:.36,metalness:.22}),96)
coinMesh.frustumCulled=false;coinMesh.count=0;scene.add(coinMesh)
const projected=V(),tokenMatrix=new T.Matrix4(),turn=new T.Euler()
function dropPoints(point,amount,mult,landing){
  popPoints(point,amount,landing,mult)
  const n=Math.max(1,Math.min(amount,Math.ceil(Math.sqrt(amount)*.52),landing?12:8,90-loot.length))
  const size=T.MathUtils.clamp(point.distanceTo(eye.position)*.013,.09,1.65)
  for(let i=0;i<n;i++){
    const angle=Math.random()*Math.PI*2
    const v=V(Math.cos(angle)*6,6+Math.random()*7,Math.sin(angle)*6).multiplyScalar(size)
    v.addScaledVector(eye.position.clone().sub(point).normalize(),size*5)
    loot.push({p:point.clone(),v,size,age:0,angle,duration:.64+Math.random()*.42,
      value:Math.floor(amount/n)+(i<amount%n?1:0)})
  }
}
function animatePickups(dt){
  eye.updateMatrixWorld()
  for(let i=pops.length-1;i>=0;i--){
    const p=pops[i],t=(p.age+=dt)/p.life
    if(t>=1){removePop(i);continue}
    const m=p.mesh
    m.position.copy(p.origin);m.position.y+=p.unit*(13*t+2*Math.sin(Math.PI*t))
    m.quaternion.copy(eye.quaternion)
    m.rotateY(.24*Math.exp(-t*5))
    const distance=m.position.distanceTo(eye.position)
    const size=Math.min(p.unit,distance*.009)*(1+.2*Math.sin(t*21)*Math.exp(-t*6))
    m.scale.setScalar(size)
    projected.copy(m.position).project(eye)
    // Keep a quiet area around the reticle even if the player swings back across a score.
    const gap=Math.hypot(Math.max(0,Math.abs(projected.x)*eye.aspect-.16),projected.y)
    m.material.opacity=Math.min(1,(1-t)*4)*T.MathUtils.smoothstep(gap,.075,.16)
    m.visible=m.material.opacity>.01
  }
  let collected=0
  coinMesh.count=0
  for(let i=loot.length-1;i>=0;i--){
    const c=loot[i],t=(c.age+=dt)/c.duration
    if(t>=1){collected+=c.value;loot.splice(i,1);continue}
    c.v.y-=c.size*26*dt;c.p.addScaledVector(c.v,dt)
    projected.copy(c.p).project(eye)
    const gap=Math.hypot(projected.x*eye.aspect,projected.y)
    if(coinMesh.count>=96||gap<.1||projected.z>1)continue
    const s=Math.min(c.size,c.p.distanceTo(eye.position)*.025)*Math.min(1,(1-t)*4,t*12)
    turn.set(1.37,c.angle+t*10,.3,'YXZ')
    tokenMatrix.makeRotationFromEuler(turn).scale(V(s,s,s)).setPosition(c.p)
    coinMesh.setMatrixAt(coinMesh.count++,tokenMatrix)
  }
  if(coinMesh.count)coinMesh.instanceMatrix.needsUpdate=true
  return collected
}

