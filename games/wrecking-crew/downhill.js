'use strict'
const requestedMap=new URLSearchParams(location.search).get('map')
const climbing=requestedMap==='skywell'
const downhill=requestedMap!=='liberty',timeAttack=downhill&&requestedMap!=='city'
const recordKey=climbing?'rushCity.skywell3':timeAttack?'rushCity.rockets1':'rushCity.avenues'
const playHint=climbing?'Click to play  •  Rocket jump to the gold roof':timeAttack?'Click to play  •  Ride up or go under  •  Stripes are solid':
  downhill?'Click to play  •  Finish in 20s for ×5':'Click to play  •  Hold Space to hop'
const roadY=z=>climbing?0:downhill?300+.25*z:0
const surfPlanes=[]
const boostTiles=new Map()
let boostFlash=0
function buildBoosts(block){
  const pitch=-Math.atan(.25),length=Math.hypot(1,.25)
  const lanes=timeAttack?Array.from({length:9},(_,i)=>[i%2?16:-16,-104-120*i]):
    [[0,10],[-6,-104],[6,-222],[0,-306],[-6,-402],[6,-494],
    [0,-540],[6,-652],[-6,-752],[0,-852],[6,-960],[-6,-1076]]
  for(const [lane,start] of lanes){
    const pad={used:false}
    for(let i=-1;i<=1;i++)for(let j=0;j<5;j++){
      const x=lane/2+i,z=start/2-j,y=Math.round(roadY(2*z)/2)
      const offset=roadY(2*z)-2*y
      function stripe(dx,dz,w,d,h,c){
        block(x,y,z,w,.04,d*length,c,dx,offset+h+dz*.25,dz,0,pitch,'Boost')
      }
      stripe(0,0,2,2,.043,0x075542)
      if(i)stripe(Math.sign(i)*.88,0,.2,2,.077,0x94ff31)
      for(let k=0;k<8;k++){
        const dx=(k-3.5)*.24
        stripe(dx,Math.abs(2*i+dx)*.46-.61,.245,.57,.086,j%2?0x42ff78:0xc2ff4d)
      }
      boostTiles.set(key(x,0,z),{pad,id:key(x,y,z)})
    }
  }
}
function boostContact(p){
  const tile=boostTiles.get(key(Math.round(p.x/2),0,Math.round(p.z/2)))
  if(!tile||tile.pad.used||!cells.has(tile.id)||velocity.z>=-1)return
  tile.pad.used=true
  velocity.z-=10
  velocity.y=velocity.z*.25
  boostFlash=.48
  trick('Speed boost')
  sound(370,.21,.11);sound(740,.28,.06)
}

function onLand(p){
  return downhill?Math.abs(p.x)<125&&p.z>=-1200&&p.z<60:Math.hypot(p.x,p.z)<116.6
}
const switcher=$('maps')
switcher.value=climbing?'skywell':timeAttack?'time':downhill?'city':'liberty'
switcher.onchange=()=>{location.search='?map='+switcher.value}
if(timeAttack){
  document.body.classList.add('timed')
  document.querySelector('header h1').textContent=climbing?'Skywell':'Time Attack'
  document.querySelector('header').append($('raceClock'))
  $('resultMode').textContent='Personal best'
}
if(downhill){
  document.getElementById('skateHelp').hidden=false
  document.title=(climbing?'Skywell':timeAttack?'Time Attack':'Rush City')+' • Wrecking Crew'
  $('wallKey').textContent='Tap Space at wall'
  $('run').hidden=false
  $('scoreDetails').hidden=timeAttack
  scene.fog=new T.Fog(0xffdfca,95,300)
  sun.shadow.mapSize.set(1024,1024)
  sun.position.set(-96,540,95);sun.target.position.set(0,290,-65)
  Object.assign(sun.shadow.camera,{left:-105,right:105,top:112,bottom:-112})
  sun.shadow.camera.updateProjectionMatrix()
}
if(climbing){
  document.body.classList.add('climbing')
  $('cheats').hidden=$('rack').hidden=true
  $('routeMap').hidden=false
  document.querySelector('#routeMap div span').textContent='Height'
  $('minimap').setAttribute('aria-label','Nearby higher roofs in cyan, summit in gold')
  $('help').innerHTML='<b>Mouse</b>Look around<br><b>Left click</b>Fire at your feet to launch<br><b>W A S D</b>Choose any route to gold<br><b>Shift</b>Move faster<br><b>Space</b>Jump / Wall kick<br><b>B</b>Best run ghost<br><b>R</b>Restart climb<br><b>T</b>Switch track<br><b>N / M</b>Music / Mute all<br><b>Esc</b>Release mouse'
  sun.position.set(-68,420,-64);sun.target.position.set(0,158,-104)
  Object.assign(sun.shadow.camera,{left:-180,right:180,top:200,bottom:-200})
  sun.shadow.camera.updateProjectionMatrix()
}
function buildBoulevard(){
  // One 120-unit city block, repeated ten times down the grade.
  const a=document.createElement('canvas');a.width=2048;a.height=1024
  const g=a.getContext('2d')
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  rect('#969299',0,0,2048,1024)
  for(let i=0;i<2048;i+=24)for(let j=0;j<1024;j+=24){
    const c=145+Math.floor(rnd()*10)
    rect('rgb('+c+','+c+','+(c+6)+')',i,j,23,23)
  }
  rect('#525969',0,440,2048,144)
  for(const x of [126,1778])rect('#545764',x,0,144,1024)
  rect('#404759',851,0,346,1024)
  for(const s of [-1,1]){
    for(const x of [86,158])for(let y=0;y<1024;y+=64)
      rect('#e7e4da',1024+s*x,y,2,24)
    for(const x of [4,166])rect('#ffc657',1024+s*x,0,2,1024)
    for(let i=0;i<1024;i+=64)rect('#192336',1024+s*172,i,4,36)
    for(const x of [855,1158])rect('#657088',x,0,36,1024)
  }
  rect('#485163',845,440,358,144)
  for(let x=861;x<1190;x+=16)for(const y of [416,584])rect('#dfded7',x,y,9,24)
  for(let y=452;y<577;y+=14)for(const x of [824,1200])rect('#dfded7',x,y,21,8)
  for(let i=0;i<120000;i++)rect(rnd()<.5?'#10132222':'#fff4e418',rnd()*2048,rnd()*1024,1.3,1.3)
  const map=new T.CanvasTexture(a);map.wrapT=T.RepeatWrapping;map.repeat.y=10.5
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  const street=new T.Mesh(new T.PlaneGeometry(250,1260*Math.hypot(1,.25)),new T.MeshStandardMaterial({map,roughness:.94}))
  street.position.set(0,roadY(-570),-570)
  street.rotation.x=-Math.PI/2-Math.atan(.25)
  street.receiveShadow=true;scene.add(street)
  // Buildings beyond the playable blocks give the cross streets depth.
  const skin=document.createElement('canvas');skin.width=skin.height=128
  const paint=skin.getContext('2d')
  paint.fillStyle='#b9bcca';paint.fillRect(0,0,128,128)
  for(let x=0;x<128;x+=8)for(let y=0;y<128;y+=8){
    paint.fillStyle=rnd()<.095?'#fff5b4':'#354c6d';paint.fillRect(x+1,y+1,6,5)
  }
  const glass=new T.CanvasTexture(skin);glass.colorSpace=T.SRGBColorSpace
  const horizon=batch(12000,new T.MeshLambertMaterial({map:glass}))
  for(let i=-16;i<=16;i++)for(let j=-49;j<=6;j++){
    const x=i*31,z=j*31
    if(Math.abs(x)<142&&z>-1260&&z<90)continue
    const base=roadY(T.MathUtils.clamp(z,-1200,48))
    const h=12+Math.pow(rnd(),2)*114,w=14+rnd()*14,c=[0x69728d,0x939db1,0x918492,0x6a91a1][Math.floor(rnd()*4)]
    for(let k=0;k<h;k+=25)put(horizon,x,base+k-15,z,w,26,w,c)
  }
  // The whole width of the downhill course counts as a finish.
  const line=batch(750,new T.MeshLambertMaterial())
  for(let x=-124;x<=124;x++)for(let k=0;k<3;k++){
    const z=-1180+k
    put(line,x,roadY(z)+.02,z,1,.28,1,(x+k)%2?0x192331:0xffffff)
  }
}
let shadowZ=Infinity
const viewDir=V(),viewOffset=V()
function updateRoute(){
  if(climbing){drawSkywell(eye.position);return}
  const p=eye.position
  eye.getWorldDirection(viewDir)
  // Keep the skyline visible when flying, but skip blocks hidden in the fog.
  scene.fog.far=300+240*T.MathUtils.smoothstep(p.y-roadY(p.z),15,95)
  for(const s of streets){
    const sphere=s.mesh.geometry.boundingSphere
    const depth=viewOffset.subVectors(sphere.center,p).dot(viewDir)
    s.mesh.castShadow=s.bounds.distanceToPoint(p)<142
    s.mesh.visible=s.mesh.castShadow||depth-sphere.radius<scene.fog.far
  }
  if(Math.abs(p.z-shadowZ)>52){
    shadowZ=p.z
    sun.target.position.set(0,roadY(p.z)-8,p.z-62)
    sun.position.copy(sun.target.position).add(V(-107,245,124))
    renderer.shadowMap.needsUpdate=true
  }
  routeMap.draw(p)
  const text=Math.max(0,Math.round(p.z+1180))+' M'
  if($('remaining').textContent!==text)$('remaining').textContent=text
}
function cityBounds(p){
  if(climbing){skywellBounds(p);return}
  if(p.z<=-1180){p.z=-1180;finishTrial();return}
  p.z=Math.min(48,p.z);p.x=T.MathUtils.clamp(p.x,-122,122)
  const ground=roadY(p.z)
  if(p.y>ground+265){p.y=ground+265;velocity.y=Math.min(0,velocity.y)}
  if(p.y<=height+ground+.0001){
    p.y=height+ground
    velocity.y=Math.max(velocity.y,velocity.z*.25)
    grounded=true
    boostContact(p)
  }
}
function surfContact(p,plane){
  center.set(p.x,p.y-height+.38,p.z).sub(plane.center)
  const depth=.38-center.dot(plane.normal)
  if(depth<0||depth>1.1||Math.abs(center.dot(plane.u))>plane.halfWidth+.06||
     Math.abs(center.dot(plane.v))>plane.halfDepth+.06)return
  p.addScaledVector(plane.normal,depth)
  const into=-velocity.dot(plane.normal)
  if(into<=0)return
  const speed=velocity.length(),incomingZ=velocity.z
  normalJump=false
  slopeFlight=!plane.roof
  velocity.addScaledVector(plane.normal,into)
  if(velocity.lengthSq()>.1)velocity.setLength(speed)
  if(plane.kicker&&speed>3){
    if(plane.roof&&incomingZ<0){
      velocity.z=Math.min(-21,incomingZ)
      if(surfTime<=0){
        // Aim for the front terrace about 17 units down the street.
        const flight=17/-velocity.z
        velocity.y=keys.has('Space')?8:5.275*flight-.78/flight
        trick('Roof jump')
      }
      surfTime=.14
      return
    }
    // Use the slope as the reference for lift so fast riders can catch the next jump.
    if(incomingZ<0)velocity.z=incomingZ
    velocity.y=Math.min(velocity.y,.25*velocity.z+13)
    if(surfTime<=0){velocity.y=.25*velocity.z+Math.min(11,5+speed*.09);velocity.z-=1.4}
    trick('Launch')
  }else if(!plane.kicker)trick('Surf')
  surfTime=.14
}

// Allocate the city vertex buffers once. Each block keeps only its own indices
// so a hit updates a few streets instead of uploading the whole city again.
const streets=[]
function buildDistricts(g){
  const boxes=[]
  function block(x,y,z,w,h,d,c,dx=0,dy=0,dz=0,rz=0,rx=0,district='City',tile=-1){
    const id=key(x,y,z)
    if(!cells.has(id))cells.set(id,{id,x,y,z,p:V(x*2,y*2,z*2),shade:c,skin:0,tris:[],district,
      anchored:district==='Surf ramp'||district==='Boost'||2*y<=roadY(z*2)+1.11})
    if(district==='Fixed'&&!cells.get(id).permanent){
      cells.get(id).permanent=cells.get(id).anchored=true
    }
    boxes.push({b:cells.get(id),w,h,d,c,dx,dy,dz,rz,rx,tile})
    return cells.get(id)
  }
  if(climbing)constructSkywell(block)
  else{constructCity(block);constructSurf(block);buildBoosts(block)}
  for(const plane of surfPlanes)(cells.get(plane.id).planes??=[]).push(plane)
  const count=boxes.length*24
  const uv=new Uint8Array(count*2)
  const xyz=new Float32Array(count*3),norm=new Int8Array(count*3),colors=new Uint8Array(count*3)
  const v=V(),rotation=new T.Quaternion(),euler=new T.Euler(),size=V()
  let offset=0
  for(const {b,w,h,d,c,dx,dy,dz,rz,rx,tile} of boxes){
    if(!b.tris.length&&w===4&&h===4&&d===4&&!dx&&!dy&&!dz&&!rz&&!rx)b.solid=true
    // Each city cell is made of axis-aligned boxes. Facade trim on a solid
    // wall is decorative, so it cannot catch a descending player.
    if(!rx&&!rz&&b.district!=='Boost'&&(!b.solid||!b.tris.length)){
      const x=b.p.x+dx,y=b.p.y+dy,z=b.p.z+dz
      ;(b.colliders??=[]).push(x-w/2-.38,x+w/2+.38,y-h/2,y+h/2,z-d/2-.38,z+d/2+.38)
    }
    rotation.setFromEuler(euler.set(rx,0,rz));color.set(c);size.set(w,h,d)
    for(const i of cube.index.array)b.tris.push(i+offset)
    for(let i=0;i<24;i++){
      const index=(offset+i)*3
      v.fromBufferAttribute(cube.attributes.position,i).multiply(size).applyQuaternion(rotation).add(b.p)
      xyz[index]=v.x+dx;xyz[index+1]=v.y+dy;xyz[index+2]=v.z+dz
      v.fromBufferAttribute(cube.attributes.normal,i).applyQuaternion(rotation).multiplyScalar(127).round().toArray(norm,index)
      const wall=tile>=0&&Math.abs(v.y)<.5
      if(wall){
        const u=(tile%4)*64+2+cube.attributes.uv.getX(i)*59
        const t=Math.floor(tile/4)*64+61-cube.attributes.uv.getY(i)*59
        uv[(offset+i)*2]=u;uv[(offset+i)*2+1]=255-t
        colors.fill(255,index,index+3)
        continue
      }
      uv[(offset+i)*2]=224;uv[(offset+i)*2+1]=32
      colors[index]=Math.round(color.r*255);colors[index+1]=Math.round(color.g*255);colors[index+2]=Math.round(color.b*255)
    }
    offset+=24
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
  g.setAttribute('color',new T.BufferAttribute(colors,3,true))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
}
function createStreetMeshes(g,mat){
  const sectors=new Map()
  // Mark only obstacles that pass the solid world's depth test. Cosmetic
  // effects can then skip those pixels without revealing anything through walls.
  const hazard=mat.clone()
  hazard.stencilWrite=true
  hazard.stencilRef=1
  hazard.stencilZPass=T.ReplaceStencilOp
  // BoxGeometry emits +X, -X, +Y, -Y, +Z, -Z, six indices per face.
  const adjacent=[2,-2,1048576,-1048576,512,-512]
  for(const b of cells.values()){
    if(b.solid)b.faces=adjacent.map(step=>{
      const other=cells.get(b.id+step)
      return other?.solid?other:null
    })
    const zone=32*Math.floor(-b.z/20)+Math.floor(b.x/24)+(b.permanent?4096:0)
    if(!sectors.has(zone))sectors.set(zone,[])
    sectors.get(zone).push(b)
  }
  for(const parts of sectors.values()){
    const geom=new T.BufferGeometry()
    for(const name in g.attributes)geom.setAttribute(name,g.attributes[name])
    const buffer=new T.BufferAttribute(new Uint32Array(parts.reduce((sum,b)=>sum+b.tris.length,0)),1)
    geom.setIndex(buffer)
    const bounds=new T.Box3()
    for(const b of parts)bounds.expandByPoint(b.p)
    geom.boundingSphere=bounds.clone().expandByScalar(4).getBoundingSphere(new T.Sphere())
    const fixed=!climbing&&parts[0].permanent
    const mesh=new T.Mesh(geom,fixed?hazard:mat)
    if(fixed)mesh.renderOrder=1
    mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
    const sector={mesh,parts,buffer,bounds}
    streets.push(sector)
    for(const b of parts)b.sector=sector
  }
}
function markExposed(b,dirty){
  if(b.faces)for(const neighbor of b.faces)if(neighbor?.active)dirty.add(neighbor.sector)
}
function refreshStreet(dirty=streets){
  for(const s of dirty){
    let n=0
    const out=s.buffer.array
    for(const b of s.parts)if(b.active){
      if(!b.faces){
        out.set(b.tris,n);n+=b.tris.length
        continue
      }
      // Only hide touching faces in the render buffer. Keep full triangles
      // for collision, ray tests and independent fragments during collapse.
      for(let f=0;f<6;f++)if(!b.faces[f]?.active){
        for(let i=f*6;i<f*6+6;i++)out[n++]=b.tris[i]
      }
      for(let i=36;i<b.tris.length;i++)out[n++]=b.tris[i]
    }
    s.mesh.geometry.setDrawRange(0,n)
    s.buffer.needsUpdate=true
  }
  renderer.shadowMap.needsUpdate=true
}
