'use strict'
const keys=new Set(),rubble=[],mines=[],shots=[],effects=[]
const debris=batch(1900,new T.MeshLambertMaterial()),sparks=batch(900,new T.MeshBasicMaterial())
// Keep a bounded bed of rubble until the player rebuilds.
const shards=new T.InstancedMesh(new T.DodecahedronGeometry(.56),new T.MeshStandardMaterial({flatShading:true}),2500)
shards.frustumCulled=false;shards.receiveShadow=true;shards.count=0;scene.add(shards)
let settled=0,impactTime=0
const flyingRocks=new T.InstancedMesh(shards.geometry,shards.material,1900)
flyingRocks.frustumCulled=false;flyingRocks.count=0;scene.add(flyingRocks)
if(timeAttack){
  for(const mesh of [shards,flyingRocks,sparks]){
    mesh.renderOrder=2
    behindHazards(mesh.material)
  }
}
function drawRock(mesh,b,i,angle){
  const s=b.size
  matrix.makeRotationFromEuler(new T.Euler(angle,b.spin,angle*.56))
  matrix.scale(V(s,s*.56,s*.81)).setPosition(b.p)
  mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(b.c).multiplyScalar(b.tint))
}
let dragMode=false,yaw,pitch,shake=0,now=0,messageUntil=0,muted=false,audio,won=false
home();resetTrial()
function say(msg,time=1.45){$('toast').textContent=msg;messageUntil=now+time}
function sound(freq,dur,volume,noise=false,output=null){
  if(!audio||muted)return
  const t=audio.currentTime,g=audio.createGain()
  let s
  if(noise){
    s=audio.createBufferSource()
    const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*dur),audio.sampleRate)
    const v=buf.getChannelData(0)
    for(let i=1;i<v.length;i++)v[i]=v[i-1]*.83+(Math.random()-.5)*.54
    s.buffer=buf
  }else{
    s=audio.createOscillator();s.frequency.setValueAtTime(freq,t)
    s.frequency.exponentialRampToValueAtTime(freq*.21,t+dur)
  }
  g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.001,t+dur)
  s.connect(g).connect(output||effectsOutput());s.start(t);s.stop(t+dur)
}
function fx(p,r,c,life=.4,end=null){
  effects.push({p,r,c,life,max:life,end})
}
function burst(p,r,gravity=false){
  const c=gravity?violet:0xffae25
  puff(p,r*1.55,c,.18,true);puff(p,r*.86,0xfff8d3,.12,true)
  for(let i=0;i<6;i++)puff(p.clone().addScaledVector(V().randomDirection(),r*.66),r*.67,0xa9a096,.42+Math.random()*.42)
  for(let i=0;i<24;i++){
    const v=V().randomDirection().multiplyScalar(r*(1+Math.random()))
    fx(p,.12+r*.027,c,.3+Math.random()*.42,p.clone().add(v))
  }
}
function fragment(b,p,fall,gravity){
  const v=fall?V().randomDirection().multiplyScalar(8):b.p.clone().sub(p).normalize().multiplyScalar(9+Math.random()*17)
  if(gravity)v.multiplyScalar(-1.6)
  if(!fall)v.y+=7
  const size=fall?.7+Math.random()*.85:.18+Math.random()*.54
  rubble.push({p:b.p.clone(),v,c:b.shade,spin:Math.random()*6.28,tint:.55+Math.random()*.6,life:0,size})
}
function damage(centers,r,gravity=false){
  if(climbing)return
  records?.capture('impact',r,gravity,centers.map(p=>p.toArray()))
  const lost=[]
  const dirty=new Set()
  if(downhill){
    for(const p of centers)for(const sector of streets){
      if(sector.bounds.distanceToPoint(p)>r)continue
      for(const b of sector.parts){
        if(!b.active||b.permanent||p.distanceToSquared(b.p)>r*r)continue
        b.active=false;cells.delete(b.id);lost.push([b,p])
        dirty.add(sector)
      }
    }
  }else for(const b of cells.values()){
    const p=centers.find(p=>p.distanceToSquared(b.p)<=r*r)
    if(p){b.active=false;cells.delete(b.id);lost.push([b,p])}
  }
  if(!lost.length)return
  const priorDown=trial.buildings
  const mark=$('aim')
  mark.animate([{transform:'translate(-50%,-50%) scale(1.45)',filter:'drop-shadow(0 0 4px #ffae25)'},{transform:'translate(-50%,-50%) scale(1)'}],{duration:145})
  const falling=unsupported(lost)
  for(const b of falling){b.active=false;cells.delete(b.id);if(downhill)dirty.add(b.sector)}
  if(downhill){
    // A hit on a sector boundary may reveal a wall in the adjacent sector.
    for(const [b] of lost)markExposed(b,dirty)
    for(const b of falling)markExposed(b,dirty)
  }
  const fragmentStep=Math.ceil(lost.length/350)
  for(let i=0;i<lost.length;i+=fragmentStep)fragment(...lost[i],false,gravity)
  if(lost.length>100||falling.length>0)track?.duck()
  const multiplier=timeAttack?0:reward(lost)
  collapse(falling,multiplier)
  if(downhill&&!timeAttack){
    for(const [b] of lost)countTower(b)
    for(const b of falling)countTower(b)
  }
  if(rubble.length>1800)rubble.splice(0,rubble.length-1800)
  for(const p of centers)burst(p,r,gravity)
  shake=Math.max(shake,(falling.length>100?.036:r*.002)*(timeAttack?.3:1))
  sound(gravity?260:90,.38,.31);sound(0,falling.length>100?1.3:.52,.48,true)
  redraw(dirty)
  routeMap?.invalidate()
  if(falling.length>100){sound(54,1.35,.42);sound(0,1.65,.3,true)}
  if(!cells.size){
    won=true;say('Site cleared   •   R to rebuild',Infinity)
    mines.length=shots.length=0
  }else if(!timeAttack&&cells.size<total*.07)say('C to find remaining pieces',3)
  else if(!timeAttack&&falling.length>60&&trial.buildings===priorDown)say(falling.length.toLocaleString()+' pieces falling',.85)
}
function trigger(){
  if(!mines.length){if(!won)say('No mines placed');return}
  damage(mines.splice(0),14)
  if(!won&&selected===2)$('hint').textContent=tips[2]
}
// Sweep the curved path in short segments so new holes stay open to later shots.
function advanceRocket(s,dt){
  while(dt>0){
    const step=Math.min(dt,.035)
    dt-=step
    const delta=s.v.clone().multiplyScalar(step)
    delta.y-=6*step*step
    s.v.y-=12*step;s.t+=step
    const length=delta.length(),dir=delta.normalize()
    let surface=hit(s.p,dir,length)
    const descent=(downhill&&!climbing?.25*dir.z:0)-dir.y
    const altitude=s.p.y-roadY(s.p.z)
    if(descent>0&&altitude>=0){
      const distance=altitude/descent
      if(distance<=length&&(!surface||distance<s.p.distanceTo(surface))){
        const ground=s.p.clone().addScaledVector(dir,distance)
        if(onLand(ground))surface=ground
      }
    }
    if(surface){
      rocketBoost(surface,dir)
      const count=cells.size
      damage([surface],14)
      if(cells.size===count){
        burst(surface,2.4)
        sound(74,.4,.26);sound(0,.27,.25,true)
      }
      return true
    }
    s.p.addScaledVector(dir,length)

    if(s.p.y< -3){puff(s.p,3,0xbbeeff,.36);return true}
    if(s.t>4)return true
  }
  const p=s.p.clone().addScaledVector(s.offset,Math.exp(-s.t*12))
  const size=1.3*Math.min(.85,.09+s.t*3)
  put(sparks,...p.toArray(),size,size,size,yellow)
  fx(p,size*.72,0xff782f,.21)
  return false
}
// Share the cooldown across tools. Only the last 40 ms accept an early click.
const fireInterval=1000/7.2,clickWindow=40
let nextFire=0,fireHeld=false
function stopFiring(){
  fireHeld=bufferedClick=false
}
function use(repeat=false){
  if(timeAttack&&selected!==1)equip(1)
  if(won&&selected!==1)return
  const time=performance.now()
  if(downhill&&time<nextFire){
    if(nextFire-time<=clickWindow)bufferedClick=true
    return
  }
  bufferedClick=false
  // Keep the cadence across frame boundaries, without replaying missed shots.
  nextFire=(repeat&&time-nextFire<fireInterval/2?nextFire:time)+fireInterval
  startTrial()
  eye.rotation.set(pitch,yaw,0,'YXZ')
  const dir=eye.getWorldDirection(V())
  kick=1
  records?.capture('fire',selected,eye.position.toArray(),dir.toArray())
  if(selected===1){
    const offset=V(.44,-.33,0).applyQuaternion(eye.quaternion)
    shots.push({kind:1,p:eye.position.clone(),v:dir.multiplyScalar(175),offset,t:0})
    sound(0,.34,.45,true)
    return
  }
  const target=hit(eye.position,dir)
  if(!target){say('Aim at the site  •  C to center',.8);if(selected===0)sound(0,.15,.13,true);return}
  const start=eye.localToWorld(V(.44,-.33,-1.3))
  switch(selected){
    case 0:
      if(target.distanceTo(eye.position)>3){say('Move closer to swing  •  2 for rockets',1);sound(0,.15,.13,true);break}
      damage([target],2.65);break
    case 2:
      mines.push(target);sound(950,.13,.14)
      $('hint').textContent=mines.length+' planted  •  F to trigger'
      break
    case 3:{
      const points=[target]
      for(let j=0;j<7;j++)points.push(target.clone().add(V().randomDirection().multiplyScalar(11)))
      shots.push({start,target,points,t:0,dur:.65,kind:3});sound(260,.23,.18);break
    }
    case 4:
      effects.push({p:start,end:target,beam:true,r:.25,life:.11,max:.11,c:blue})
      sound(720,.09,.08);damage([target],4);break
    case 5:
      shots.push({start,target,t:0,dur:.83,kind:5});sound(460,.88,.18);break
  }
}
function animate(dt){
  if(!timeAttack)updateRewards(dt)
  updateCollapse(dt);debris.count=sparks.count=0
  for(let j=shots.length-1;j>=0;j--){
    const s=shots[j]
    if(s.kind===1){
      if(advanceRocket(s,dt))shots.splice(j,1)
      if(!shots.length)break
      continue
    }
    const u=Math.min(1,(s.t+=dt)/s.dur)
    const p=s.start.clone().lerp(s.target,u)
    if(s.kind===3)p.y+=15*Math.sin(u*Math.PI)
    const size=s.kind===5?1+6*u:1
    put(sparks,...p.toArray(),size,size,size,s.kind===5?violet:yellow)
    fx(p,size*.69,s.kind===5?violet:0xff782f,.26)
    if(u>=1){
      shots.splice(j,1)
      damage(s.points||[s.target],s.kind===5?22:9,s.kind===5)
      if(won)break
    }
  }

  for(const p of mines.slice(-140)){
    put(debris,p.x,p.y,p.z,1.7,1.7,1.7,black)
    put(sparks,p.x,p.y,p.z,1.84,1.84,1.84,Math.sin(now*9)>0?red:yellow)
  }
  const oldSettled=settled
  let moving=0
  for(let i=rubble.length-1;i>=0;i--){
    const b=rubble[i]
    b.life+=dt;b.v.y-=13.5*dt;b.p.addScaledVector(b.v,dt)
    const floor=roadY(b.p.z)+.24*b.size
    if(b.p.y<floor){
      if(!onLand(b.p)){rubble.splice(i,1);continue}
      b.p.y=floor
      if(Math.abs(b.v.y)<3){
        drawRock(shards,b,settled++%2500,0);rubble.splice(i,1);continue
      }
      b.v.y*=-.23;b.v.x*=.49;b.v.z*=.49
    }
    if(moving<1900)drawRock(flyingRocks,b,moving++,b.life*b.spin)
  }
  flyingRocks.count=moving
  if(moving)flyingRocks.instanceMatrix.needsUpdate=flyingRocks.instanceColor.needsUpdate=true
  shards.count=Math.min(settled,2500)
  if(oldSettled!==settled)shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
  for(let i=effects.length-1;i>=0;i--){
    const f=effects[i],k=(f.life-=dt)/f.max
    if(k<=0){effects.splice(i,1);continue}
    if(sparks.count>=895)continue
    if(f.beam){
      const mid=f.p.clone().lerp(f.end,.5)
      matrix.lookAt(f.p,f.end,V(0,1,0)).scale(V(f.r,f.r,f.p.distanceTo(f.end))).setPosition(mid)
      sparks.setMatrixAt(sparks.count,matrix);sparks.setColorAt(sparks.count++,color.set(f.c))
    }else{
      const p=f.end?f.p.clone().lerp(f.end,1-k):f.p,s=f.r*k
      put(sparks,...p.toArray(),s,s,s,f.c)
    }
  }
  for(const b of [debris,sparks])if(b.count)b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true
}
function reset(){
  stopFiring()
  nextFire=0
  clearRewards()
  flyingRocks.count=0
  settled=shards.count=0
  updateCollapse(0,true);home();build();won=false;shake=kick=0
  shots.length=effects.length=mines.length=rubble.length=0
  for(const tile of boostTiles.values())tile.pad.used=false
  resetTrial()
  routeMap?.invalidate()
  equip(timeAttack?1:selected);say(climbing?'Climb restarted':'Site restored')
}
$('reset').onclick=reset
$('controls').onclick=()=>$('help').hidden=!$('help').hidden
$('sound').onclick=()=>{muted=!muted;track?.sync();$('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M15 8q5 4 0 8M18 5q8 7 0 14')}
onkeydown=e=>{
  if($('entry').open)return
  if(records?.open){records.key(e);return}
  if(e.code==='KeyL'&&!e.repeat&&records&&$('gear').hidden){records.show();return}
  if(trial.state==='finished'||trial.state==='settling'){
    if(!e.repeat&&(e.code==='KeyR'||e.code==='Enter')){e.preventDefault();restartTrial()}
    return
  }
  if(e.target?.type==='range'&&e.code.startsWith('Arrow'))return
  if(timeAttack&&['KeyG','KeyF','KeyC'].includes(e.code))return
  if(e.code==='KeyG'||(e.code==='Escape'&&!$('gear').hidden)){
    if(!e.repeat)menu($('gear').hidden)
    e.preventDefault();return
  }
  if(!$('gear').hidden)return
  if(e.code==='Space'&&!e.repeat){jump=true;jumpBuffer=.15}
  if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code))startTrial()
  keys.add(e.code)
  if(e.repeat)return
  if(!timeAttack&&/^Digit[1-6]$/.test(e.code))equip(Number(e.code.slice(-1))-1)
  if(e.code==='KeyB')rival?.toggle()
  if(e.code==='KeyR')reset()
  if(e.code==='KeyC'&&cells.size){
    const b=allCells.find(b=>b.active&&!b.permanent),target=V()
    if(!b)return
    for(const i of b.tris.slice(0,3))target.add(V().fromBufferAttribute(geometry.attributes.position,i).multiplyScalar(1/3))
    const d=target.clone().sub(eye.position)
    yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
  }
  if(e.code==='KeyF')trigger()
  if(!timeAttack&&e.code==='KeyP')$('pointAudio').click()
  if(e.code==='KeyT')selectSong((song+1)%trackButtons.length)
  if(e.code==='KeyN')$('music').click()
  if(e.code==='KeyM')$('sound').click()
  if(e.code==='KeyH')$('controls').click()
  if(e.code==='Space')e.preventDefault()
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();jump=false;stopFiring()}
document.addEventListener('visibilitychange',stopFiring)
window.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false})
document.onpointerlockchange=()=>{
  stopFiring()
  keys.clear()
  $('hint').textContent=document.pointerLockElement?tips[selected]:playHint
}
canvas.onmousedown=e=>{
  if(e.button!==0||!$('gear').hidden||trial.state==='settling'||trial.state==='finished')return
  audio??=new AudioContext();audio.resume();startTrack()
  $('help').hidden=true
  if(!document.pointerLockElement&&!dragMode){lockMouse();return}

  fireHeld=true
  use()
}

onmousemove=e=>{
  if(e.target!==canvas&&!document.pointerLockElement)return
  if(!$('gear').hidden||(!document.pointerLockElement&&!(e.buttons&1)))return
  yaw-=e.movementX*.0022;pitch=T.MathUtils.clamp(pitch-e.movementY*.0022,-1.56,1.56)
}
onwheel=e=>!timeAttack&&!$('entry').open&&!records?.open&&$('gear').hidden&&equip((selected+(e.deltaY>0?1:5))%6)
// Exercise the actual instanced-color and sprite shader variants before the
// first hit. A compile-only pass can still defer GPU work until the first draw.
function warmImpactEffects(){
  const preview=new T.Scene()
  preview.fog=scene.fog
  for(const light of scene.children)if(light.isLight)preview.add(light.clone())
  const camera=new T.PerspectiveCamera(60,1,.1,10)
  camera.position.z=3
  for(const mesh of [flyingRocks,shards,sparks,debris]){
    mesh.setMatrixAt(0,matrix.identity())
    mesh.setColorAt(0,color.set(0xffffff))
    mesh.count=1
    preview.add(mesh)
  }
  const smoke=takeCloud(false),flash=takeCloud(true)
  preview.add(smoke,flash)
  renderer.setScissorTest(true)
  renderer.setScissor(0,0,2,2)
  renderer.render(preview,camera)
  renderer.setScissorTest(false)
  for(const mesh of [flyingRocks,shards,sparks,debris]){
    mesh.count=0
    scene.add(mesh)
  }
  releaseCloud(smoke);releaseCloud(flash)
  for(const light of preview.children)light.shadow?.dispose()
  renderer.clear()
}
warmImpactEffects()
let last=performance.now()
function frame(time){
  const dt=Math.max(.001,Math.min(.06,(time-last)/1000))
  last=time;if(document.hidden||!$('gear').hidden){requestAnimationFrame(frame);return}
  if(records?.open){records.frame(time);requestAnimationFrame(frame);return}
  if(trial.state==='finished'){requestAnimationFrame(frame);return}
  if(trial.state==='settling'){settleTrial();requestAnimationFrame(frame);return}
  if(downhill)adaptResolution(dt)
  if(downhill)updateTrial()
  if((fireHeld||bufferedClick)&&performance.now()>=nextFire)use(fireHeld)
  now+=dt;kick=Math.max(0,kick-dt*3);shake*=Math.exp(-dt*9)
  eye.rotation.set(pitch+shake*(Math.random()-.5),yaw+shake*(Math.random()-.5),bank,'YXZ')
  clockUniform.value=now;move(dt)
  if(downhill){
    updateRoute()
    rival.update()
    if(trial.state==='running')rushFX.update(dt)
  }
  sky.position.copy(eye.position)

  animate(dt)
  if(now>messageUntil)$('toast').textContent=''
  eye.position.y+=stride;renderer.clear();renderer.render(scene,eye);eye.position.y-=stride;drawHand(now)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
