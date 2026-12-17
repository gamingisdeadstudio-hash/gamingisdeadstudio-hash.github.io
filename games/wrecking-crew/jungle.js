'use strict'
// Original tracks. Schedule ahead on the audio clock so rendering
// large collapses cannot change the swing or the spacing of the snare rolls.
let musicOn=true,track,effectBus,song=songList.findIndex(t=>t.name==='Redline')
const trackButtons=Array.from(document.querySelectorAll('[data-song]'))
try{
  const saved=localStorage.getItem('liberty.track')
  const index=songList.findIndex(entry=>entry.name===saved)
  if(index>=0)song=index
}catch{}
function showSong(){
  trackButtons.forEach((b,j)=>b.setAttribute('aria-pressed',j===song))
  $('music').setAttribute('aria-pressed',musicOn)
}
function selectSong(id){
  audio??=new AudioContext()
  audio.resume()
  musicOn=true
  song=id;showSong()
  try{localStorage.setItem('liberty.track',songList[id].name)}catch{}
  if(track)track.change()
  else startTrack()
}
trackButtons.forEach((b,j)=>b.onclick=()=>selectSong(j))
showSong()
function effectsOutput(){
  if(!effectBus){
    effectBus=audio.createDynamicsCompressor()
    effectBus.threshold.value=-12;effectBus.knee.value=9;effectBus.ratio.value=8
    effectBus.attack.value=.003;effectBus.release.value=.12
    effectBus.connect(mixOutput('fx'))
  }
  return effectBus
}
function startTrack(){
  if(track)return
  const ctx=audio
  let step=15/songList[song].bpm
  const bus=ctx.createGain(),master=ctx.createGain(),limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-16;limiter.ratio.value=5;limiter.attack.value=.005;limiter.release.value=.13
  const warmth=ctx.createBiquadFilter()
  warmth.type='lowpass';warmth.Q.value=-3

  warmth.frequency.value=songList[song].cutoff
  bus.connect(warmth).connect(limiter).connect(master).connect(mixOutput('music'))
  master.gain.value=0
  const echo=ctx.createDelay(),feedback=ctx.createGain(),low=ctx.createBiquadFilter()
  echo.delayTime.value=step*3;feedback.gain.value=.29;low.frequency.value=2700
  echo.connect(low).connect(feedback);feedback.connect(echo);feedback.connect(bus)
  const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const wave=noise.getChannelData(0)
  for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1
  const hz=n=>440*2**((n-69)/12)
  function envelope(node,t,vol,attack,tail,send=false){
    const g=ctx.createGain()
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack)
    g.gain.exponentialRampToValueAtTime(.0001,t+attack+tail)
    node.connect(g);g.connect(bus)
    if(send)g.connect(echo)
  }
  function tone(t,type,f,end,v,life,attack=.002,send=false){
    const osc=ctx.createOscillator()
    osc.type=type;osc.frequency.setValueAtTime(f,t)
    if(f!==end)osc.frequency.exponentialRampToValueAtTime(end,t+Math.min(.086,life*.7))
    envelope(osc,t,v,attack,life,send)
    osc.start(t);osc.stop(t+life+attack+.01)
  }
  function hiss(t,f,v,len,q=.7){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    src.buffer=noise;filter.type='bandpass';filter.frequency.value=f;filter.Q.value=q
    src.connect(filter);envelope(filter,t,v,.001,len)
    src.start(t,Math.random()*.4);src.stop(t+len+.01)
  }
  function snare(t,v){
    tone(t,'triangle',300,174,.34*v,.15)
    hiss(t,1900,.56*v,.16);hiss(t+.009,5600,.28*v,.116)
  }
  function kick(t,v){
    tone(t,'sine',158,47,.8*v,.25)
    tone(t,'triangle',80,47,.25*v,.16);hiss(t,3500,.16*v,.023)
  }
  const roots=[29,29,25,27,29,32,25,24]
  const breaks=[
    'K.h.S.hg.hK.S.g.', 'K.h.S.gK..hKS.hg',
    'K..gS.h.K.KgS.hh', 'K.h.S.gK.hsgS.gs'
  ]
  function pattern(i,t){
    const k=i%16,bar=Math.floor(i/16)%32,root=roots[bar%8]
    const hot=streak>=4||impactLeft>0||Math.hypot(velocity.x,velocity.z)>17
    const fill=bar%8===7&&k>=12,drop=bar===15||bar===31
    const hit=breaks[bar%4][k]
    const at=t+(k%2?.006:0)
    if(!drop||k<8||fill){
      if(hit==='K')kick(t,k===0?1:.82)
      if(hit==='S')snare(at,.97)
      if(hit==='g'||hit==='s')snare(at,hit==='s'?.58:.24)
      if(fill&&k!==12){
        snare(at,.44+.1*(k-12))
        if(k===15||hot)snare(at+step*.5,.34)
      }
      const open=k===6||k===14
      if(k%2===0||hot||hit==='h')hiss(at,open?7400:9100,k%2?.092:.17,open?.135:.046,1.3)
      if(hot&&k%4===3)hiss(at+.5*step,6500,.083,.045)
      if([0,6,10,14].includes(k)&&!fill){
        const note=root+(k===6?12:k===14?7:0),f=hz(note)
        const dur=step*(k===0?6:k===14?2:4)
        tone(t,'sine',f*1.04,f,.46,dur*1.8,.018)
        tone(t,'triangle',f*2.01,f*2,.115,dur*1.5,.012)
        tone(t,'triangle',f*1.985,f*1.99,.068,dur*1.8,.018)
      }
    }
    // Suspended chord stabs and a call-and-response melody above the breaks.
    if(k===0||k===9){
      const chord=[25,27,32].includes(root)?[0,4,7,14]:[0,3,7,10]
      for(const n of chord){
        const f=hz(root+24+n)
        tone(t,'triangle',f,f,.047,k===0?1.12:.45,.022,true)
      }
    }
    const hook=[72,-1,-1,75,-1,-1,77,-1,-1,79,80,-1,-1,75,-1,-1,
                72,-1,-1,-1,-1,68,70,-1,-1,-1,72,-1,67,-1,-1,-1]
    const n=hook[i%32]
    if(n>0&&(bar%8<4||hot||drop)){
      const f=hz(n+(bar%8>=4?12:0))
      tone(t,'triangle',f*1.006,f,.082,.28,.006,true)
      tone(t,'sine',f*2,f*2,.033,.12)
    }
  }
  // The new jungle cuts share Harbor Rush's kit. The bass and the hook enter
  // on the first beat, with new answers and drum edits every four bars.
  const rushCuts=[
    {
      roots:[29,29,25,27,29,32,27,25],
      drums:['K.h.S.gK.hK.S.g.','K..gS.hhK.gKS.h.','K.hgS..K.hKgS.hg','K.h.S.gK..hKS.gg'],
      bass:[0,6,10,14],
      lead:[[0,72],[3,77],[6,80],[9,79],[11,77],[14,75],[16,72],[21,68],[23,72],[26,75],[30,70]],
      answer:[[0,77],[2,80],[6,84],[10,82],[14,80],[16,79],[19,75],[22,77],[27,72],[29,68]]
    },
    {
      roots:[31,27,34,29,31,27,29,29],
      drums:['K.h.S.g.K.KhS.gK','K.hgS..Kh.gKS.hh','K..gS.hK..KhS.gg','K.hgS.g.K.hKS.gh'],
      bass:[0,5,8,11,14],
      lead:[[0,79],[2,77],[5,74],[7,72],[10,74],[13,77],[16,79],[19,82],[22,79],[26,77],[28,74]],
      answer:[[0,82],[3,86],[6,84],[9,82],[13,79],[16,77],[18,74],[22,72],[25,74],[30,77]]
    },
    {
      roots:[33,29,26,28,33,29,31,28],
      drums:['K.g.S.hk..K.S.hg','K..hS.g.Kh.KS..g','K.hgS.hK..gKS.h.','K..hS.gK.hK.S.gh'],
      bass:[0,7,10,13],
      lead:[[0,76],[3,72],[6,69],[10,72],[12,76],[16,79],[20,76],[23,74],[26,72],[30,67]],
      answer:[[0,81],[3,79],[6,76],[11,74],[14,72],[16,69],[19,72],[22,76],[25,79],[29,76]]
    }
  ]
  function rush(index){
    const cut=rushCuts[index]
    const phrases=[new Map(cut.lead),new Map(cut.answer)]
    return (i,t)=>{
      const k=i%16,bar=(i>>4)%32,root=cut.roots[bar%8]
      const hot=streak>=4||impactLeft>0||Math.hypot(velocity.x,velocity.z)>20
      const fill=bar%4===3&&k>=13,breakdown=bar===15||bar===31
      const at=t+(k%2?[.006,.004,.009][index]:0)
      const part=cut.drums[(bar+(bar>>3))%4][k]
      if(!breakdown||k<8||fill){
        if(part==='K'||part==='k')kick(t,k===0?1:part==='k'?.6:.83)
        if(part==='S'||part==='g')snare(at,part==='S'?.91:.24)
        if(fill){
          if(part!=='g')snare(at,.37+.09*(k-13))
          if(k===15||hot)snare(at+step*.5,.34)
        }
        const open=k===6||k===14
        if(k%2===0||part==='h'||hot)hiss(at,open?6800:8350,k%2?.078:.15,open?.14:.05,1.3)
        if(hot&&k%4===3)hiss(at+.5*step,5700,.075,.05)
        const slot=cut.bass.indexOf(k)
        if(slot>=0&&!fill){
          const jump=slot===1?12:slot===cut.bass.length-1?7:0
          const f=hz(root+jump),duration=((cut.bass[slot+1]??16)-k)*step
          tone(t,'sine',f*1.04,f,.48,duration*1.85,.016)
          tone(t,'triangle',f*2.013,f*2,.115,duration*1.5,.015)
          tone(t,'triangle',f*1.984,f*1.99,.062,duration*1.78,.023)
        }
      }
      if(k===0||k===[9,7,11][index]){
        const major=[[25,27,32],[27,34,29],[29,31]][index].includes(root)
        const chord=major?[0,4,7,14]:[0,3,7,10]
        for(const n of chord){
          const f=hz(root+24+n)
          tone(t,'triangle',f,f,.047,k===0?1.18:.53,.023,true)
        }
      }
      const note=phrases[(bar>>2)%2].get(i%32)
      if(note!==undefined){
        const f=hz(note-(bar>=16&&bar<20?12:0))
        tone(t,'triangle',f*1.007,f,.085,index===2?.41:.29,.008,true)
        tone(t,'sine',f*2,f*2,.027,.14,.006)
        if(hot||bar>=24)tone(t+step*1.5,'sine',f*.5,f*.5,.065,.26,.012,true)
      }
    }
  }
  // Rounded kick, brushed snare and swung ghost notes for both liquid tracks.
  function softBreak(t,k,part,swing,hot){
    const at=t+(k%2?swing:0)
    if(part==='K'||part==='k'){
      const v=part==='K'?1:.63
      tone(t,'sine',119,48,.66*v,.34,.005)
      tone(t,'triangle',92,58,.12*v,.18,.008)
    }
    if(part==='S'||part==='g'){
      const v=part==='S'?1:.31
      tone(at,'sine',228,166,.26*v,.21,.005)
      hiss(at,1450,.31*v,.21,1.05)
      hiss(at+.008,3450,.13*v,.15,1.25)
    }
    if(k%2===0||part==='h'||hot){
      const open=part==='o'
      hiss(at,open?4450:5700,k%2?.048:.105,open?.19:.066,1.5)
    }
  }
  function keysAt(t,notes,life,attack,level){
    notes.forEach((note,j)=>{
      const f=hz(note)
      tone(t+j*.009,'sine',f,f,level,life,attack,true)
      tone(t+j*.009,'triangle',f*1.003,f*1.003,level*.36,life*.78,attack+.012)
    })
  }
  function sub(t,n,duration){
    const f=hz(n)
    tone(t,'sine',f*1.018,f,.42,duration,.027)
    tone(t,'triangle',f*2,f*2,.085,duration*.8,.024)
  }
  // Glass Tide: electric piano ninths and a syncopated, answering bell phrase.
  const tideChords=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]]
  const tideBreaks=['K.h.S.gk..K.S.hg','K..gS.o.Kg.kS.h.','K.hkS.g..K.hS.go','K.g.S.hk..KgS.gg']
  function tide(i,t){
    const k=i%16,bar=(i>>4)%32,c=(bar>>1)%4,root=[29,28,26,24][c]
    const hot=streak>=4||impactLeft>0
    if(bar!==15||k<8)softBreak(t,k,tideBreaks[bar%4][k],.009,hot)
    if(k===0||k===10)keysAt(t,tideChords[c],k===0?1.9:.82,.025,k===0?.084:.06)
    if(k===0||k===7||k===10||k===14)sub(t,root+(k===7?7:k===14?12:0),k===0?1.03:.5)
    const melody=bar%2?[null,7,5,null,2,0,null,2]:[12,null,9,7,null,4,7,null]
    const n=melody[k>>1]
    if(k%2===0&&n!==null&&(bar%8<6||hot)){
      const f=hz(72+n-(bar>=16?12:0))
      tone(t,'sine',f,f,.095,.48,.012,true)
      tone(t,'sine',2*f,2*f,.017,.19,.01)
    }
  }
  // Night Ferry: dub bass, slow suspended pads, offbeat plucks and tom fills.
  const ferryBreaks=['K..hS.g.K..kS.go','K.hgS..k.gK.S.h.','K..gS.oK..hgS.k.','K.h.S.k.gK..S.g.']
  const ferryChords=[[54,57,61,64],[50,54,57,61],[52,56,59,62],[49,52,56,59]]
  function ferry(i,t){
    const k=i%16,bar=(i>>4)%32,c=(bar>>1)%4,root=[30,26,28,25][c]
    const hot=streak>=4||Math.hypot(velocity.x,velocity.z)>17
    softBreak(t,k,ferryBreaks[bar%4][k],.013,hot)
    if(k===0)keysAt(t,ferryChords[c],2.65,.18,.066)
    if([0,5,8,13].includes(k))sub(t,root+(k===5?12:k===13?7:0),k===0||k===8?.83:.43)
    if(k===3||k===11||hot&&k===14){
      const chord=ferryChords[c]
      keysAt(t,[chord[1]+12,chord[3]+12],.4,.011,.078)
    }
    if(bar%4===3&&k>=13){
      const f=hz(53-(k-13)*4)
      tone(t,'sine',f*1.35,f,.17,.23,.004)
    }
    if(bar%8>=4&&[2,6,9,12].includes(k)){
      const f=hz(root+36+({2:7,6:12,9:14,12:7})[k])
      tone(t,'triangle',f*1.008,f,.064,.63,.055,true)
    }
  }
  // Redline: octave bass, offbeat chords and an eight-bar brass hook in A minor.
  const driveRoots=[33,29,31,28,29,31,33,28]
  const driveHook=[
    [76,76,81,0,84,83,81,76], [77,0,81,84,88,0,84,81],
    [79,79,83,0,86,84,83,79], [80,0,83,80,76,0,74,76],
    [77,81,84,0,84,88,89,88], [86,0,83,79,83,84,86,0],
    [88,0,84,81,76,81,84,0], [83,80,76,0,74,76,80,83]
  ]
  // Three variations share Redline's drum kit and detuned lead.
  const afterburn=[
    [78,81,85,0,85,83,81,78],[76,78,81,0,85,0,81,76],
    [80,83,88,0,86,85,83,80],[81,0,80,81,85,0,81,80],
    [81,85,90,0,88,85,81,78],[83,86,90,0,86,85,83,78],
    [80,83,88,0,83,80,76,80],[85,0,84,80,77,80,84,85]
  ]
  const sunset=[
    [74,0,77,81,0,79,77,0],[74,0,77,0,81,82,81,77],
    [72,0,76,79,0,81,79,76],[79,0,76,0,74,72,76,79],
    [82,0,81,77,0,74,77,81],[84,0,82,79,0,76,79,82],
    [81,0,77,74,0,77,81,86],[85,0,81,0,76,0,73,76]
  ]
  const topGear=[
    [83,78,83,86,0,83,81,78],[79,74,79,83,0,86,83,79],
    [81,76,81,85,0,88,85,81],[86,85,83,81,78,0,81,78],
    [79,83,86,91,0,86,83,79],[76,79,83,88,0,86,83,79],
    [81,85,88,0,85,81,76,81],[90,0,89,85,82,78,82,85]
  ]
  // Ascending call and response in C-sharp minor.
  const apex=[
    [80,80,83,85,0,88,87,85],[81,0,85,88,0,85,83,81],
    [83,83,87,90,0,88,87,83],[88,0,87,85,83,0,80,83],
    [85,88,92,0,93,92,88,85],[87,90,95,0,90,88,87,83],
    [88,0,85,80,83,85,88,92],[87,84,80,0,78,80,84,87]
  ]
  // A sustained chorus over a descending bass line in G minor.
  const exitHook=[
    [86,0,82,0,79,81,82,86],[89,0,88,89,0,86,84,81],
    [82,0,86,0,87,86,82,79],[81,84,86,0,81,0,78,81],
    [79,82,87,0,91,0,89,87],[89,0,84,81,0,84,89,93],
    [91,0,86,82,0,86,91,89],[90,0,86,0,81,78,81,86]
  ]
  function eurobeat(roots,hook,minor){
    return (i,t)=>{
      const bar=(i>>4)%32,k=i%16,phase=k%4,root=roots[bar%8]
      const verse=bar>=8&&bar<16,build=bar>=20&&bar<24
      const rush=streak>=4||Math.hypot(velocity.x,velocity.z)>24
      const fill=bar%8===7&&k>=12
      if(phase===0)kick(t,1)
      if(k%8===4){
        snare(t,.77)
        hiss(t+.018,2300,.22,.21)
      }
      if(phase===2)hiss(t,6800,.19,.16,1.1)
      if(phase%2&&rush)hiss(t,7800,.065,.042)
      if(fill||bar===23&&k>=8)snare(t,.18+.035*k)
      if(k===0&&bar%8===0)hiss(t,5700,.19,.53)
      if(phase!==0){
        const f=hz(root+(phase===2?12:k===15?7:0))
        tone(t,'sawtooth',f,f,.098,.19,.005)
        tone(t,'sine',f,f,.34,.23,.004)
      }
      if(phase===2){
        const chord=[root+24,root+(minor.includes(root)?27:28),root+31]
        keysAt(t,chord,.27,.008,.072)
      }
      if(hook===afterburn&&k%8===7)kick(t,.54)
      if(hook===sunset&&k===0)keysAt(t,[root+36,root+43,root+48],1.3,.09,.045)
      if(hook===topGear&&k%4===3){
        const f=hz(root+24+[7,12,14,19][k>>2])
        tone(t,'triangle',f,f,.092,.16,.004,true)
      }
      if(hook===apex){
        if(k===11||k===14&&bar%2)kick(t,.54)
        if(phase===3&&!fill){
          const f=hz(root+36+[0,7,12,14][k>>2])
          tone(t,'square',f,f,.025,.13,.004,true)
        }
      }
      if(hook===exitHook){
        if(k===0||k===8)keysAt(t,[root+36,root+43,root+48],1.15,.06,.044)
        if(k===10&&bar%2)snare(t,.42)
        if(k===15&&bar%2===0)kick(t,.65)
      }
      if(k%2)return
      const n=hook[bar%8][k/2]
      if(!n)return
      if(verse||build){
        tone(t,'triangle',hz(n-12),hz(n-12),.125,.36,.013,true)
        if(build)tone(t,'sine',hz(n),hz(n),.074,.28,.009)
        return
      }
      const f=hz(n),length=hook[bar%8][k/2+1]===0?.73:.41
      if(hook===exitHook&&phase===0){
        const harmony=hz(n-7)
        tone(t,'triangle',harmony,harmony,.085,length,.016,true)
      }
      if(hook===apex&&bar%2===0&&k>=8)tone(t,'triangle',f*2,f*2,.04,.22,.006,true)
      for(const ratio of [.994,1.006])tone(t,'sawtooth',f*.96,f*ratio,.049,length,.008)
      tone(t,'triangle',f/2,f/2,.13,length,.009,true)
      if(rush||bar>=24)tone(t,'sine',f*1.5,f*1.5,.036,length,.012)
    }
  }
  // Midnight Signal, F# minor. The four-bar pickup plays once per selection.
  const signalHook=[
    [85,0,81,80,78,0,81,85], [90,0,88,85,81,0,78,81],
    [83,0,80,83,88,87,83,80], [81,0,85,88,0,85,81,76],
    [78,81,85,90,0,85,81,78], [83,86,90,0,88,86,83,81],
    [80,83,88,0,87,83,80,76], [77,80,84,85,0,80,84,0]
  ]
  const signalDrive=eurobeat([30,26,28,33,26,35,28,37],signalHook,[30,35])
  function signal(t,n,level){
    const f=hz(n)
    tone(t,'triangle',f*.985,f,level,.57,.006,true)
    tone(t,'sine',f*2.004,f*2,level*.46,.24,.002,true)
    tone(t,'sine',f*3.01,f*3,level*.15,.095,.002)
  }
  function midnight(i,t){
    const k=i%16
    if(i<64){
      const bar=i>>4
      const chords=[[54,57,61,68],[50,57,61,66],[52,56,59,66],[49,56,65,71]]
      if(!k){
        keysAt(t,chords[bar],1.85,.042,.105)
        sub(t,[30,26,28,37][bar],1.15)
      }
      const note=[
        [85,0,0,81,80,0,78,0],[90,0,88,85,0,0,81,0],
        [83,0,80,83,88,0,87,83],[80,84,85,0,84,0,0,0]
      ][bar][k>>1]
      if(note&&k%2===0)signal(t,note,.15)
      if(bar===1&&k>=12)tone(t,'square',hz(61),hz(61),.043,.08,.003,true)
      if(bar>=2&&i<61){
        if(k%4===0)kick(t,.78)
        if(k%2===0||i>=56)snare(t,.17+.5*(i-32)/29)
        hiss(t,1200+(i-32)*195,.05+.004*(i-32),.18)
      }
      if(i===48)tone(t,'sawtooth',110,880,.051,1.05,.94)
      return
    }
    const j=i-64,bar=(j>>4)%32
    signalDrive(j,t)
    if(j%128===0)tone(t,'sine',135,41,.38,.72)
    if(bar>=8&&bar<16&&[3,7,10,14].includes(k)){
      const n=signalHook[bar%8][k>>1]
      if(n)signal(t,n,.074)
    }
    if(bar>=24&&k%4===0){
      const n=signalHook[bar%8][k>>1]
      if(n)tone(t,'square',hz(n-12),hz(n-12),.036,.32,.01,true)
    }
  }
  // Final Ascent: two bars of clipped fifths, then an E minor lead
  // answered by a higher harmony on the last eight bars.
  const ascentRoots=[28,36,31,26,33,36,26,35]
  const ascentHook=[
    [76,83,0,83,86,88,0,86], [84,0,79,76,79,84,88,0],
    [83,0,86,91,0,90,86,83], [81,78,0,81,86,0,88,90],
    [88,0,84,81,0,84,88,93], [91,0,88,84,88,91,0,88],
    [90,86,81,0,78,81,86,90], [87,0,83,78,75,78,83,0]
  ]
  const ascentDrive=eurobeat(ascentRoots,ascentHook,[28,33])
  function powerChord(t,root,tail){
    for(const interval of [12,19,24]){
      const f=hz(root+interval)
      tone(t,'sawtooth',f*1.025,f,.066,tail,.003)
      tone(t,'triangle',f*.994,f*.994,.11,tail,.003,true)
    }
    hiss(t,2200,.13,.06)
  }
  function ascent(i,t){
    const k=i%16
    if(i<32){
      const root=({0:28,3:28,6:31,10:26,12:28,16:36,19:36,22:26,24:35})[i]
      if(root){
        kick(t,1)
        powerChord(t,root,i===24?.74:.33)
      }
      if(k===4||k===12)snare(t,.88)
      if(i>=16&&i<30&&k%2===0){
        signal(t,[76,79,81,83,86,87,90][k/2],.14)
        if(i>=24)snare(t,.54)
      }
      return
    }
    const j=i-32,bar=(j>>4)%32,root=ascentRoots[bar%8]
    ascentDrive(j,t)
    if(k===0||k===6&&bar%2===0)powerChord(t,root,k===0?.44:.21)
    if(bar>=8&&bar<16&&[3,7,11,14].includes(k)){
      const f=hz(root+36+[0,7,12,14][k>>2])
      tone(t,'square',f,f,.037,.21,.007,true)
    }
    if(bar>=24&&k%2===0){
      const note=ascentHook[bar%8][k/2]
      if(note)signal(t,note+([0,2,7,9].includes(note%12)?4:3),.054)
    }
  }
  // Original arcade instrumental. Two synth voices trade phrases in D minor.
  const chemicalRoots=[26,34,36,33,34,29,31,33]
  const chemicalHook=[
    [81,86,0,89,88,0,86,81], [82,0,77,82,86,0,89,86],
    [84,88,0,91,88,86,84,0], [85,0,81,76,0,81,85,88],
    [89,86,82,0,86,89,93,0], [91,89,88,0,84,81,77,81],
    [82,86,0,91,0,89,86,82], [81,0,85,88,93,0,88,85]
  ]
  const chemicalDrive=eurobeat(chemicalRoots,chemicalHook,[26,31])
  function chemical(i,t){
    if(i<32){
      // Stutter the opening chord, leaving a short rest before the kick lands.
      if([0,3,6,12,16,19,22,24].includes(i)){
        keysAt(t,i<16?[62,69,77,81]:[57,64,73,76],.48,.004,.12)
        sub(t,i<16?26:33,.26)
      }
      if(i%4===0&&i<28)kick(t,.92)
      if(i>=20&&i<29)snare(t,.23+(i-20)*.074)
      if(i>=24&&i<30)signal(t,[76,81,85,88,93,97][i-24],.095)
      return
    }
    const j=i-32,bar=(j>>4)%32,k=j%16
    chemicalDrive(j,t)
    if(bar%2===1&&[3,7,11,14].includes(k)){
      const f=hz(chemicalRoots[bar%8]+[36,43,48,43][k>>2])
      tone(t,'square',f*.96,f,.031,.2,.004,true)
      tone(t,'triangle',f*2,f*2,.062,.28,.009)
    }
    if(bar>=16&&k===0){
      const root=chemicalRoots[bar%8]+36
      keysAt(t,[root,root+7,root+12,root+19],.87,.035,.038)
    }
    if(bar>=24&&k%4===2){
      const note=chemicalHook[bar%8][k>>1]
      if(note)signal(t,note-12,.088)
    }
  }
  const patterns=[
    rush(0),pattern,rush(1),rush(2),ferry,tide,
    eurobeat(driveRoots,driveHook,[33]),
    eurobeat([30,26,28,33,26,35,28,37],afterburn,[30,35]),
    eurobeat([26,34,29,36,34,36,26,33],sunset,[26]),
    eurobeat([35,31,33,26,31,28,33,30],topGear,[35,28]),
    eurobeat([37,33,35,28,33,35,37,32],apex,[37]),
    eurobeat([31,29,27,26,27,29,31,26],exitHook,[31]),
    midnight,
    ascent,
    chemical,
  ]
  let next=ctx.currentTime+.04,i=0
  function schedule(){
    if(ctx.state!=='running'||!musicOn||muted||document.hidden)return
    if(next<ctx.currentTime)next=ctx.currentTime+.025
    while(next<ctx.currentTime+.26){
      const seconds=trial.seconds
      if(!timeAttack&&trial.state==='running'&&((seconds>=15&&seconds<20)||(seconds>=35&&seconds<40))){
        if(i%2===1)hiss(next,5100,.11,.07)
        if(i%4===0)tone(next,'sine',112,58,.21,.23)
      }
      patterns[song](i++,next);next+=step
    }
  }
  track={change(){
    step=15/songList[song].bpm
    i=0
    next=Math.max(next,ctx.currentTime+.035)
    warmth.frequency.setTargetAtTime(songList[song].cutoff,next,.06)
    echo.delayTime.setTargetAtTime(step*3,next,.018)
    this.sync()
  },duck(){
    if(!musicOn||muted||document.hidden)return
    const t=ctx.currentTime
    master.gain.cancelScheduledValues(t)
    master.gain.setTargetAtTime(.26,t,.009)
    master.gain.setTargetAtTime(.44,t+.06,.095)
  },sync(){
    master.gain.cancelScheduledValues(ctx.currentTime)
    const play=musicOn&&!muted&&!document.hidden
    master.gain.setTargetAtTime(play?.44:0,ctx.currentTime,.028)
    schedule()
  }}
  track.sync()
  setInterval(schedule,45)
  document.addEventListener('visibilitychange',track.sync)
}
$('music').onclick=()=>{
  musicOn=!musicOn
  $('music').setAttribute('aria-pressed',String(musicOn))
  track?.sync()
}
