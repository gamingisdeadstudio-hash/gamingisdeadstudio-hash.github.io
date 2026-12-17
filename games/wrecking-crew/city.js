'use strict'
// Destructible downhill blocks. Each facade module is one 4 m storey, centered
// on an even step of the 2 m destruction grid. Tagged parts share its damage.
const towers=[]
const roofSide=district=>[1,-1,-1,1,-1,1,1,-1,1,-1][district]
function constructCity(block){
  let seed=81257
  const roll=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const dark=0x253346,concrete=0x90959a,cream=0xffeed2
  // Cladding, recessed glazing, reflected sky, public-facing accent.
  const skins=[
    [0xebd2ae,0x243b51,0x47738a,0xff783a],
    [0x345065,0x20556a,0x54a9b5,0x61ffe7],
    [0xa55640,0x293649,0x526576,0xffbf42],
    [0xe3e6e2,0x2d5977,0x69a7c7,0x297ff3],
    [0x343448,0x362d4b,0x766895,0xff527e],
    [0x57776b,0x224e57,0x699588,0xc0f169]
  ]
  const districtStyles=[[0,3],[2,0],[1,3],[4,1],[2,5],[0,2],[5,1],[3,4],[1,0],[0,3]]
  const streetHeights=[5,4,8,10,5,4,7,9,7,5]

  function tower(side,x0,z0,w,d,stories,skin,style,landmark,bridgeLevel=-1,rowHouse=false){
    const building={size:0,left:0}
    towers.push(building)
    const [clad,glass,reflection,accent]=skins[skin]
    const base=Math.round(roadY(2*z0)/2)
    const X=i=>side*(x0+2*i),Z=j=>z0-2*j
    function box(i,k,j,width,height,depth,color,dx=0,dy=0,dz=0,tile=-1){
      const part=block(X(i),base+2*k,Z(j),width,height,depth,color,side*dx,dy,dz,0,0,'City',tile)
      // Footings can remain below the rubble. Count each upper-storey cell once.
      if(k>0&&!part.tower){part.tower=building;building.size++}
    }
    const setback=stories>8&&w>=5&&d>=(rowHouse?3:5)?stories-3:stories
    const roadside=!rowHouse&&x0<25
    for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      const along=i===0||i===w-1,front=j===0||j===d-1
      const ring=along||front,corner=along&&front
      const level=ring?setback:stories
      const foot=Math.round(roadY(2*Z(j))/2)
      // Let the footings follow the hill, with the upper storeys remaining level.
      if(ring)for(let y=base-2;y>=foot-1;y-=2){
        block(X(i),y,Z(j),4,4,4,concrete,0,0,0,0,0,'City')
      }
      for(let k=0;k<level;k++){
        const upper=k>=setback
        if(!ring&&!(upper&&(i===1||j===1||i===w-2||j===d-2))){
          if(k%4===0||k===setback-1||k===bridgeLevel-1)box(i,k,j,4,.34,4,concrete,0,1.82)
          continue
        }
        // Closed shopfronts block skating at street level. Each window and
        // awning belongs to the same destructible cell as the wall behind it.
        if(rowHouse&&k===0){
          box(i,k,j,4,4,4,clad)
          if(j===0){
            box(i,k,j,3.54,2.88,.12,glass,0,.18,2.04)
            box(i,k,j,.13,2.9,.15,dark,0,.18,2.12)
            box(i,k,j,4,.34,1.05,accent,0,1.72,2.42)
          }
          continue
        }
        // Open arcades below the windows, with structural piers on the corners.
        if(k===0){
          if(corner)box(i,k,j,4,4,4,dark)
          else{
            box(i,k,j,along?.74:1.04,4,along?1.04:.74,clad)
            box(i,k,j,4,.5,4,accent,0,1.75)
          }
          if(i===0&&roadside){
            box(i,k,j,1.25,.25,4,accent,-2.36,1.53)
            box(i,k,j,.23,.09,3.8,cream,-2.82,1.35)
          }
          continue
        }
        if(i===0&&j===2&&k===bridgeLevel){
          box(i,k,j,4,.52,4,concrete,0,-1.74)
          box(i,k,j,4,.26,4,accent,0,1.87)
          continue
        }
        if(timeAttack){
          const variant=roll(13)===0&&style!==3?3:(k>=level*.6?1:roll(2)*(style===3?1:2))
          box(i,k,j,4,4,4,clad,0,0,0,style*4+variant)
          if(j===0&&!upper){
            if(style===3||style===0&&k%4===0){
              box(i,k,j,4,.32,style===3?1.12:.52,style===3?cream:clad,0,-1.7,2.18)
            }else if(style===1&&i%2===0){
              box(i,k,j,.24,4,.42,clad,-1.86,0,2.12)
            }else if(style===2&&k%5===0)box(i,k,j,4,.28,.52,accent,0,1.77,2.15)
          }
          continue
        }
        const face=i===0||j===0
        const pane=roll(21)===0?0xffda87:roll(9)<(k>level*.58?6:2)?reflection:glass
        const solid=corner&&(style===1||style===2)||k===1&&style===2
        box(i,k,j,4,4,4,solid?clad:pane)
        if(upper||!face)continue
        if(roadside){
          // Narrow mullions carry the window rhythm around both street corners.
          for(const dir of [0,1]){
            if(dir?j!==0:i!==0)continue
            if(corner&&solid){
              box(i,k,j,dir?2.45:.18,2.4,dir?.18:2.45,glass,dir?0:-2,0,dir?2:0)
            }else if(style!==1){
              box(i,k,j,dir?.12:.16,4,dir?.16:.12,dark,dir?0:-2,0,dir?2:0)
            }else{
              box(i,k,j,dir?4:.15,.36,dir?.15:4,dark,dir?0:-2,1.76,dir?2:0)
            }
          }
        }
        if(style===0||style===3){
          // Projecting floor lines and occasional full-width sunshades.
          const balcony=style===3&&k%3===0
          const extra=balcony&&!corner?.65:.15
          box(i,k,j,4+(i===0?extra:0),balcony?.43:.24,4+(j===0?extra:0),
            balcony?accent:clad,i===0?-extra/2:0,1.74,j===0?extra/2:0)
        }else if(!corner){
          // Fins on the office buildings and masonry spandrels on the lofts.
          const fin=style===1
          box(i,k,j,i===0?.3:fin?.55:4,fin?4:1,j===0?.3:fin?.55:4,
            clad,i===0?-2:0,fin?0:1.5,j===0?2:0)
        }else if(landmark&&i===0&&j===0)box(i,k,j,.34,4,.34,accent,-2,0,2)
      }
      // A solid, landable roof closes each tower and the lower terrace.
      box(i,level,j,4,.52,4,ring?clad:concrete,0,-1.74)
      if(ring&&(i===0||j===0)&&stories>1)box(i,level,j,4+(i===0?.3:0),.32,4+(j===0?.3:0),accent,0,-1.32)
    }
    const midX=Math.floor(w/2),midZ=Math.floor(d/2)
    if(rowHouse&&stories>=10){
      for(let i=1;i<w-1;i++){
        box(i,stories,midZ,4,2.1,3.8,clad,0,-.43)
        box(i,stories,midZ,4,.26,4,accent,0,.68)
      }
      box(midX,stories+1,midZ,.36,4,.36,dark)
      box(midX,stories+1,midZ,.61,.53,.61,0xff483a,0,1.62)
    }else if(rowHouse&&stories===1){
      // Keep the landing clear, with the vents on the outside edge.
      box(w-1,stories,midZ,1.3,.68,2.1,dark,.8,-1.1)
    }else if(rowHouse){
      box(midX,stories,midZ,2.6,.68,2.1,dark,0,-1.1)
    }else if(landmark){
      for(let k=0;k<4;k++){
        box(midX,stories+k,midZ,k===0?2:.3,4,k===0?2:.3,dark)
        if(k===3)box(midX,stories+k,midZ,.65,.68,.65,0xff4845,0,1.62)
      }
    }else if(skin===2){
      for(const s of [-1,1])for(const t of [-1,1])
        box(midX,stories,midZ,.22,2.1,.22,dark,s*1.1,-.46,t*1.1)
      box(midX,stories,midZ,3.25,1.5,3.25,clad,0,1.25)
      box(midX,stories+1,midZ,3.25,1.6,3.25,clad,0,-1.2)
      box(midX,stories+1,midZ,3.6,.24,3.6,dark,0,-.28)
    }else{
      box(midX,stories,midZ,2.8,1.5,2.4,dark,0,-.7)
      box(midX,stories,midZ,3,.18,2.6,cream,0,.12)
    }
  }

  for(let avenue=0;avenue<10;avenue++)for(const side of [-1,1]){
    const styles=districtStyles[avenue]
    for(let lot=0;lot<3;lot++){
      const z=-60*avenue-7-16*lot
      if(z< -574)continue
      const w=4+roll(2),d=4+roll(2)
      const x=14+roll(4),floors=streetHeights[avenue]+roll(4)-1+(timeAttack?5+roll(7):0),skin=styles[roll(2)]
      tower(side,x,z,w,d,floors,skin,roll(4),false)
      const tall=lot===(avenue+(side>0?1:0))%3
      const rear=34+roll(4)*2+x%2,offset=roll(4)
      const level=floors>8&&w>=5&&d>=5?floors-3:floors
      tower(side,rear,tall?z:z-offset,4+roll(2),4+roll(2),
        timeAttack?(tall?25+roll(8):11+roll(8)):tall?16+roll(8):6+roll(7),styles[tall?1:0],roll(4),tall,tall?level:-1)
      // Rooftop paths lead directly into the landmark towers. Keep their floors
      // level with the adjacent terrace, leaving both streets and alleys open.
      if(tall)for(let u=x+2*w;u<rear;u+=2){
        const y=Math.round(roadY(2*z)/2)+2*level
        block(side*u,y,z-4,4,.52,4,dark,0,-1.74,0,0,0,'City')
        for(const s of [-1,1]){
          block(side*u,y,z-4,4,.85,.18,0x437a97,0,-1.06,1.87*s,0,0,'City')
          block(side*u,y,z-4,4,.14,.2,skins[skin][3],0,-.58,1.87*s,0,0,'City')
        }
      }
    }
  }

  // Replace the banks with a continuous inner street wall. Keep the
  // cross-street launch decks, boost lanes and approach to the finish open.
  const layoutSeed=seed
  for(const side of [-1,1]){
    for(let street=0;street<10;street++){
      const origin=street*60
      for(let lot=0;lot<4;lot++){
        const z=-origin-6-12*lot
        if(z< -578)break
        const skin=districtStyles[street][(lot+(side===1?1:0))%2]
        const floors=[5,9,4,7][(lot+street)%4]+roll(4)
        const depth=lot===3?5:6
        tower(side,8,z,3,depth,floors,skin,(street+lot)%4,false,-1,true)
      }
      // Fill the rear alleys without covering elevated walkways.
      for(let lot=0;lot<3;lot++){
        const z=-origin-19-16*lot
        if(z< -578)break
        tower(side,32,z,8,2,4+roll(6),roll(6),roll(4),false,-1,true)
      }
    }
    // Frame the starting platform as well as the downhill course.
    for(let x=10;x<56;x+=10){
      tower(side,x,8,5,6,6+roll(9),roll(6),roll(4),false,-1,true)
    }
  }
  seed=layoutSeed
  if(!timeAttack)return

  // Coordinates use the same two-metre grid as the surrounding buildings.
  // The permanent piers use the normal mesh and collision path, including wall kicks.
  function pier(x,z,levels){
    const base=Math.round(roadY(2*z)/2)
    for(let k=-1;k<levels;k++)
      block(x,base+2*k,z,4,4,4,dark,0,0,0,0,0,'Fixed',14)
  }
  function passage(side,z,edge,levels,clearance){
    const base=Math.round(roadY(2*z)/2)
    const building={size:0,left:0}
    towers.push(building)
    // Keep two full bays open underneath, with a bright lintel at the entry.
    for(let j=0;j<3;j++){
      const row=z-2*j
      pier(side*edge,row,clearance)
      for(let dx=0;dx<=4;dx+=2){
        const x=side*(edge-dx)
        for(let k=clearance;k<=levels;k++){
          const y=base+2*k
          const roof=k===levels
          const cell=block(x,y,row,4,roof?.52:4,4,roof?concrete:dark,0,roof?-1.74:0,0,0,0,'City',roof?-1:4+(k+j)%3)
          cell.tower=building;building.size++
          if(!j&&(k===clearance||roof))
            block(x,y,row,4,.34,.36,0x55ffe0,0,-1.7,2.1,0,0,'City')
        }
      }
    }
  }
  function fork(z,side,district,second){
    // A solid spine divides a short roof run from a covered street.
    for(let j=0;j<3;j++)pier(0,z-2*j,second?2:4)
    passage(-side,z,6,9+district%5,2)
    tower(side,2,z,3,3,1,3,3,false,-1,true)
  }
  // Alternate which side has the roof line. The middle of each block
  // remains ordinary breakable housing, so both routes can rejoin.

  for(let district=0;district<10;district++){
    const offset=60*district
    for(let n=0;n<6;n++){
      const start=-offset-[13,20,28,35,42,49][n]
      if(start< -580)break
      const floors=[10,5,14,7,3,9][(n+district)%6]+roll(3)
      const width=[6,4,7,5,4,6][(n+district)%6]
      const style=(n+district+2)%4
      if(n<2)fork(start,roofSide(district),district,n===1)
      else if(n===4){
        // A staggered chicane closes the previous tunnel line. The inside
        // block is low enough to vault and the outside pier stops a dash.
        const side=roofSide(district)
        passage(side,start,6,8+district%6,2)
        for(let j=0;j<3;j++){
          pier(0,start-2*j,2)
          pier(-6*side,start-2*j,4)
        }
        for(const x of [2,4]){
          const base=Math.round(roadY(2*start)/2)
          block(-x*side,base,start,4,3.2,4,dark,0,0,0,0,0,'Fixed',14)
        }
      }else{
        tower(1,1-width,start,width,3,floors,[2,1,0,3][style],style,false,-1,true)
      }
      if(n%2===0)for(const side of [-1,1]){
        tower(side,51,start,6,5,5+roll(8),roll(6),roll(4),false,-1,true)
        // Fill the gaps between the original pairs of towers with wide apartments.
        const infill=-offset-17-8*n
        if(infill>=-580)tower(side,14,infill,8,3,4+roll(7),roll(6),roll(4),false,-1,true)
      }
    }
    if(district===9)break
    const cross=-offset-59,launch=district%2?-1:1
    // Each crossing has a boosted underpass and a jumping lane, flanking
    // a destructible shop. Outer streets get staggered retaining walls.
    tower(1,-4,cross,5,3,6+roll(6),roll(6),roll(4),false,-1,true)
    passage(-launch,cross,10,7+roll(6),2)
    tower(launch,6,cross,3,3,1,0,0,false,-1,true)
    for(const side of [-1,1]){
      let x=12
      for(const width of [6,8,5,7]){
        tower(side,x,cross,width,3,6+roll(11),roll(6),roll(4),false,-1,true)
        x+=2*width
      }
      const gate=17+((district*7+(side>0?5:0))%18)*2
      for(let u=13;u<=61;u+=2){
        if(Math.abs(u-gate)>2)pier(side*u,cross+3,2+district%3)
      }
    }
  }
}
