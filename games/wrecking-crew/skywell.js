'use strict'
const summit=316,goalZ=-240
const roofTiles=[]
function constructSkywell(block){
  const accents=batch(3200,new T.MeshBasicMaterial())
  const skyline=batch(160,new T.MeshLambertMaterial())
  // Three winding bands guarantee connected climbs through a shared roofscape.
  // They are generation constraints only. Movement and scoring ignore them.
  const bends=[
    [0,-1,-2,-2,-1,-1,-2,-3,-3,-2,-2,-1,-1,-2,-3,-3,-2,-1,-1,-2,-2,-3,-3,-2,-1,-1,-2,-2,-1,-1,0],
    [0,0,0,1,1,0,0,-1,-1,0,0,0,1,1,0,-1,0,0,1,0,-1,-1,0,0,0,1,1,0,0,0,0],
    [0,1,2,2,3,2,1,1,2,2,3,2,2,3,3,2,2,1,2,2,1,2,2,3,2,2,3,2,1,1,0]
  ]
  const lots=new Map()
  function lot(lane,row,top,style,stepped){
    const x=lane*8,z=-row*8
    for(const dx of [-2,2])for(const dz of [-2,2]){
      const cut=stepped&&dx===stepped?8:0
      lots.set(key(x+dx,0,z+dz),[x+dx,z+dz,Math.max(0,top-cut),style])
    }
  }
  // Alternate lower courtyards, narrow wall-jump slots and taller corner towers.
  for(let row=-2;row<=32;row++)for(let lane=-6;lane<=6;lane++){
    const level=Math.round(row*79/30)
    const outer=Math.abs(lane)>=4
    let rise=outer?Math.floor(rnd()*18)-3:Math.floor(rnd()*10)-5
    if(row<=0&&Math.abs(lane)<2)rise=0
    const top=4*Math.min(outer?86:78,level+rise)
    lot(lane,row,top,Math.floor(rnd()*4),rnd()<.7?(rnd()<.5?2:-2):0)
  }
  for(const [i,path] of bends.entries()){
    for(const [row,lane] of path.entries()){
      // Vary which line is highest without exceeding one jump per rise.
      const level=Math.floor((row*79+i*10)/30)
      lot(lane,row,level*4,(row+i*2)%4,0)
    }
  }
  // Set back both flanking facades around diagonal turns. The low corners
  // double as terraces for cutting across to a neighbouring street.
  for(const path of bends)for(let row=1;row<path.length;row++){
    const from=path[row-1],to=path[row]
    if(from===to)continue
    for(const [lane,r] of [[from,row],[to,row-1]]){
      if(bends.some(line=>line[r]===lane))continue
      for(const dx of [-2,2])for(const dz of [-2,2]){
        const tile=lots.get(key(lane*8+dx,0,-r*8+dz))
        tile[2]=Math.min(tile[2],4*Math.floor((row-1)*79/30))
      }
    }
  }
  for(const [x,z,top,style] of lots.values()){
    roofTiles.push([x,top,z])
    for(let y=2;y<top;y+=4){
      const pane=rnd()<.09?3:Math.floor(y/4)%2
      const b=block(x/2,y/2,z/2,4,4,4,0x40536b,0,0,0,0,0,'Tower',style*4+pane)
      b.anchored=b.permanent=true
    }
    if(!top)continue
    // Trace only exposed cornices, so adjoining roofs read as one building.
    for(const [dx,dz] of [[4,0],[-4,0],[0,4],[0,-4]]){
      const neighbor=lots.get(key(x+dx,0,z+dz))
      if(neighbor&&neighbor[2]>=top)continue
      const finish=Math.abs(x)<4&&Math.abs(z-goalZ)<4
      put(accents,x+dx/2,top-.12,z+dz/2,dx?.09:4,.24,dz?.09:4,
        finish?0xffc42b:[0x60cecf,0x92bde7,0xffac76,0xb6afe2][style])
    }
  }
  for(let a=-4;a<4;a++)for(let b=-4;b<4;b++)
    put(accents,a+.5,summit+.025,goalZ+b+.5,1,.04,1,(a+b)%2?0xffffff:0x172b43)
  for(const side of [-1,1]){
    put(accents,side*3.85,summit+5,goalZ-3.85,.22,10,.22,0xffc42b)
    put(accents,side*3.85,summit+.1,goalZ,.3,.2,8,0xffc42b)
  }
  put(accents,0,summit+10,goalZ-3.85,8,.35,.35,0xffc42b)
  const label=document.createElement('canvas');label.width=512;label.height=128
  const ctx=label.getContext('2d')
  ctx.fillStyle='#ffcb35';ctx.fillRect(0,0,512,128)
  ctx.fillStyle='#102039';ctx.font='900 86px Arial';ctx.textAlign='center';ctx.fillText('FINISH',256,94)
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(7.6,1.9),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  sign.position.set(0,summit+9,goalZ-3.85);scene.add(sign)
  put(skyline,0,-1,-120,140,2,300,0x354763)
  for(let s of [-1,1])for(let i=0;i<42;i++){
    const h=32+rnd()*280
    put(skyline,s*(78+rnd()*62),h/2,48-i*8,14,h,16,0x516886)
  }
}
function skywellBounds(p){
  p.x=T.MathUtils.clamp(p.x,-64,64)
  p.z=T.MathUtils.clamp(p.z,goalZ-28,28)
  if(p.y<=height){p.y=height;velocity.y=Math.max(0,velocity.y);grounded=true}
  if(p.y>summit+65){p.y=summit+65;velocity.y=Math.min(0,velocity.y)}
  if(grounded&&Math.abs(p.y-height-summit)<.05&&Math.abs(p.x)<4.38&&Math.abs(p.z-goalZ)<4.38)finishTrial()
}
function drawSkywell(p){
  const ctx=$('minimap').getContext('2d')
  const feet=Math.max(0,p.y-height)
  $('remaining').textContent=Math.round(feet/metre)+' M'
  ctx.setTransform(2,0,0,2,0,0)
  ctx.clearRect(0,0,176,178)
  ctx.save();ctx.beginPath();ctx.rect(5,5,141,140);ctx.clip()
  ctx.fillStyle='#101d2e';ctx.fillRect(5,5,141,140)
  const X=x=>76+(x-p.x)*2,Z=z=>89+(z-p.z)*2
  for(const [x,y,z] of roofTiles){
    if(Math.abs(x-p.x)>38||Math.abs(z-p.z)>46)continue
    const rise=y-feet
    ctx.fillStyle=rise>16?'#303b54':rise>1?'#52dccc':rise>-8?'#819cb6':'#182436'
    ctx.fillRect(X(x)-4,Z(z)-4,7.7,7.7)
  }
  // Keep the summit bearing visible even beyond the local map.
  const dx=-p.x*2,dz=(goalZ-p.z)*2
  const scale=Math.min(1,63/Math.abs(dx),(dz<0?76:48)/Math.abs(dz))
  ctx.fillStyle='#ffcb35';ctx.fillRect(76+dx*scale-6,89+dz*scale-6,12,12)
  ctx.translate(76,89);ctx.rotate(-yaw)
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath()
  ctx.strokeStyle='#081321';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='white';ctx.fill();ctx.restore()
  ctx.fillStyle='#485971';ctx.fillRect(155,6,10,138)
  const rise=138*Math.min(1,feet/summit)
  ctx.fillStyle='#50ffe0';ctx.fillRect(155,144-rise,10,rise)
  ctx.fillStyle='#ffcb35';ctx.fillRect(152,6,16,4)
  ctx.fillStyle='white';ctx.font='10px Arcade';ctx.textAlign='center'
  ctx.fillText('SUMMIT '+Math.round(summit/metre)+' M',88,166)
}

