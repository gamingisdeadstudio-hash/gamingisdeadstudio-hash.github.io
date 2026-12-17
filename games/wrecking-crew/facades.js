'use strict'
// One tile per storey and bay. The same UVs travel with falling wall fragments.
function facadeAtlas(){
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=1024
  const g=sheet.getContext('2d')
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  rect('#fff',0,0,1024,1024)
  for(let style=0;style<4;style++)for(let variant=0;variant<4;variant++){
    if(style===3&&variant>=2)continue
    g.save();g.translate(256*variant,256*style)
    const lit=variant===3
    function windowBay(x,y,w,h,panes){
      rect('#18212f',x-4,y-5,w+8,h+11)
      const glass=g.createLinearGradient(x,y,x+w*.35,y+h)
      glass.addColorStop(0,lit?'#ffe9b2':['#577692','#a2d4e4','#659db2'][variant])
      glass.addColorStop(.52,lit?'#ffc472':['#365069','#538799','#38607a'][variant])
      glass.addColorStop(1,lit?'#cf7440':'#182b42')
      rect(glass,x,y,w,h)
      for(let j=0;j<w;j+=13){
        const edge=h*(.12+.25*Math.sin(j*23+variant)**2)
        rect('#0b1c3738',x+j,y+h-edge,Math.min(w-j,14),edge)
      }
      rect('#ffffff45',x,y,w,4)
      rect('#1220359c',x,y,w,12)
      for(let j=1;j<panes;j++)rect('#162334',x+w*j/panes-2,y,5,h)
      rect('#263345',x,y+h*.32,w,5)
    }
    if(style===0){
      rect('#9c5240',0,0,256,256)
      for(let y=0;y<256;y+=8)for(let x=-(y%16);x<256;x+=32)
        rect((y*3+x)%7<3?'#bd7157':'#aa5c49',x,y,31,7)
      for(const x of [30,154]){
        rect('#eac6a0',x-8,32,88,16)
        windowBay(x,54,72,148,2)
        rect('#60352e',x-11,212,94,12)
        rect('#f1d5b3',x-11,206,94,8)
      }
      rect('#773c32',0,244,256,12)
    }else if(style===1){
      rect('#1f384a',0,0,256,256)
      windowBay(5,6,246,213,3)
      rect('#87b7c8',0,0,6,256)
      rect('#46677a',0,229,256,18)
      rect('#a7d6de',0,246,256,4)
    }else if(style===2){
      rect('#dbcdb0',0,0,256,256)
      for(let y=0;y<256;y+=32)rect('#b7a38b',0,y,256,2)
      rect('#b29b7a',30,0,196,256)
      windowBay(49,31,158,174,3)
      for(const x of [12,218]){
        rect('#a7957c',x,0,29,256)
        rect('#fff0d2',x,0,19,256)
      }
      rect('#826849',40,216,176,10)
      rect('#f4e3bf',37,208,182,11)
      rect('#705a44',40,235,176,5)
    }else{
      rect('#e9e3d8',0,0,256,256)
      windowBay(18,19,220,206,4)
      rect('#1b384f88',0,149,256,80)
      rect('#ecf3ec',0,144,256,6)
      for(let x=0;x<256;x+=32)rect('#283949',x,150,4,78)
      rect('#314559',0,224,256,32)
      rect('#e9e6d9',0,226,256,17)
    }
    g.restore()
  }
  // Tile 14 marks permanent concrete. Tile 15 stays white for plain geometry.
  g.save();g.translate(512,768)
  rect('#192330',0,0,256,256)
  rect('#35404a',10,10,236,236)
  rect('#242e39',18,18,220,220)
  for(const x of [32,224])for(const y of [74,182]){
    rect('#101621',x-6,y-6,13,14);rect('#89929a',x-5,y-5,10,10)
  }
  g.beginPath();g.rect(0,83,256,90);g.clip()
  rect('#0b111c',0,83,256,90)
  for(let x=-128;x<320;x+=80){
    g.beginPath();g.moveTo(x,173);g.lineTo(x+66,83)
    g.lineTo(x+106,83);g.lineTo(x+40,173);g.fillStyle='#ffcd25';g.fill()
  }
  g.restore()
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
