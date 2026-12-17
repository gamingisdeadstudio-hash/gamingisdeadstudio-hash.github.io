'use strict'
const records=timeAttack&&!climbing?createRecords():null
function createRecords(){
  const board=$('records'),bar=$('playback'),seek=$('scrub')
  const storage=recordKey+'.top10'
  let rows=[],playing=null,paused=false,previous=0,rate=1,limited=false
  try{
    const saved=JSON.parse(localStorage.getItem(storage))
    if(Array.isArray(saved))rows=saved.filter(r=>Number.isFinite(r?.time)&&r.time>0).map(r=>({time:r.time,name:cleanAlias(r.name)||'Player'}))
  }catch{}
  // Keep old anonymous times. The ghost is the sole stored recording.
  function saveTimes(){
    rows.sort((a,b)=>a.time-b.time)
    rows=rows.slice(0,10)
    try{localStorage.setItem(storage,JSON.stringify(rows))}
    catch{limited=true}
  }
  if(trial.best&&!rows.some(r=>r.time===trial.best))rows.push({time:trial.best,name:'Player'})
  saveTimes()
  function add(time){
    rows.push({time,name:runAlias});saveTimes()
    records.events=[]
  }
  function capture(...data){
    if(trial.state==='running')records.events.push([Math.round(performance.now()-trial.start),...data])
  }
  const hasPOV=()=>rival.bestPath.length>=2&&rival.bestPath.every(p=>p.length===9)
  // The earlier all-weapons board and ghost remain read-only on this device.
  const legacyKey='rushCity.blocks2'
  function readLegacy(suffix){
    try{return JSON.parse(localStorage.getItem(legacyKey+suffix))}catch{return null}
  }
  let playbackEvents=[]
  function legacyBoard(){
    const list=$('legacy')
    list.replaceChildren()
    const times=new Map([20993,21356,21415,21767,21885,23339,28378,29326].map(ms=>[ms,'Gaming Is Dead Studio']))
    const local=readLegacy('.top10'),best=readLegacy('.best')
    for(const r of [...(Array.isArray(local)?local:[]),{time:best}]){
      if(!Number.isFinite(r?.time)||r.time<=0)continue
      const ms=Math.round(r.time*1000)
      if(!times.has(ms))times.set(ms,cleanAlias(r.name)||'Player')
    }
    const ghost=readLegacy('.ghost')
    for(const [ms,name] of [...times].sort((a,b)=>a[0]-b[0])){
      const row=document.createElement('div'),clock=document.createElement('span')
      row.append(name,clock);clock.textContent=raceTime(ms/1000)
      if(ghost?.score===ms/1000&&Array.isArray(ghost.path)&&ghost.path.length>=2&&
         ghost.path.every(p=>Array.isArray(p)&&p.length===9&&p.every(Number.isFinite)&&models[p[8]])){
        const button=document.createElement('button')
        button.textContent='POV'
        button.onclick=()=>watch(ghost.score,ghost.path,'Local legacy',Array.isArray(ghost.events)?ghost.events:[])
        row.append(button)
      }
      list.append(row)
    }
  }
  function show(){
    legacyBoard()
    keys.clear();stopFiring();jump=false;jumpBuffer=0
    document.exitPointerLock?.()
    const list=$('runs')
    list.replaceChildren()
    rows.forEach(({time,name},i)=>{
      const row=document.createElement('div')
      const rank=document.createElement('b'),clock=document.createElement('span'),who=document.createElement('bdi')
      rank.textContent=i+1;clock.textContent=raceTime(time);who.textContent=name
      row.append(rank,who,clock)
      if(i===0&&time===trial.best&&hasPOV()){
        const button=document.createElement('button')
        button.textContent='POV';button.onclick=()=>watch(time,rival.bestPath,name)
        row.append(button)
      }
      list.append(row)
    })
    $('recordInfo').textContent=limited||records.storageError?'Storage limited. Changes may only last this session.':
      !rows.length?'Finish a run to save your first replay.':
      !hasPOV()?'No recording for this time. Set a new best to save a POV replay.':
      'Only your personal best keeps a POV replay.'
    board.showModal();pauseTrial()
  }
  $('leaders').hidden=$('rankings').hidden=false
  $('leaders').onclick=$('rankings').onclick=show
  $('leaders').title='Leaderboard and replays (L)'
  $('closeRecords').onclick=()=>board.close()
  board.onclose=()=>{pauseTrial();if(!playing)document.activeElement?.blur()}

  const camera=new T.PerspectiveCamera(58,1,.1,900)
  const rocket=new T.Mesh(new T.SphereGeometry(.24,8,6),new T.MeshBasicMaterial({color:0xffcb35}))
  let restore,worldTime,eventIndex,lastFire
  function watch(time,path,name,events=rival.events){
    playbackEvents=events
    playing=path;previous=0;paused=false;rate=1
    $('replayTitle').textContent=name+' · Personal best POV'
    seek.max=Math.round(time*1000);seek.value=0
    $('pauseReplay').textContent='Pause';$('rateReplay').textContent='1×'
    board.close();bar.hidden=false;document.body.classList.add('watching')
    // The paused run retains its physics grid. Only swap the rendered faces
    // and effect pools, restoring them on exit even after a backwards seek.
    const inactive=allCells.filter(b=>!b.active),skyPos=sky.position.clone()
    const hidden=[rival.rider,debris,sparks,shards,flyingRocks,...chunks.map(c=>c.pivot),...dust.map(d=>d.mesh)]
    const visibility=hidden.map(m=>m.visible),visible=streets.map(s=>s.mesh.visible)
    const liveChunks=chunks.splice(0),liveDust=dust.splice(0)
    hidden.forEach(m=>m.visible=false)
    streets.forEach(s=>s.mesh.visible=true)
    scene.add(rocket)
    rewind()
    restore=()=>{
      scene.remove(rocket)
      updateCollapse(0,true)
      chunks.push(...liveChunks);dust.push(...liveDust)
      hidden.forEach((m,i)=>m.visible=visibility[i])
      for(const b of allCells)b.active=true
      for(const b of inactive)b.active=false
      redraw();sky.position.copy(skyPos)
      streets.forEach((s,i)=>s.mesh.visible=visible[i])
      renderer.clear();renderer.render(scene,eye)
    }
  }
  function rewind(){
    worldTime=eventIndex=0;lastFire=null;rocket.visible=false
    updateCollapse(0,true)
    for(const b of allCells)b.active=true
    redraw()
  }
  function impact(radius,points){
    const lost=[],dirty=new Set()
    for(const coords of points){
      const p=V(...coords)
      puff(p,Math.min(10,radius),0xff9922,.24,true)
      for(const sector of streets){
        if(sector.bounds.distanceToPoint(p)>radius)continue
        for(const b of sector.parts){
          if(!b.active||b.permanent||p.distanceToSquared(b.p)>radius*radius)continue
          b.active=false;lost.push([b,p])
          dirty.add(sector);markExposed(b,dirty)
        }
      }
    }
    if(!lost.length)return
    const falling=unsupported(lost)
    for(const b of falling){b.active=false;dirty.add(b.sector);markExposed(b,dirty)}
    collapse(falling,0);redraw(dirty)
  }
  function advanceWorld(ms){
    if(ms<worldTime)rewind()
    const events=playbackEvents
    while(eventIndex<events.length&&events[eventIndex][0]<=ms){
      const event=events[eventIndex++]
      updateCollapse((event[0]-worldTime)/1000,false,true)
      worldTime=event[0]
      if(event[1]==='fire')lastFire=event
      else{
        impact(event[2],event[4])
        rocket.visible=false
      }
      if(event[1]==='fire')rocket.visible=event[2]===1
    }
    updateCollapse((ms-worldTime)/1000,false,true)
    worldTime=ms
    if(rocket.visible){
      const age=(ms-lastFire[0])/1000
      rocket.position.set(...lastFire[3]).addScaledVector(V(...lastFire[4]),175*age)
      rocket.position.y-=6*age*age
      if(age>4)rocket.visible=false
    }
  }
  function back(){
    restore();playing=null;bar.hidden=true;document.body.classList.remove('watching');show()
  }
  function toggle(){
    if(+seek.value>=+seek.max){seek.value=0;paused=false}
    else paused=!paused
    $('pauseReplay').textContent=paused?'Play':'Pause'
  }
  $('backReplay').onclick=back
  $('pauseReplay').onclick=toggle
  $('rateReplay').onclick=()=>{rate=rate===2 ? .5 : rate*2;$('rateReplay').textContent=rate+'×'}
  seek.oninput=()=>{paused=true;$('pauseReplay').textContent='Play'}
  function frame(time){
    if(!playing)return
    if(!paused&&previous)seek.value=+seek.value+(time-previous)*rate
    previous=time
    const ms=+seek.value,path=playing
    if(ms>=+seek.max){paused=true;$('pauseReplay').textContent='Restart'}
    let lo=0,hi=path.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(path[mid][0]<=ms)lo=mid
      else hi=mid
    }
    const a=path[lo],b=path[hi],dt=Math.max(1,b[0]-a[0])
    const t=T.MathUtils.clamp((ms-a[0])/dt,0,1)
    const coord=i=>T.MathUtils.lerp(a[i],b[i],t)/100
    const x=coord(1),y=coord(2),z=coord(3)
    advanceWorld(ms)
    camera.position.set(x,y,z)
    camera.rotation.set(coord(5)/100,coord(4)/100,coord(6)/100,'YXZ')
    camera.fov=coord(7)*10
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    $('elapsed').textContent=raceTime(ms/1000)+' / '+raceTime(+seek.max/1000)
    $('paceReplay').textContent=Math.round(Math.hypot(b[1]-a[1],b[3]-a[3])*10/dt/metre)+' M/S'
    renderer.clear();renderer.render(scene,camera)
    const tool=a[8]
    models.forEach((g,i)=>g.visible=i===tool)
    drawHand(ms/1000,tool,lastFire?Math.max(0,1-(ms-lastFire[0])*.009):0)
    models.forEach((g,i)=>g.visible=i===selected)
  }
  document.addEventListener('visibilitychange',()=>previous=0)
  return {events:[],capture,add,show,frame,get open(){return board.open||!!playing},key(e){
    if(!playing)return
    if(e.code==='Escape')back()
    if(e.code==='Space'&&!e.repeat){e.preventDefault();toggle()}
  }}
}
