'use strict'
// Record against the trial clock so pausing and rendering speed don't affect playback.
function createRival(){
  let best=[],events=[],run=[],cursor=0,enabled=true,interval=.05
  try{
    const saved=JSON.parse(localStorage.getItem(recordKey+'.ghost'))
    if(saved?.score===trial.best&&Array.isArray(saved.path)&&saved.path.every(p=>Array.isArray(p)&&(p.length===4||p.length===9)&&p.every(Number.isFinite)))best=saved.path
    if(best.length&&Array.isArray(saved.events))events=saved.events
    enabled=localStorage.getItem('rushCity.rival')!=='off'
  }catch{}
  const rider=new T.Group(),ice=new T.MeshBasicMaterial({color:0x50ffe7,transparent:true,depthWrite:false})
  const trim=ice.clone();trim.color.setHex(0xf4ffff)
  scene.add(rider)
  const cube=new T.BoxGeometry()
  function part(x,y,z,w,h,d,tilt,mat=ice){
    const mesh=new T.Mesh(cube,mat)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.x=tilt
    rider.add(mesh)
    return mesh
  }
  part(0,1.08,-.14,.49,.65,.29,-.48)
  part(0,1.5,-.35,.35,.34,.39,-.32)
  part(0,1.53,-.33,.37,.075,.41,-.32,trim)
  part(0,1.21,-.035,.52,.083,.05,-.48,trim)
  const legs=[]
  for(const s of [-1,1]){
    part(.33*s,1.02,.08,.14,.62,.16,-.76).rotation.z=s*.28
    const leg=new T.Group()
    leg.position.set(.15*s,.82,0);rider.add(leg);legs.push(leg)
    leg.add(part(0,-.17,-.11,.19,.44,.2,.56))
    leg.add(part(0,-.53,-.115,.15,.43,.16,-.52))
    leg.add(part(0,-.72,-.09,.18,.13,.42,0))
    leg.add(part(0,-.8,-.09,.08,.05,.4,0,trim))
  }
  function sample(t){
    const p=eye.position
    const point=[Math.round(t*1000),Math.round(p.x*100),Math.round(p.y*100),Math.round(p.z*100)]
    if(timeAttack&&!climbing)point.push(...[yaw,pitch,bank].map(v=>Math.round(v*10000)),Math.round(eye.fov*10),selected)
    run.push(point)
    if(run.length>=12000){run=run.filter((_,i)=>!(i%2));interval*=2}
  }
  function reset(){
    run=[];cursor=0;interval=.05;rider.visible=false
    $('rival').hidden=!best.length
    $('rival').textContent=enabled?'PB GHOST · B':'GHOST OFF · B'
  }
  function update(){
    const t=trial.seconds,ms=t*1000
    if(trial.state!=='running'){rider.visible=false;return}
    if(!run.length||ms-run.at(-1)[0]>=interval*1000)sample(t)
    if(!enabled||best.length<2)return
    while(cursor<best.length-2&&best[cursor+1][0]<=ms)cursor++
    const a=best[cursor],b=best[cursor+1]
    if(ms>best.at(-1)[0]){
      rider.visible=false;$('rival').textContent='PB FINISHED';return
    }
    const blend=T.MathUtils.clamp((ms-a[0])/Math.max(1,b[0]-a[0]),0,1)
    const coord=i=>T.MathUtils.lerp(a[i],b[i],blend)/100
    rider.position.set(coord(1),coord(2)-height,coord(3))
    const gap=Math.round((climbing?eye.position.y-height-rider.position.y:rider.position.z-eye.position.z)/metre)
    $('rival').textContent=gap===0?'LEVEL WITH PB':Math.abs(gap)+' M '+(gap>0?'AHEAD':'BEHIND')+' PB'
    const dist=rider.position.distanceTo(eye.position)
    rider.visible=dist>2.3
    if(!rider.visible)return
    trim.opacity=.9*T.MathUtils.smoothstep(dist,2.3,5)
    ice.opacity=trim.opacity*.57
    if(a[1]!==b[1]||a[3]!==b[3])rider.rotation.y=Math.atan2(a[1]-b[1],a[3]-b[3])
    const stride=Math.sin(t*9)*.35
    legs[0].rotation.set(stride,0,-.17+stride*.4)
    legs[1].rotation.set(-stride,0,.17+stride*.4)
  }
  return {reset,update,sample,rider,clearBest(){best=[];events=[];cursor=0},get bestPath(){return best},get events(){return events},save(){
    best=run
    events=records?.events||[]
    try{localStorage.setItem(recordKey+'.ghost',JSON.stringify({score:trial.best,path:best,events}))}
    catch{if(records)records.storageError=true}
  },toggle(){
    enabled=!enabled;rider.visible=false
    $('rival').textContent=enabled?'PB GHOST · B':'GHOST OFF · B'
    try{localStorage.setItem('rushCity.rival',enabled?'on':'off')}catch{}
    say(!best.length?'Set a personal best to record a ghost':enabled?'Ghost on':'Ghost off')
  }}
}
const rival=downhill?createRival():null

// Keep the centre clear. Streaks travel through the outer edges of the screen.
const rushFX=(()=>{
  const layer=document.createElement('canvas')
  layer.width=960;layer.height=540
  layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none'
  document.querySelector('main').before(layer)
  const ctx=layer.getContext('2d')
  ctx.translate(480,270)
  let amount=0,phase=0
  function quiet(){
    amount=0;layer.hidden=true
  }
  document.addEventListener('visibilitychange',quiet)
  return {quiet,update(dt){
    const target=T.MathUtils.smoothstep(velocity.length(),21,83)
    amount+=(target-amount)*(1-Math.exp(-dt*7))
    layer.hidden=amount<.045
    if(layer.hidden)return
    ctx.clearRect(-480,-270,960,540)
    phase+=dt*(1.15+amount*1.9)
    for(let i=0;i<42;i++){
      const a=i*2.4,x=Math.cos(a),y=Math.sin(a)
      const r=1/Math.max(Math.abs(x)/480,Math.abs(y)/270)
      const f=(phase*(.8+i%5*.1)+i*.613)%1
      const d=.69+f*.42
      ctx.strokeStyle='rgba(219,250,255,'+(.34*amount*Math.sin(Math.PI*f))+')'
      ctx.beginPath();ctx.moveTo(x*r*d,y*r*d)
      ctx.lineTo(x*r*(d+.15*amount),y*r*(d+.15*amount));ctx.stroke()
    }
  }}
})()
