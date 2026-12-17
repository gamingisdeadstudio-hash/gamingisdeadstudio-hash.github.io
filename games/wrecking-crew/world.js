'use strict'
const T=THREE,$=s=>document.getElementById(s), V=(...a)=>new T.Vector3(...a)
const canvas=$('view'), renderer=new T.WebGLRenderer({canvas,antialias:true,stencil:true})
const scene=new T.Scene(),eye=new T.PerspectiveCamera(65,1,.05,1100)
let frameSum=0,frameCount=0,fastWindows=0
function adaptResolution(dt){
  // Change only the 3D canvas. Avoid reacting to single frames or rapidly
  // oscillating between sizes when performance sits near the threshold.
  frameSum+=dt;frameCount++
  if(frameSum<1.5||frameCount<24)return
  const fps=frameCount/frameSum
  frameCount=frameSum=0
  const ratio=renderer.getPixelRatio(),max=Math.min(1.6,devicePixelRatio)
  fastWindows=fps>57?fastWindows+1:0
  if(fps<48&&ratio>max*.68)renderer.setPixelRatio(Math.max(max*.68,ratio*.85))
  else if(fastWindows>=3&&ratio<max){
    renderer.setPixelRatio(Math.min(max,ratio*1.1))
    fastWindows=0
  }
}
function resize(){
  eye.aspect=innerWidth/innerHeight
  eye.fov=Math.max(74,2*Math.atan(.48/eye.aspect)*180/Math.PI)
  eye.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
  renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()
scene.fog=new T.Fog(0xe5e2d9,175,690)
function lights(s){
  const sun=new T.DirectionalLight(0xffedcd,2.45)
  sun.position.set(-7,6,5)
  s.add(new T.HemisphereLight(0xe5f4ff,0xbfae98,1.35),sun)
}
lights(scene)
const sun=scene.children.find(m=>m.isDirectionalLight)
sun.position.set(-160,290,170);sun.target.position.y=73;scene.add(sun.target)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-128,right:128,top:150,bottom:-150,near:1,far:580})
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.09
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const cube=new T.BoxGeometry(),matrix=new T.Matrix4(),color=new T.Color()
function batch(n,mat){
  const m=new T.InstancedMesh(cube,mat,n)
  m.frustumCulled=false;scene.add(m);m.count=0
  return m
}
function put(m,x,y,z,w,h,d,c){
  m.setMatrixAt(m.count,matrix.makeScale(w,h,d).setPosition(x,y,z))
  m.setColorAt(m.count++,color.set(c))
}
let seed=7384
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)



