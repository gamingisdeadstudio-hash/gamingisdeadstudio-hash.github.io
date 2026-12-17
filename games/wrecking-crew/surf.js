'use strict'
// Tiles follow the boulevard's pitch. A panel's upper face is also the contact
// plane, so a player can cross its triangle seams without a change of speed.
function constructSurf(block){
  const rad=Math.PI/180
  const ink=0x20344a,white=0xfaffde,gold=0xffb620
  function panel(center,rx,rz,width,depth,paint,kicker=false){
    const x=Math.round(center.x/2),y=Math.round(center.y/2),z=Math.round(center.z/2)
    const rot=new T.Euler(rx,0,rz)
    const u=V(1,0,0).applyEuler(rot),v=V(0,0,1).applyEuler(rot)
    const normal=V(0,1,0).applyEuler(rot)
    const offset=center.clone().sub(V(2*x,2*y,2*z))
    const id=key(x,y,z),halfWidth=width/2,halfDepth=depth/2
    surfPlanes.push({id,center,normal,u,v,halfWidth,halfDepth,kicker})
    function slab(w,h,d,c,across,up,along){
      const o=offset.clone().addScaledVector(u,across).addScaledVector(normal,up).addScaledVector(v,along)
      block(x,y,z,w,h,d,c,o.x,o.y,o.z,rz,rx,'Surf ramp')
    }
    slab(width,.22,depth,paint,0,-.11,0)
    return slab
  }

  // The gold arrow decks turn downhill speed into airtime. The approach
  // starts flush with the road and each row pitches farther up to the lip.
  function jump(start,lane,radius,angles){
    const z0=-start+1
    let height=roadY(z0)+.015
    for(let j=0;j<angles.length;j++){
      const rx=angles[j]*rad,d=2/Math.cos(rx)
      for(let i=-radius;i<=radius;i++){
        const edge=Math.abs(i)===radius
        const arrow=(j+Math.abs(i))%4===2
        const color=j===angles.length-1?white:edge?gold:arrow?0xffce34:ink
        const top=V(lane+2*i,height+Math.tan(rx),z0-2*j-1)
        const slab=panel(top,rx,0,2,d,color,true)
        if(edge)slab(.18,.022,d,ink,Math.sign(i)*.78,.011,0)
      }
      height+=2*Math.tan(rx)
    }
  }
  if(timeAttack){
    for(let i=0;i<10;i++){
      const side=roofSide(i)
      const first=surfPlanes.length
      jump(12+i*120,side*8,1,[-9,-5,0,3])
      for(let j=first;j<surfPlanes.length;j++)surfPlanes[j].roof=true
    }
    for(let i=0;i<9;i++)jump(104+i*120,i%2?-16:16,1,[-4,5,14,23,30])
    return
  }
  jump(56,0,2,[-8,-4,0,3,7,10])
  jump(176,-6,2,[-7,0,5,13,19,24])
  jump(276,6,2,[-6,0,9,16,24,30])
  jump(338,0,2,[-8,-3,1,6,11])
  jump(438,-6,2,[-7,1,8,15,23])
  jump(448,6,2,[-8,-2,7,13,17])
  jump(568,0,3,[-7,-1,5,12,16,20])
  jump(692,4,2,[-6,0,8,16,24,29])
  jump(788,-6,2,[-6,1,9,15,23,28])
  jump(910,0,2,[-8,-3,1,6,12])
  jump(1010,-6,2,[-7,-2,5,12,21])
  jump(1032,6,2,[-6,0,8,15,25])
  jump(1112,0,3,[-8,-3,0,4,8,11])
}

