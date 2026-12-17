'use strict'
// Ground-level route in two-unit cells. Row zero is the finish. Build from
// the actual course so side streets, underpasses and cleared walls all count.
function createRouteMap(){
  const canvas=$('minimap'),ctx=canvas.getContext('2d')
  const width=123,rows=615,mid=61,finish=-1180
  const grid=new Uint8Array(width*rows),cost=new Float32Array(grid.length)
  const next=new Int32Array(grid.length),walls=new Uint8Array(grid.length)
  const ground=[]
  for(const b of allCells){
    const type=b.permanent?4:b.district==='Boost'?3:b.planes?2:1
    if(type===1||type===4){
      if(!b.colliders)continue
      const y=roadY(b.p.z)
      if(b.colliders[2]>y+height||b.colliders[3]<y+.25)continue
    }
    ground.push({b,type,col:b.x+mid,row:b.z-finish/2})
  }
  let dirty=true,last=-Infinity,lastBuild=-Infinity,lastX,lastZ,lastYaw
  function rebuild(){
    grid.fill(0)
    walls.fill(0)
    for(const {b,type,col,row} of ground){
      if(!b.active)continue
      const pad=type===4||type===1?1:0
      for(let y=Math.max(1,row-pad);y<=Math.min(rows-1,row+pad);y++)
        for(let x=Math.max(0,col-pad);x<=Math.min(width-1,col+pad);x++){
          const i=y*width+x
          if(type===1){
            walls[i]=1
            if(x!==col||y!==row)continue
          }
          if(type>grid[i])grid[i]=type
        }
    }
    // A house can be broken. Permanent piers require a detour. Allow
    // horizontal steps too, so a player facing a wall can escape sideways.
    for(let x=0;x<width;x++)cost[x]=Math.abs(x-mid)*.1
    for(let row=1;row<rows;row++){
      const start=row*width
      for(let x=0;x<width;x++){
        const i=start+x,f=i-width
        let best=f,price=cost[f]
        for(let d=-1;d<=1;d+=2){
          if(x+d<0||x+d>=width||grid[i+d]===4||grid[f]===4)continue
          if(cost[f+d]+.41<price){best=f+d;price=cost[best]+.41}
        }
        next[i]=best
        cost[i]=grid[i]===4?Infinity:price+1+Math.abs(x-mid)*.008+(walls[i]?.7:grid[i]===3?-.45:0)
      }
      for(const d of [1,-1]){
        for(let x=d===1?1:width-2;x>=0&&x<width;x+=d){
          const i=start+x,price=cost[i-d]+(walls[i]?1.7:1)
          if(grid[i]!==4&&price<cost[i]){next[i]=i-d;cost[i]=price}
        }
      }
    }
    dirty=false
  }
  function draw(p){
    if(!dirty&&p.x===lastX&&p.z===lastZ&&yaw===lastYaw)return
    const t=performance.now()
    if(t-last<33&&trial.state==='running')return
    if(dirty&&(t-lastBuild>160||trial.state==='ready')){rebuild();lastBuild=t}
    last=t;lastX=p.x;lastZ=p.z;lastYaw=yaw
    const px=p.x/2+mid,py=(p.z-finish)/2
    const cx=T.MathUtils.clamp(px,20,width-21),cy=Math.max(36,py)
    const X=x=>76+(x-cx)*3.6,Y=y=>144+(y-cy)*3.6
    ctx.setTransform(2,0,0,2,0,0)
    ctx.clearRect(0,0,176,178)
    ctx.save();ctx.beginPath();ctx.rect(0,0,152,178);ctx.clip()
    ctx.fillStyle='#101d2e';ctx.fillRect(0,0,152,178)
    const ink=['','#40536a','#ff974c','#75f491','#ffcb35']
    for(let row=Math.max(0,Math.floor(cy)-41);row<Math.min(rows,cy+11);row++){
      for(let x=Math.max(0,Math.floor(cx)-22);x<Math.min(width,cx+22);x++){
        const type=grid[row*width+x]
        if(!type)continue
        const size=type===1?6.7:3.75
        ctx.fillStyle=ink[type];ctx.fillRect(X(x)-size/2,Y(row)-size/2,size,size)
      }
    }
    if(Y(0)>-8){
      for(let j=0;j<2;j++)for(let k=0;k<38;k++){
        ctx.fillStyle=(j+k)%2?'#fff':'#111827'
        ctx.fillRect(k*4,Y(0)-4+j*4,4,4)
      }
    }
    let i=T.MathUtils.clamp(Math.round(py),0,rows-1)*width+Math.round(px)
    // At a barrier's edge the nearest grid point can be inside the pier.
    // Rejoin the route from the nearest reachable point on this row.
    if(!Number.isFinite(cost[i])){
      const start=i-i%width
      let best=Infinity
      for(let x=0;x<width;x++){
        const price=Math.abs(x-px)+cost[start+x]
        if(price<best){best=price;i=start+x}
      }
    }
    ctx.lineJoin='round';ctx.lineCap='round'
    ctx.beginPath();ctx.moveTo(X(px),Y(py))
    for(let j=0;j<128&&i>=width;j++){
      i=next[i]
      const y=Y(Math.floor(i/width))
      ctx.lineTo(X(i%width),y)
      if(y<0)break
    }
    ctx.lineWidth=5;ctx.strokeStyle='#08202b';ctx.stroke()
    ctx.lineWidth=2.7;ctx.strokeStyle='#55ffe0';ctx.stroke()
    ctx.translate(X(px),Y(py));ctx.rotate(-yaw)
    ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(7,7);ctx.lineTo(0,4);ctx.lineTo(-7,7);ctx.closePath()
    ctx.strokeStyle='#081321';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='white';ctx.fill()
    ctx.restore()
    // Full-course progress stays visible even when the line is off the map.
    const marker=24+142*T.MathUtils.clamp(py/600,0,1)
    ctx.fillStyle='#45556c';ctx.fillRect(163,24,2,142)
    ctx.fillStyle='#55ffe0';ctx.fillRect(163,marker,2,166-marker)
    ctx.beginPath();ctx.arc(164,marker,3.8,0,2*Math.PI);ctx.fill()
    for(let j=0;j<3;j++)for(let k=0;k<4;k++){
      ctx.fillStyle=(j+k)%2?'#fff':'#45556c';ctx.fillRect(158+k*3,7+j*3,3,3)
    }
  }
  $('routeMap').hidden=false
  return {draw,invalidate(){dirty=true}}
}
const routeMap=downhill&&!climbing?createRouteMap():null
