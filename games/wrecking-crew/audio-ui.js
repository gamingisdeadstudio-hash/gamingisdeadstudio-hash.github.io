'use strict'
// One catalog drives both the hover menu and the audio clock.
const songList=[
  {name:'Slipstream',style:'Jungle',bpm:174,cutoff:8100},
  {name:'Harbor Rush',style:'Jungle',bpm:172,cutoff:9600},
  {name:'Crosswind',style:'Jungle',bpm:176,cutoff:7500},
  {name:'Skyline Run',style:'Jungle',bpm:170,cutoff:7800},
  {name:'Night Ferry',style:'Deep jungle',bpm:168,cutoff:4400},
  {name:'Glass Tide',style:'Liquid jungle',bpm:164,cutoff:5200},
  {name:'Redline',style:'Eurobeat',bpm:158,cutoff:7200},
  {name:'Afterburn',style:'Eurobeat',bpm:164,cutoff:7400},
  {name:'Sunset Mile',style:'Eurobeat',bpm:154,cutoff:6500},
  {name:'Top Gear',style:'Eurobeat',bpm:170,cutoff:7150},
  {name:'Neon Apex',style:'Eurobeat',bpm:166,cutoff:7400},
  {name:'Last Exit',style:'Eurobeat',bpm:162,cutoff:7100},
  {name:'Midnight Signal',style:'Eurobeat',bpm:160,cutoff:7300},
  {name:'Final Ascent',style:'Eurobeat',bpm:168,cutoff:7600},
  {name:'Chemical Love · Arcade',style:'Eurobeat',bpm:165,cutoff:7400},
]
const mixOutput=(()=>{
  const panel=document.querySelector('#tracks .playlist')
  const style=document.createElement('style')
  style.textContent=`
    #tracks{width:292px}
    #tracks .playlist{padding:14px;overscroll-behavior:contain;scrollbar-width:thin}
    #tracks .playlist button{margin-top:5px;font-size:17px;padding:7px 10px}
    #tracks .playlist button small{font-size:11px}
    #tracks .playlist .line{margin:0 0 8px}
    #tracks .genre{font-size:13px;letter-spacing:2px;color:#8effeb;margin:12px 0 4px;display:flex;align-items:center;gap:8px}
    #tracks .genre:after{content:'';flex:1;height:1px;background:#8effeb47}
    #mix{display:grid;gap:4px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid #ffffff32}
    #mix label{display:grid;grid-template-columns:74px 1fr 38px;align-items:center;font-size:15px;letter-spacing:.5px}
    #mix output{text-align:right;font-size:14px;letter-spacing:0;color:var(--gold)}
    #mix input{margin:0;width:100%;height:21px;accent-color:var(--gold);cursor:pointer}
    #jukebox:has(input:active) #tracks{visibility:visible}
    @media(max-width:620px){#tracks .playlist{max-height:calc(100vh - 150px)}}
  `
  document.head.append(style)
  panel.innerHTML='<div class="line">Volume</div><div id="mix"></div><div class="line">Soundtrack <b>T to switch</b></div>'
  $('music').setAttribute('aria-label','Music and audio mixer')
  let genre
  for(const [id,s] of songList.entries()){
    const group=s.style.toLowerCase().includes('jungle')?'Jungle':s.style
    if(group!==genre){
      genre=group
      const heading=document.createElement('div')
      heading.className='genre';heading.textContent=genre
      panel.append(heading)
    }
    const b=document.createElement('button')
    b.dataset.song=id
    b.innerHTML='<span>'+s.name+(s.style===genre?'':'<small>'+s.style+'</small>')+'</span><b>'+s.bpm+' BPM</b>'
    panel.append(b)
  }
  // Wheel scrolling over the menu must not change the equipped tool.
  panel.addEventListener('wheel',e=>e.stopPropagation())
  panel.addEventListener('mousemove',e=>e.stopPropagation())
  const channels={}
  for(const [id,title] of [['fx','Game FX'],['points','Point SFX'],['music','Music']]){
    const label=document.createElement('label')
    label.innerHTML='<span>'+title+'</span><input aria-label="'+title+' volume" type="range" min="0" max="100" value="100"><output></output>'
    $('mix').append(label)
    const input=label.querySelector('input'),meter=label.querySelector('output')
    input.defaultValue=id==='music'?'50':'10'
    const key='liberty.mix.'+id
    try{
      const saved=localStorage.getItem(key)
      if(/^(100|[0-9]{1,2})$/.test(saved))input.value=saved
    }catch{}
    const channel=channels[id]={input}
    const update=()=>{
      meter.value=input.value+'%'
      if(channel.gain)channel.gain.gain.setTargetAtTime(input.valueAsNumber/100,audio.currentTime,.012)
    }
    input.oninput=()=>{
      update()
      try{localStorage.setItem(key,input.value)}catch{}
    }
    update()
  }
  // Each slider sits after that stream's dynamics and separate on/off gate.
  return id=>{
    const channel=channels[id]
    if(!channel.gain){
      channel.gain=audio.createGain()
      channel.gain.gain.value=channel.input.valueAsNumber/100
      channel.gain.connect(audio.destination)
    }
    return channel.gain
  }
})()
