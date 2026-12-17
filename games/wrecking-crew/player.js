'use strict'
// 200 world units from the plaza to the torch. One metre is about 1.075 units.
const metre=100/93, height=1.68*metre,velocity=V(),up=V(0,1,0)
let jumpBuffer=0,grace=0,wallDelay=0,techTime=0,surfTime=0,chain=0,speedFov=0
const lastWall=V(),wish=V(),previousBody=V(),wallNormal=V()
let wallWindow=0,wallSpeed=0,wallRecovery=0
let boostCoast=0,boostChain=0
// Speed over a fixed drop scales with the square root of acceleration.
const fallRate=1.45,gravity=10.55
// Start normal descent gravity just before the peak. Compensate for the
// shorter final rise so jump height stays at 75% of the previous height.
// Compress the normal jump arc in time, preserving its height.
const jumpRate=2,apexSpeed=2.5
const normalJumpSpeed=Math.sqrt((timeAttack?8:5.7)**2*3*.75+apexSpeed**2*(1-1/fallRate**2))
let slopeFlight=false,normalJump=false
function rocketBoost(point,direction){
  const away=eye.position.clone().sub(point)
  away.y-=height*.42
  const distance=away.length()/metre
  if(distance>=9)return
  // Forward fire while closing on a wall should clear the route. Keep
  // downward, sideways and rearward shots available for intentional boosts.
  if(downhill&&!climbing&&direction&&direction.y>-.55){
    const pace=Math.hypot(velocity.x,velocity.z)
    const closing=direction.x*velocity.x+direction.z*velocity.z
    if((pace<1.5&&distance<2)||closing>Math.max(1,pace*.65)||
       (wallRecovery>0&&direction.dot(wallNormal)<-.6))return
  }
  // Return to ordinary vertical speed before applying rocket physics.
  if(normalJump){
    const slope=slopeFlight?Math.min(0,velocity.z*.25):0
    velocity.y=slope+(velocity.y-slope)/jumpRate
  }
  const power=1-T.MathUtils.smoothstep(distance,2,9)
  away.normalize()
  // Preserve the component along the wall, even when approaching it at speed.
  const approaching=Math.min(0,velocity.dot(away))
  velocity.addScaledVector(away,(16-approaching)*power)
  velocity.y+=power*(7-5*Math.abs(away.y))
  if(climbing)velocity.y=Math.min(23,velocity.y)
  grounded=jump=normalJump=false
  slopeFlight=downhill&&!climbing&&eye.position.y-height-roadY(eye.position.z)<1
  grace=jumpBuffer=0
  boostCoast=.65
  boostChain++
  trick(boostChain>1?'Rocket chain ×'+boostChain:'Rocket jump')
  shake=Math.max(shake,.024*power)
  sound(148,.32,.21*power)
}
function trick(name){
  $('tech').textContent=name;techTime=.66
}
let jet=false,boots=false,grounded=true,jump=false,stride=0,steps=0,bank=0
function home(){
  normalJump=false
  slopeFlight=false
  boostCoast=boostChain=boostFlash=0
  eye.position.set(0,height,104);yaw=0;pitch=.59
  if(downhill){eye.position.set(0,roadY(20)+height,20);pitch=-.19}
  if(climbing){eye.position.set(0,height,4);pitch=.69}
  eye.rotation.set(pitch,yaw,0,'YXZ')
  wallRecovery=wallWindow=jumpBuffer=grace=wallDelay=techTime=surfTime=chain=speedFov=0;lastWall.set(0,0,0)
  velocity.set(0,0,0);keys.clear();grounded=true;jump=false;stride=steps=bank=0
}
function lockMouse(){
  if(dragMode)return
  const fallback=()=>{dragMode=true;say('Drag to look  •  Click to use')}
  if(!canvas.requestPointerLock)fallback()
  else canvas.requestPointerLock()?.catch(fallback)
}
function menu(open){
  stopFiring()
  $('gear').hidden=!open;pauseTrial()
  keys.clear();jump=false;jumpBuffer=0
  if(open){
    rushFX.quiet()
    if(document.pointerLockElement)document.exitPointerLock()
    $('help').hidden=true
    $('jet').focus()
  }else{
    document.activeElement.blur()
    lockMouse()
  }
}
$('cheats').onclick=()=>menu(true)
$('resume').onclick=()=>menu(false)
$('jet').onclick=()=>{
  jet=!jet;$('jet').setAttribute('aria-pressed',jet)
  if(jet)velocity.y=0
}
$('boots').onclick=()=>{
  boots=!boots;$('boots').setAttribute('aria-pressed',boots)
}
const tri=new T.Triangle(),contact=V(),center=V(),normal=V()
const positions=geometry.attributes.position
// A wall stops motion into its face, never redirects it up a triangle seam.
// Only crossing the top from above counts as a landing.
function resolveCityBoxes(p,cell){
  const boxes=cell.colliders
  for(let i=0;i<boxes.length;i+=6){
    const left=boxes[i],right=boxes[i+1],bottom=boxes[i+2],top=boxes[i+3]
    const back=boxes[i+4],front=boxes[i+5]
    if(p.x<=left||p.x>=right||p.z<=back||p.z>=front||p.y<=bottom||p.y-height>=top)continue
    if(previousBody.y-height>=top-.00001&&velocity.y<=0&&!cell.faces?.[2]?.active){
      p.y=top+height;velocity.y=0;grounded=true
      continue
    }
    if(previousBody.y<=bottom+.00001&&velocity.y>0&&!cell.faces?.[3]?.active){
      p.y=bottom;velocity.y=0
      continue
    }
    let nx=0,nz=0
    if(previousBody.x<=left){p.x=left;nx=-1}
    else if(previousBody.x>=right){p.x=right;nx=1}
    else if(previousBody.z<=back){p.z=back;nz=-1}
    else if(previousBody.z>=front){p.z=front;nz=1}
    else continue
    const into=-nx*velocity.x-nz*velocity.z
    if(into<=0)continue
    const direct=into>Math.hypot(velocity.x,velocity.z)*.65
    if(!climbing&&!jet&&direct&&into>8){
      // Kill the remaining ascent on a hard collision, never slow a fall.
      velocity.y=Math.min(velocity.y,-T.MathUtils.clamp(into*.2,7,16))
      normalJump=slopeFlight=false
      grace=jumpBuffer=0
      wallRecovery=.22
      wallNormal.set(nx,0,nz)
    }else if(wallRecovery>0&&nx*wallNormal.x+nz*wallNormal.z>.9){
      wallRecovery=.22
    }
    if(into>1.3&&wallDelay<=0){
      wallWindow=.15;wallSpeed=into;wallNormal.set(nx,0,nz)
    }
    velocity.x+=nx*into;velocity.z+=nz*into
  }
}
// Liberty Island still uses the original triangle surfaces.
function resolveBody(){
  const p=eye.position
  if(p.y<height+4.2)for(const o of obstacles){
    const dx=p.x-o.x,dz=p.z-o.z,d2=dx*dx+dz*dz
    if(p.y-height>o.h||d2>=o.r*o.r)continue
    const scale=o.r/Math.max(.0001,Math.sqrt(d2))
    p.x=o.x+dx*scale;p.z=o.z+dz*scale
  }
  if(!downhill&&(Math.abs(p.x)>107||Math.abs(p.z)>107||p.y>204))return
  for(let x=Math.round(p.x/2)-2;x<=Math.round(p.x/2)+2;x++)
    for(let z=Math.round(p.z/2)-2;z<=Math.round(p.z/2)+2;z++)
      for(let y=Math.floor(p.y/2)-3;y<=Math.floor(p.y/2)+2;y++){
        const cell=cells.get(key(x,y,z))
        if(!cell||cell.district==='Boost')continue
        if(cell.planes){for(const plane of cell.planes)surfContact(p,plane);continue}
        if(cell.colliders){resolveCityBoxes(p,cell);continue}
        // Treat adjacent surviving panels as a continuous plane to avoid catching their edges.
        if(cell.district==='Surf ramp'&&Math.abs(x)-14===y&&p.y-height>Math.abs(p.x)-28){
          const side=Math.sign(x)
          const dz=Math.abs(p.z-z*2)
          const slope=Math.abs(p.x)-27
          const depth=slope+.1*Math.SQRT2-(p.y-height+.38)+.38*Math.SQRT2
          if(dz<1.01&&Math.abs(Math.abs(p.x)+.27-2*Math.abs(x))<1.01&&depth>=0&&depth<1.05){
            normal.set(-side,1,0).normalize()
            p.addScaledVector(normal,depth*Math.SQRT1_2)
            const into=-velocity.dot(normal)
            if(into>0){
              const before=velocity.length()
              velocity.addScaledVector(normal,into)
              if(velocity.lengthSq()>.1)velocity.setLength(before)
              slopeFlight=downhill;surfTime=.1;trick('Surf')
            }
          }
          continue
        }
        const ids=cell.tris
        for(let i=0;i<ids.length;i+=3){
          tri.a.fromBufferAttribute(positions,ids[i])
          tri.b.fromBufferAttribute(positions,ids[i+1])
          tri.c.fromBufferAttribute(positions,ids[i+2])
          for(let j=0;j<4;j++){
            center.set(p.x,p.y-height+.38+j*.45,p.z)
            tri.closestPointToPoint(center,contact)
            normal.subVectors(center,contact)
            const d=normal.length()
            if(d>=.38||d<1e-7)continue
            normal.divideScalar(d);p.addScaledVector(normal,.38-d)
            const into=-velocity.dot(normal)
            if(into<=0)continue
            if(normal.y>.79)grounded=true
            if(!jet&&Math.abs(normal.y)<.32&&into>1.3&&velocity.x*normal.x+velocity.z*normal.z< -1&&wallDelay<=0&&
              (jumpBuffer>0||keys.has('Space'))&&!grounded){
              const before=Math.hypot(velocity.x,velocity.z)
              const push=V(normal.x,0,normal.z).normalize()
              velocity.addScaledVector(push,-2*velocity.dot(push))
              const boost=lastWall.dot(push)>.92 ? .6 : 2.4
              velocity.x*=1+boost/before;velocity.z*=1+boost/before
              normalJump=false
              velocity.y=Math.max(velocity.y,boots?11:6.7)
              slopeFlight=downhill
              lastWall.copy(push);wallDelay=.21;grace=jumpBuffer=0
              trick('Wall kick');sound(200,.14,.12);bank=-.055*push.dot(V(1,0,0).applyAxisAngle(up,yaw))
            }else velocity.addScaledVector(normal,into)
          }
        }
      }
}

// Cap acceleration along the requested direction, never total horizontal momentum.
function accelerate(direction,limit,amount){
  const room=limit-velocity.dot(direction)
  if(room>0)velocity.addScaledVector(direction,Math.min(room,amount))
}
// Redirect existing momentum even when the air-strafe acceleration cap is full.
function steerAir(step){
  const pace=Math.hypot(velocity.x,velocity.z)
  if(pace<1)return
  const heading=Math.atan2(velocity.x,-velocity.z)
  const angle=Math.atan2(wish.x,-wish.z)-heading
  const delta=Math.atan2(Math.sin(angle),Math.cos(angle))
  const turn=step*2.9/(1+pace*.009)
  const next=heading+.75*T.MathUtils.clamp(delta*step*7,-turn,turn)
  velocity.x=Math.sin(next)*pace
  velocity.z=-Math.cos(next)*pace
}
// Steer independently of speed. A short tap nudges the line, while a
// deliberate reversal switches sides without tracing a semicircle.
function glide(step,speed,side,forward){
  const onSlope=eye.position.y-roadY(eye.position.z)<height+.1
  const pace=Math.hypot(velocity.x,velocity.z)
  const grade=onSlope&&trial.sliding?4.5:0
  if(wish.lengthSq()>0){
    const fast=T.MathUtils.smoothstep(pace,18,65)
    let target=Math.atan2(wish.x,-wish.z)
    // At racing speeds W+A/D makes a lane change. A/D alone still
    // permits a full sideways cut.
    if(side&&forward<0)target-=side*.34*fast
    const heading=Math.atan2(velocity.x,-velocity.z)
    const delta=Math.atan2(Math.sin(target-heading),Math.cos(target-heading))
    const grip=30-12*fast
    const angle=pace<2||Math.abs(delta)>2.35?target:target-delta*Math.exp(-grip*step)
    const cruise=speed*1.12
    const push=Math.min(cruise,pace+step*cruise*9)
    const next=Math.max(push,pace+step*(grade*Math.cos(angle)-.24-pace*.012))
    velocity.x=Math.sin(angle)*next
    velocity.z=-Math.cos(angle)*next
  }else{
    // Release to coast in the direction of travel, even when looking away.
    const drag=Math.exp(-step*(pace<speed*.6&&!grade?6:.075))
    velocity.x*=drag
    velocity.z=velocity.z*drag-grade*step
  }
  if(onSlope)velocity.y=velocity.z*.25
}
function move(dt){
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  const run=keys.has('ShiftLeft')||keys.has('ShiftRight')
  const side=axis('KeyD','KeyA'),forward=axis('KeyS','KeyW')
  const heldJump=keys.has('Space'),p=eye.position
  const speed=(climbing?(run?16:10):downhill?(run?24:16):(run?10.4:7.7))*(boots?1.95:1)
  if(timeAttack&&!climbing&&!trial.sliding&&(side||forward)){
    startTrial();trial.sliding=true
    velocity.z=Math.min(velocity.z,-15)
  }
  const slices=Math.ceil(dt*120),step=dt/slices
  for(let i=0;i<slices;i++){
    if(trial.state==='settling'||trial.state==='finished')break
    boostCoast-=step
    const flying=jet&&boostCoast<=0&&(!grounded||heldJump)
    if(grounded||flying)slopeFlight=normalJump=false
    wallWindow=grounded?0:wallWindow-step
    wallRecovery-=step
    jumpBuffer-=step;wallDelay-=step;surfTime-=step;techTime-=step
    grace=grounded?.09:grace-step
    wish.set(side,0,forward)
    if(flying){
      wish.applyAxisAngle(V(1,0,0),pitch).applyAxisAngle(up,yaw)
      wish.y+=axis('Space','KeyQ')
      wish.normalize().multiplyScalar(run?44:22)
      if(grounded&&jump)velocity.y=boots?18:6
      velocity.lerp(wish,1-Math.exp(-step*6))
    }else{
      wish.applyAxisAngle(up,yaw).normalize()
      const hopping=grace>0&&((heldJump&&wallRecovery<=0)||jumpBuffer>0||jump)
      if(downhill&&!climbing&&grounded&&!hopping){
        glide(step,speed,side,forward)
        chain=boostChain=0
        lastWall.set(0,0,0)
      }else if(grounded&&!hopping){
        boostChain=0
        const flat=Math.hypot(velocity.x,velocity.z)
        const drag=Math.max(0,1-step*10*Math.max(flat,4)/Math.max(flat,.001))
        velocity.x*=drag;velocity.z*=drag
        accelerate(wish,speed,step*speed*16)
        chain=0;lastWall.set(0,0,0)
      }else{
        if(hopping){
          if(Math.hypot(velocity.x,velocity.z)<speed*.93)accelerate(wish,speed,speed)
          const roof=timeAttack&&p.y-height-roadY(p.z)>1
          const lift=boots?14:normalJumpSpeed*jumpRate
          normalJump=!boots
          // A fast downhill hop can still be rising relative to the road
          // even when its world-space vertical velocity is negative.
          slopeFlight=downhill&&!climbing&&!roof
          velocity.y=lift+(slopeFlight?Math.min(0,velocity.z*.25):0)
          jumpBuffer=grace=0;grounded=false
          if(++chain>1)trick('Hop ×'+chain)
          sound(130+Math.min(chain*10,95),.12,.08)
        }else if(jump&&wallWindow>0&&!jet){
          normalJump=false
          // A fresh press just after contact deliberately reflects the impact.
          const boost=lastWall.dot(wallNormal)>.92?.6:2.4
          velocity.addScaledVector(wallNormal,wallSpeed+boost-velocity.dot(wallNormal))
          velocity.y=Math.max(velocity.y,boots?11:6.7)
          lastWall.copy(wallNormal);wallDelay=.21;wallRecovery=wallWindow=jumpBuffer=grace=0
          trick('Wall kick');sound(200,.14,.12)
        }
        if(climbing){
          const control=1-Math.exp(-step*(wish.lengthSq()?10:6))
          velocity.x+=(wish.x*speed-velocity.x)*control
          velocity.z+=(wish.z*speed-velocity.z)*control
        }else{
          // Perpendicular inputs build speed when the camera turns with the strafe.
          const strafe=side!==0
          if(strafe)steerAir(step)
          accelerate(wish,strafe?speed*.53:speed,step*speed*(strafe?5.8:3.3))
          if(surfTime>0)accelerate(wish,speed*1.65,step*16)
          if(downhill&&wish.z<-.1&&surfTime>0)velocity.z-=step*4
        }
      }
      // Surf contact can expire mid-jump. Keep the launch surface until
      // landing and use current speed so steering doesn't shift the apex.
      const rise=velocity.y-(slopeFlight?Math.min(0,velocity.z*.25):0)
      const rate=normalJump?jumpRate:1
      const descending=!grounded&&rise<=(normalJump?apexSpeed*rate:0)
      velocity.y=Math.max(-65*fallRate,velocity.y-gravity*rate*rate*step*(descending?fallRate*fallRate:1))
    }
    jump=false
    const landed=grounded,fallSpeed=-velocity.y
    const count=Math.max(1,Math.ceil(velocity.length()*step/.19))
    for(let j=0;j<count;j++){
      previousBody.copy(p)
      grounded=false;p.addScaledVector(velocity,step/count)
      resolveBody()
      if(downhill){
        cityBounds(p)
        continue
      }
      const radius=Math.hypot(p.x,p.z)
      if(radius>260){p.x*=260/radius;p.z*=260/radius}
      if(p.y>270){p.y=270;velocity.y=Math.min(0,velocity.y)}
      if(p.y<=height&&radius<116.6){p.y=height;velocity.y=Math.max(0,velocity.y);grounded=true}
      if(p.y<height-2.8){home();say('Back on Liberty Island');break}
    }
    if(grounded&&!landed&&fallSpeed>3){
      sound(92,.21,.13);shake=Math.max(shake,Math.min(.025,fallSpeed*.0012))
    }
  }
  const pace=Math.hypot(velocity.x,velocity.z)
  const old=steps
  steps+=grounded&&!downhill?dt*Math.min(4.2,pace*.42):0
  if(Math.floor(old)!==Math.floor(steps))sound(0,.085,.075,true)
  stride+=((grounded?Math.sin(steps*Math.PI*2)*.021*Math.min(1,pace/4):0)-stride)*Math.min(1,dt*18)
  const lean=grounded?0:-side*(jet?.052:.022)
  bank+=(lean-bank)*(1-Math.exp(-dt*8))
  boostFlash=Math.max(0,boostFlash-dt)
  const extraFov=downhill?6*T.MathUtils.smoothstep(pace,31,86):0
  speedFov+=(Math.min(12,pace*.39)+extraFov+boostFlash*10-speedFov)*(1-Math.exp(-dt*6))
  eye.fov=Math.max(74,2*Math.atan(.48/eye.aspect)*180/Math.PI)+speedFov
  eye.updateProjectionMatrix()
  const status=[jet?'Jetpack  '+Math.round((p.y-height-roadY(p.z))/metre)+' m':'',boots?'Power boots':''].filter(Boolean).join('   •   ')
  if($('status').textContent!==status)$('status').textContent=status
  $('velocity').textContent=Math.round((jet||boostChain?velocity.length():pace)/metre)
  if(techTime<=0)$('tech').textContent=''
}
