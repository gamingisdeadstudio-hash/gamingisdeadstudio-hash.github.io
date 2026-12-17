'use strict'
const noise=`
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float layers(vec2 p){return noise(p)*.52+noise(p*2.15)*.27+noise(p*4.53)*.14+noise(p*9.1)*.07;}`
const sky=new T.Mesh(new T.SphereGeometry(900,40,30),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:noise+`varying vec3 v;
  void main(){
    vec3 n=normalize(v);
    float d=distance(n,normalize(vec3(-.84,.32,-.55)));
    vec3 c=mix(vec3(.94,.88,.80),vec3(.23,.52,.78),smoothstep(-.05,.63,n.y));
    vec2 p=n.xz/max(.055,n.y+.12)*1.6;
    float cloud=smoothstep(.48,.79,layers(p)+.08*layers(p*7.));
    c=mix(c,vec3(1.,.98,.95),cloud*.84*smoothstep(.0,.18,n.y));
    c+=vec3(.6,.42,.23)*exp(-d*4.)+.06/max(.03,d)*.38;
    gl_FragColor=vec4(c,1.);
  }`
}))
scene.add(sky)
const clockUniform={value:0}
const water=new T.Mesh(new T.PlaneGeometry(1700,1700),new T.ShaderMaterial({
  uniforms:{time:clockUniform},
  vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
  fragmentShader:noise+`uniform float time;varying vec3 v;
  void main(){
    vec3 ray=normalize(v-cameraPosition);
    vec2 p=v.xz*vec2(.23,.82);
    float t=time*.52;
    float wave=layers(p+vec2(t,t*.5))-.5+.5*(noise(p*2.4-t)-.5);
    wave*=1.-.85*smoothstep(90.,320.,length(v-cameraPosition));float glint=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.84,-.55)))),16.);
    vec3 c=mix(vec3(.055,.25,.32),vec3(.52,.71,.79),clamp(.65+ray.y+wave,0.,1.));
    c+=glint*vec3(1.,.84,.61)*smoothstep(.06,.41,wave);
    c=mix(c,vec3(.85,.85,.82),smoothstep(180.,750.,length(v-cameraPosition)));
    gl_FragColor=vec4(c,1.);
  }`
}))
water.rotation.x=-Math.PI/2;water.position.y=-3;scene.add(water)
const obstacles=[]
if(downhill){
  water.position.z=-1140
  if(!climbing)buildBoulevard()
}else{
const stone=new T.MeshLambertMaterial({color:0xb8a894})
function disc(r,y,h,c,sides=80){
  const m=new T.Mesh(new T.CylinderGeometry(r,r,h,sides),new T.MeshStandardMaterial({color:c}))
  m.position.y=y;m.receiveShadow=true;scene.add(m);return m
}
disc(117,-1.7,3,0x776b62)
disc(116,-.16,.14,0x667344)
disc(111,-.12,.1,0xc0ad90)
disc(102,-.1,.1,0x697b46)
const fort=new T.Shape()
for(let i=0;i<22;i++){
  const a=i*Math.PI/11,r=i%2?66:89
  fort[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)
}
const base=new T.Mesh(new T.ExtrudeGeometry(fort,{depth:1.55,bevelEnabled:false}),stone)
base.rotation.x=-Math.PI/2;base.position.y=-1.56;base.receiveShadow=true;scene.add(base)

const trunks=batch(180,new T.MeshLambertMaterial())
const foliage=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true}),540)
foliage.count=0;scene.add(foliage)
for(let i=0;i<150;i++){
  const a=rnd()*Math.PI*2,r=91+rnd()*10,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(Math.abs(x)<12||Math.abs(z)<8)continue
  obstacles.push({x,z,r:.51,h:3.8})
  put(trunks,x,1.8,z,.34,4,.34,0x544334)
  for(let j=0;j<3;j++)put(foliage,x+rnd()*3-1.5,3.8+rnd()*2,z+rnd()*3-1.5,1.6+rnd(),2,2,[0x485d30,0x6a833a,0x364d25][j])
}
const paving=document.createElement('canvas');paving.width=paving.height=512
const brushP=paving.getContext('2d')
brushP.fillStyle='#867e74';brushP.fillRect(0,0,512,512)
for(let i=0;i<8;i++)for(let j=0;j<4;j++){
  const c=Math.floor(192+rnd()*19)
  brushP.fillStyle='rgb('+c+','+(c-6)+','+(c-13)+')';brushP.fillRect(j*128,i*64,127,63)
}
for(let i=0;i<48000;i++){
  brushP.fillStyle=rnd()>.5?'#382a2026':'#ffffff36';brushP.fillRect(rnd()*512,rnd()*512,2,2)
}
const tiles=new T.CanvasTexture(paving)
tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(.22,.22);tiles.anisotropy=8;tiles.colorSpace=T.SRGBColorSpace
stone.map=tiles;stone.color.set(0xffffff)
const path=new T.Mesh(new T.PlaneGeometry(10,220),stone)
const walkwayUV=path.geometry.attributes.uv
for(let i=0;i<walkwayUV.count;i++)walkwayUV.setXY(i,walkwayUV.getX(i)*10,walkwayUV.getY(i)*220)
path.rotation.x=-Math.PI/2;path.position.y=-.004;path.receiveShadow=true;scene.add(path)
const fixtures=batch(700,new T.MeshStandardMaterial({roughness:.7}))
fixtures.castShadow=fixtures.receiveShadow=trunks.castShadow=foliage.castShadow=true
for(const x of [-4.6,4.6])for(const z of [-98,-84,-70,-56,-42,42,56,70,84,98]){
  obstacles.push({x,z,r:.44,h:4.2})
  for(const dz of [-.7,0,.7])obstacles.push({x,z:z+4+dz,r:.64,h:1.1})
  const iron=0x29343b
  put(fixtures,x,1.87,z,.105,3.74,.105,iron)
  put(fixtures,x,.23,z,.24,.46,.24,iron)
  put(fixtures,x,3.85,z,.34,.49,.34,0xffedc4)
  for(const y of [3.58,4.13])put(fixtures,x,y,z,.48,.08,.48,iron)
  for(const dx of [-.17,.17])for(const dz of [-.17,.17])put(fixtures,x+dx,3.86,z+dz,.032,.5,.032,iron)
  for(const dz of [-.74,.74])put(fixtures,x,.25,z+4+dz,.47,.5,.065,iron)
  for(let i=0;i<4;i++)put(fixtures,x-.24+.16*i,.5,z+4,.146,.07,2,0x87593e)
  for(const dz of [-.74,.74])put(fixtures,x+Math.sign(x)*.25,.78,z+4+dz,.06,.65,.06,iron)
  for(let i=0;i<3;i++)put(fixtures,x+Math.sign(x)*.25,.72+i*.145,z+4,.085,.12,2,0x87593e)
}
const tex=document.createElement('canvas');tex.width=tex.height=128
const ctx=tex.getContext('2d')
ctx.fillStyle='#8495a5';ctx.fillRect(0,0,128,128)
for(let x=0;x<128;x+=8)for(let y=0;y<128;y+=6){
  ctx.fillStyle=rnd()<.07?'#dcd3bd':'#344861';ctx.fillRect(x,y,6,4)
}
const glass=new T.CanvasTexture(tex);glass.colorSpace=T.SRGBColorSpace
const shore=new T.Mesh(new T.RingGeometry(328,645,120),new T.MeshLambertMaterial({color:0x606d67}))
shore.rotation.x=-Math.PI/2;shore.position.y=-1;scene.add(shore)
const city=batch(7000,new T.MeshLambertMaterial({map:glass}))
for(let i=0;i<1150;i++){
  const a=rnd()*6.28,r=340+rnd()*246,x=r*Math.sin(a),z=-r*Math.cos(a)
  const w=7+rnd()*14,h=8+rnd()**3*(40+85*Math.pow(Math.cos(a*2+1.3),12)),n=Math.ceil(h/22)
  const c=[0x8190a3,0xaf998d,0xc8c7c7,0x67778c][i%4]
  for(let j=0;j<n;j++)put(city,x,h*(j+.5)/n-3,z,w,h/n,w,c)
  if(h>60){put(city,x,h,z,w*.65,10,w*.65,c);put(city,x,h+8,z,.8,17,.8,c)}
}
}
