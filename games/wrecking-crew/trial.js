'use strict'
const trial={best:0}
try{trial.best=Number(localStorage.getItem(recordKey+'.best'))||0}catch{}
function raceTime(seconds){
  const ms=Math.round(seconds*1000)
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
function timeFactor(seconds){
  return Math.round(T.MathUtils.clamp(9-seconds/5,1,5)*1000)/1000
}
function trialScore(){
  return Math.round(runScore*timeFactor(trial.seconds))
}
function resetTrial(){
  if(records)records.events=[]
  Object.assign(trial,{state:'ready',start:0,sliding:false,seconds:0,paused:null,buildings:0,bonus:0,chain:0,chainBonus:0,lastFall:-Infinity})
  for(const tower of towers)tower.left=tower.size
  rival?.reset();rushFX.quiet()
  $('results').hidden=true
  $('liveBase').textContent='0'
  if(downhill)updateTrial()
}
function startTrial(){
  if(!downhill||trial.state!=='ready')return
  trial.state='running';trial.start=performance.now()
  rival.sample(0)
}
function pauseTrial(){
  if(trial.state!=='running')return
  if(document.hidden||!$('gear').hidden||records?.open)trial.paused??=performance.now()
  else if(trial.paused!==null){
    trial.start+=performance.now()-trial.paused
    trial.paused=null
  }
}
document.addEventListener('visibilitychange',pauseTrial)
function updateTrial(){
  if(trial.state==='running')trial.seconds=Math.max(0,((trial.paused??performance.now())-trial.start)/1000)
  const s=trial.seconds,limit=s<20?20:40
  if(timeAttack){
    $('timerRun').textContent=raceTime(s)
    $('timeLeft').textContent=trial.best?'BEST '+raceTime(trial.best):'FASTEST TIME WINS'
    return
  }
  $('timerRun').textContent=s.toFixed(2)+'s'
  $('factor').textContent='×'+timeFactor(s).toFixed(3)
  $('timeLeft').textContent=s>=40?'BASE SCORE':(limit-s).toFixed(1)+'s '+(s<20?'AT MAX':'TO BASE')
  $('timeLeft').style.color=limit-s<=5&&s<40?'#ff976c':'#94fff1'
  $('totals').textContent=trial.buildings+' DOWN'
}
function countTower(cell){
  const tower=cell.tower
  if(!tower||--tower.left!==0)return
  trial.buildings++
  trial.chain=trial.seconds-trial.lastFall<=5?trial.chain+1:1
  trial.lastFall=trial.seconds
  const extra=(trial.chain-1)*1000
  trial.chainBonus+=extra
  trial.bonus+=5000
  dropPoints(cell.p,5000+extra,1,false)
  say('Building down  +'+(5000+extra).toLocaleString()+(extra?'  •  Chain ×'+trial.chain:''),1.3)
  flourish(true)
}
function finishTrial(){
  if(trial.state!=='running')return
  stopFiring()
  updateTrial()
  rival.sample(trial.seconds);rushFX.quiet()
  trial.state='settling'
  keys.clear();velocity.set(0,0,0)
  document.exitPointerLock?.()
  $('results').hidden=false
  $('breakdown').hidden=true
  if(timeAttack){
    trial.state='finished'
    const time=Math.round(trial.seconds*1000)/1000
    const record=!trial.best||time<trial.best
    if(record)saveRecord(time)
    records?.add(time)
    $('resultTitle').textContent=raceTime(time)
    $('resultNote').textContent=record?'New personal best':climbing?'Skywell · Summit':'Time Attack · Finish'
    $('resultTime').textContent=raceTime(trial.best)
    return
  }
  $('resultTitle').textContent='Finish!'
  $('resultNote').textContent='Counting final impacts'
  $('resultTime').textContent=trial.seconds.toFixed(2)+' s'
}
function saveRecord(value){
  trial.best=value
  rival.save()
  try{localStorage.setItem(recordKey+'.best',String(value))}catch{}
}
function settleTrial(){
  // Play out shots fired before the line and pay every remaining fragment once.
  for(let i=0;i<5;i++){
    if(!shots.length&&!chunks.length&&!loot.length)break
    animate(.035)
  }
  if(shots.length||chunks.length||loot.length)return
  trial.state='finished'
  const factor=timeFactor(trial.seconds)
  const finalScore=trialScore()
  const record=finalScore>trial.best
  if(record)saveRecord(finalScore)
  $('resultTitle').textContent=finalScore.toLocaleString()
  $('resultNote').textContent=record?'New personal best':'Final score'
  $('pieces').textContent=(runScore-trial.bonus-trial.chainBonus).toLocaleString()
  $('towerLabel').textContent=trial.buildings+' buildings × 5,000'
  $('towerPoints').textContent=trial.bonus.toLocaleString()
  $('chainPoints').textContent=trial.chainBonus.toLocaleString()
  $('basePoints').textContent=runScore.toLocaleString()
  $('finalFactor').textContent='×'+factor.toFixed(3)
  $('bestPoints').textContent=trial.best.toLocaleString()
  $('breakdown').hidden=false
  displayScore(finalScore)
  flourish(true)
}
function restartTrial(){
  reset()
  lockMouse()
}
$('again').onclick=restartTrial
