'use strict'
// All dimensions below use the same two-unit destruction grid as the statue.
function constructSite(){
  for(const b of cells.values())b.skin=b.tris.length
  const p=V(),n=V(),rot=new T.Euler()
  const iron=0x465262,rust=0xa44929,amber=0xffad23,slate=0x778698,trim=0xe6e1d1,blueGlass=0x40788e
  let district='Monument'
  function block(x,y,z,w,h,d,c,dx=0,dy=0,dz=0,rz=0,rx=0){
    const id=key(x,y,z)
    if(!cells.has(id))cells.set(id,{id,x,y,z,p:V(x*2,y*2,z*2),shade:c,skin:0,tris:[],district})
    const b=cells.get(id),start=points.length
    rot.set(rx,0,rz)
    for(let i=0;i<24;i++){
      p.fromBufferAttribute(cube.attributes.position,i).multiply(V(w,h,d)).applyEuler(rot).add(b.p)
      n.fromBufferAttribute(cube.attributes.normal,i).applyEuler(rot)
      points.push([p.x+dx,p.y+dy,p.z+dz,n.x,n.y,n.z,0,0,c])
    }
    for(const i of cube.index.array)b.tris.push(start+i)
  }
  // Deck outlines follow the skin at each height. Leave a continuous central flight shaft.
  const skin=new Set(cells.keys())
  function inside(x,y,z){
    for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){
      let i=1
      while(i<=32&&!skin.has(key(x+i*a,y,z+i*b)))i++
      if(i>32)return false
    }
    return !skin.has(key(x,y,z))
  }
  for(let y=1;y<=78;y++){
    const width=y<11?14:y<32?12:y<70?6:3
    for(let x=-width;x<=width;x++)for(let z=-width;z<=width;z++){
      const radius=Math.max(Math.abs(x),Math.abs(z))
      if(radius<2||!inside(x,y,z))continue
      const floor=y%5===0
      if(floor){
        block(x,y,z,2,.34,2,(x+z)%2?0x89949a:0x9ca6ad)
        if(radius===2)block(x,y,z,2,.13,2,amber,0,.2)
        if(x%4===0)block(x,y,z,.35,.48,2,iron,0,-.4)
      }else if(Math.abs(x)%5===2&&Math.abs(z)%5===2){
        block(x,y,z,.58,y%5===1||y%5===4?3:2,.58,rust,0,y%5===1?-.5:y%5===4?.5:0)
        block(x,y,z,.83,.15,.83,iron,0,.82)
      }else if(Math.abs(x)===2&&Math.abs(z)<2&&y%5===z+2){
        block(x,y,z,.23,.27,2.95,amber,0,0,0,0,-Math.PI/4)
      }
    }
  }
  // Multi-storey galleries with open ground-level arcades and a rooftop parapet.
  for(const side of [-1,1])for(const end of [-1,1]){
    district='Gallery'
    const cx=side*26,cz=end*17,high=side===end?12:9
    for(let y=0;y<=high;y++)for(let i=-6;i<=6;i++)for(let j=-4;j<=4;j++){
      const x=cx+i,z=cz+j,edge=Math.abs(i)===6||Math.abs(j)===4
      if(y%3===0){
        block(x,y,z,2,.38,2,edge?(y===high?amber:trim):slate)
        if(y===high&&edge)block(x,y,z,2,.33,2,iron,0,.35)
      }else if(i%3===0&&j%4===0){
        block(x,y,z,.57,3,.57,iron,0,y%3===1?-.5:.5)
      }else if(edge&&y>2){
        const front=Math.abs(j)===4
        block(x,y,z,front?1.95:.15,1.98,front?.15:1.95,(i+j)%3?blueGlass:0x508da0)
        block(x,y,z,front?2:.25,.11,front?.25:2,iron,0,.93)
      }
    }
    for(let i=-4;i<=4;i+=4){
      block(cx+i,high+1,cz,1.9,1.7,1.9,trim,0,-.1)
      block(cx+i,high+1,cz,1.5,.1,1.5,iron,0,.79)
    }
  }
  // Lattice cranes and suspended cargo.
  for(const side of [-1,1]){
    district='Crane'
    const cx=side*23,cz=side*32,top=side>0?30:23
    for(let y=0;y<=top;y++){
      for(const s of [-1,1]){
        for(const t of [-1,1])block(cx,y,cz,.2,2,.2,amber,s*.91,0,t*.91)
        block(cx,y,cz,.14,2.7,.14,amber,0,0,s*.91,(y%2?1:-1)*.74)
      }
      block(cx,y,cz,2,.12,2,y%4?amber:iron,0,.97)
    }
    for(let i=-6;i<=14;i++){
      const x=cx-side*i
      block(x,top,cz,2,.28,2,amber,0,-.86)
      block(x,top,cz,2,.18,.22,amber,0,.88)
      for(const t of [-1,1])block(x,top,cz,.14,2.55,.14,amber,0,0,t*.68,i%2?.8:-.8)
      if(i<-3)block(x,top-1,cz,2,2,2,slate)
    }
    block(cx-side,top-1,cz,2,2,2,blueGlass)
    for(let i=1;i<=9;i++)block(cx-side*11,top-i,cz,.1,2,.1,iron)
    for(let i=10;i<13;i++)block(cx-side*i,top-10,cz,2,1.9,2,rust)
  }
  district='Freight'
  for(const side of [-1,1])for(const end of [-1,1])for(let row=0;row<3;row++){
    for(let j=0;j<=row;j++)for(let i=0;i<5;i++){
      const x=side*(8+i),z=end*(23+row*2)
      block(x,j,z,2,1.98,2,[rust,blueGlass,amber][(row+j)%3],0,.95)
      for(const s of [-1,1])block(x,j,z,.12,1.9,2.07,iron,s*.82,.95)
    }
  }
  // Banked lanes. Each panel meets the next at its long edge.
  district='Surf ramp'
  for(const s of [-1,1])for(const end of [-1,1]){
    for(let i=0;i<6;i++)for(let j=0;j<20;j++){
      const x=s*(14+i),z=end*(17+j)
      block(x,i,z,2.84,.2,2,i===5||i===0?amber:0x338c99,0,1,0,s*Math.PI/4)
      if(j%5===0)for(let y=0;y<i;y++)block(x,y,z,.3,2,.3,iron,0,1)
    }
  }
}

