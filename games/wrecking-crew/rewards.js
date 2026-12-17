'use strict'
let shown=0,runScore=0,streak=0,streakLeft=0,comboEarned=0,lastPing=0,note=0
const scaleNotes=[0,4,7,9,12,16,19,21,24]
let pointSounds=true,pointBus
try{pointSounds=localStorage.getItem('liberty.pointSounds')!=='off'}catch{}
function pointOutput(){
  if(!pointBus){
    pointBus=audio.createGain()
    pointBus.connect(mixOutput('points'))
  }
  return pointBus
}
function showPointSetting(){
  $('pointAudio').setAttribute('aria-pressed',String(pointSounds))
  $('pointAudio').querySelector('b').textContent=pointSounds?'On':'Off'
  if(pointBus)pointBus.gain.setTargetAtTime(pointSounds?1:0,audio.currentTime,.005)
}
$('pointAudio').onclick=()=>{
  pointSounds=!pointSounds
  showPointSetting()
  try{localStorage.setItem('liberty.pointSounds',pointSounds?'on':'off')}catch{}
}
showPointSetting()
function chime(semitone,delay=0,gain=.078,duration=.19){
  if(!audio||muted||!pointSounds)return
  const t=audio.currentTime+delay,f=440*2**(semitone/12)
  for(const partial of [1,2.01]){
    const osc=audio.createOscillator(),amp=audio.createGain()
    osc.frequency.setValueAtTime(f*partial*1.08,t)
    osc.frequency.exponentialRampToValueAtTime(f*partial,t+.025)
    amp.gain.setValueAtTime(.0001,t)
    amp.gain.exponentialRampToValueAtTime(gain/(partial*partial),t+.006)
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
    osc.connect(amp).connect(pointOutput())
    osc.start(t);osc.stop(t+duration)
  }
}
function flourish(large){
  const melody=large?[0,7,12,16,19,24]:[7,12,16]
  melody.forEach((v,i)=>chime(v,i*.053,.065,.33))
  chime(-12,0,.09,.38)
}
function displayScore(value){
  shown=value
  const digits=String(value)
  $('zeros').textContent='0'.repeat(Math.max(0,6-digits.length))
  $('digits').textContent=digits
}
function reward(lost){
  const previous=streak
  streak=streakLeft>0?Math.min(10,streak+1):1
  streakLeft=2.15
  const amount=lost.length*streak
  comboEarned+=amount
  $('multi').textContent='×'+streak
  $('gain').textContent='+'+comboEarned.toLocaleString()
  $('combo').hidden=false

  if(previous!==streak&&(streak===5||streak===10))flourish(streak===10)
  dropPoints(lost[0][1],amount,streak,false)
  return streak
}
// The launch combo stays attached to each chunk, even during a long fall.
function touchdown(point,amount){
  impactTotal=impactLeft>0?impactTotal+amount:amount
  impactLeft=1.5
  $('slam').hidden=false
  $('slamValue').textContent='+'+impactTotal.toLocaleString()
  $('slamValue').animate([{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:160})
  dropPoints(point,amount,1,true)
}
function clearRewards(){
  runScore=streak=streakLeft=comboEarned=lastPing=note=0
  while(pops.length)removePop(0)
  popIndex=impactTotal=impactLeft=nextChord=0
  $('slam').hidden=true

  loot.length=coinMesh.count=0
  displayScore(0);$('combo').hidden=true
}
function updateRewards(dt){
  if(impactLeft>0&&(impactLeft-=dt)<=0){
    $('slam').hidden=true
    if(impactTotal>=500)flourish(true)
  }
  if(streakLeft>0){
    streakLeft-=dt
    $('timer').style.transform='scaleX('+Math.max(0,streakLeft/2.15)+')'
    if(streakLeft<=0){
      $('combo').hidden=true
      if(comboEarned>=100)flourish(comboEarned>=1000)
      streak=comboEarned=note=0
    }
  }
  if(!downhill&&shown<runScore)displayScore(shown+Math.ceil((runScore-shown)*(1-Math.exp(-dt*24))))
  const collected=animatePickups(dt)
  if(collected){
    runScore+=collected
    if(downhill)$('liveBase').textContent=runScore.toLocaleString()
    else if(!loot.length)displayScore(runScore)
    if(now>=lastPing){
      lastPing=now+.043
      const pitch=scaleNotes[note++%scaleNotes.length]
      chime(pitch);chime(pitch+7,.033,.031,.13)
      $('score').animate([{transform:'scale(1.045)',color:'#fff'},{transform:'scale(1)'}],{duration:115})
    }
  }
  // The time bonus can shrink between pickups, even with no new damage.
  if(downhill){
    const total=trialScore()
    if(total!==shown)displayScore(total)
  }
}







