'use strict'
const tools=['Sledgehammer','Rocket launcher','Sticky mine','Cluster bomb','Plasma cutter','Gravity orb']
const tips=['Get close • Hold to smash','Hold to fire • Nearby impacts launch you • 9 m range','Hold to stick • F to trigger','Hold to scatter','Hold to slice','Hold to implode']
const hand=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.01,12)
lights(hand)
const black=0x202633,steel=0x515e72,silver=0xabbccc,yellow=0xffaf12,red=0xff4332,blue=0x25ecff,violet=0xb36aff
function model(i){
  const g=new T.Group()
  function part(geo,c,x,y,z,glow=false){
    const m=new T.Mesh(geo,glow?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.64,flatShading:true}))
    m.position.set(x,y,z);g.add(m);return m
  }
  const box=(c,x,y,z,w,h,d)=>part(new T.BoxGeometry(w,h,d),c,x,y,z)
  function tube(c,y,r,h,top=r,glow=false){return part(new T.CylinderGeometry(top,r,h,12),c,0,y,0,glow)}
  if(i===0){
    tube(yellow,-.22,.047,1.52)
    tube(black,-.57,.059,.77)
    for(let k=0;k<12;k++)tube(steel,-.91+k*.06,.061,.013)
    tube(black,.33,.06,.24)
    tube(yellow,.24,.062,.025)
    box(steel,0,.54,0,.66,.267,.26)
    box(black,0,.54,0,.35,.29,.28)
    for(const s of [-1,1]){
      box(silver,s*.331,.54,0,.048,.25,.25)
      box(yellow,s*.188,.54,0,.057,.295,.286)
      for(let j=-1;j<2;j++)box(yellow,j*.093,.54,s*.142,.048,.178,.009).rotation.z=-.42
    }
    tube(silver,.698,.05,.024)
  }else if(i==1||i==4){
    const c=i==1?red:blue
    tube(black,0,.174,1.32)
    tube(i==1?0x71834d:silver,-.115,.181,.75)
    for(const y of [-.54,.29,.6])tube(steel,y,.2,.102)
    for(let k=0;k<4;k++)tube(c,.34+k*.065,.18,.029,.18,true)
    box(black,.16,.12,0,.13,.45,.16)
    box(silver,.2,.12,0,.08,.28,.17)
    box(c,.21,-.032,0,.07,.03,.115)
    if(i==1)tube(red,.78,.137,.29,.015)
    else for(const s of [-1,1])box(steel,0,.6,.16*s,.13,.34,.08)
  }else if(i==2){
    tube(black,0,.46,.24);tube(yellow,.14,.42,.09,.34)
    tube(steel,.21,.23,.09);tube(red,.27,.12,.07,.12,true)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      box(silver,.37*Math.sin(a),.12,.37*Math.cos(a),.07,.08,.07)
    }
  }else{
    part(new T.IcosahedronGeometry(.42,2),i==3?0x323d50:0x5523bc,0,0,0)
    for(let j=-1;j<=1;j++){
      const ring=part(new T.TorusGeometry(j?.366:.417,.035,6,24),i==3?red:violet,0,j*.19,0,true)
      ring.rotation.x=Math.PI/2
    }
    if(i==3){tube(yellow,.42,.15,.13);box(steel,.08,.54,0,.36,.065,.09)}
    else part(new T.TorusGeometry(.535,.027,6,32),0x6dffff,0,0,0,true).rotation.y=.5
  }
  return g
}
const models=tools.map((name,i)=>{
  const g=model(i),slot=document.createElement('div')
  slot.title=name;slot.innerHTML='<span>'+(i+1)+'</span>'
  $('rack').append(slot);slot.onclick=()=>equip(i)
  // Orthographic inventory portraits use the same meshes as the first-person view.
  const icon=new T.OrthographicCamera(-1,1,1,-1,.01,10)
  icon.position.set(1,1.6,5);icon.lookAt(0,0,0)
  g.rotation.z=-.76
  if(i===2)g.rotation.z=-.26
  if(i>=2&&i!==4)g.scale.setScalar(1.67)
  hand.add(g)
  const tmp=new T.WebGLRenderTarget(128,128)
  renderer.setRenderTarget(tmp);renderer.setClearAlpha(0);renderer.render(hand,icon)
  const data=new Uint8Array(128*128*4)
  renderer.readRenderTargetPixels(tmp,0,0,128,128,data)
  renderer.setRenderTarget(null);tmp.dispose()
  const a=document.createElement('canvas');a.width=a.height=128
  for(let k=0;k<data.length;k+=4)for(let j=0;j<3;j++)data[k+j]=255*(data[k+j]/255)**.45
  a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer),128,128),0,0)
  a.style='height:100%;margin:auto;transform:scaleY(-1);filter:drop-shadow(1px -3px 0 #0005)'
  slot.append(a)
  g.visible=false;g.rotation.set(0,0,0);return g
})
let selected=0,kick=0
let bufferedClick=false
if(climbing)tips[1]='Fire at your feet  •  Choose any route to gold'
function equip(i){
  if(timeAttack&&i!==1)return
  bufferedClick=false
  selected=i
  models.forEach((g,j)=>{g.visible=j===i;$('rack').children[j].classList.toggle('active',g.visible)})
  $('label').textContent=tools[i]
  $('hint').textContent=tips[i]
  kick=0
}
if(timeAttack&&!climbing){
  document.body.classList.add('rockets')
  $('cheats').hidden=true
  $('help').innerHTML='<b>Mouse</b>Look around<br><b>Left click</b>Fire rockets<br><b>Rocket jump</b>Impact within 9 m<br><b>W A S D</b>Move and steer<br><b>Space</b>Jump / Wall kick<br><b>Shift</b>Boost<br><b>B</b>Best run ghost<br><b>L</b>Leaderboard<br><b>R</b>Restart<br><b>T</b>Switch track<br><b>N / M</b>Music / Mute all<br><b>Esc</b>Release mouse'
}
equip(1)
$('hint').textContent=playHint
renderer.autoClear=false
function drawHand(t,tool=selected,recoil=kick){
  cam.aspect=eye.aspect;cam.updateProjectionMatrix()
  const g=models[tool],x=Math.min(.57,cam.aspect*.315),bob=.006*Math.sin(t*2.7)+stride*.75
  const swing=Math.sin(recoil*Math.PI)
  if(tool===0){
    g.scale.setScalar(.66)
    g.position.set(x-.18*swing,-.32+bob,-1)
    g.rotation.set(-.31-1.6*swing,-.98,.29+.44*swing,'YXZ')
  }else if(tool===1||tool===4){
    g.scale.setScalar(.72);g.position.set(x*.89,-.35+bob,-1.03+.13*recoil)
    g.rotation.set(-1.28+.12*recoil,.33,0,'YXZ')
  }else{
    g.scale.setScalar(.45);g.position.set(x*.93,-.31+bob-.25*swing,-1)
    g.rotation.set(.44,t*.54,.2)
  }
  renderer.clearDepth();renderer.render(hand,cam)
}
