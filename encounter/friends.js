import {sculpt,groom,oval,blend} from './sculpt.js'
import {PI,sin,cos,group,mesh,ball,wire,clamp,smooth,glow,shadow,texture,V,lit,lightGold,sun} from './art.js'
const ink=0x29253a,red=0xcc193c
function knit(low){
 return texture(640,128,c=>{
  c.fillStyle=low?'#af1439':'#df193b';c.fillRect(0,0,640,128)
  c.lineCap='round'
  for(let x=0;x<640;x+=10)for(let y=0;y<128;y+=9){
   c.strokeStyle='#ffdbc031';c.lineWidth=2;c.beginPath()
   c.moveTo(x,y);c.lineTo(x+4,y+6);c.lineTo(x+8,y);c.stroke()
  }
  c.strokeStyle='#fff0d8';c.lineWidth=6
  for(let x=70;x<640;x+=180){
   c.save();c.translate(x,64)
   for(let j=0;j<6;j++){
    c.beginPath();c.moveTo(0,0);c.lineTo(0,47)
    c.moveTo(-12,35);c.lineTo(0,24);c.lineTo(12,35);c.stroke()
    c.rotate(PI/3)
   }
   c.restore()
  }
 })
}
function ribbon(root,low,perch){
 const pattern=knit(low)
 const g=new THREE.PlaneGeometry(1,1,24,3)
 const mat=new THREE.MeshPhongMaterial({map:pattern,side:THREE.DoubleSide})
 const scarf=mesh(root,g,mat)
 scarf.frustumCulled=false
 const fringe=Array.from({length:6},()=>ball(root,red,0,0,0,.084,.013,.014,8))
 return t=>{
  const pos=g.attributes.position
  function bend(u,v){
   const wave=sin(u*7-t*4+low*1.6)
   return [.18-u*(low?1.79:2.08),1.224+(.202-low*.364)*u+.15*u*wave+v*.164,
    .42+u*(.16+low*.14)+.086*sin(5*u-t*2)+v*.045]
  }
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,...bend(i%25/24,1-2*Math.floor(i/25)/3))
  // Track a vertex on the top edge so the butterfly moves with the scarf.
  if(perch)perch.position.fromBufferAttribute(pos,11)
  pos.needsUpdate=true;g.computeVertexNormals()
  fringe.forEach((f,i)=>{f.position.set(...bend(1,1-i*.4));f.position.x-=.067;f.rotation.z=waveTilt(t,i)})
 }
}
function waveTilt(t,i){return .28*sin(t*4+i*.2)}
// One continuous skin from shoulder to toes. Both resolutions and the short
// coat use the same joint weights so the outline stays closed during a stride.
function body(torso,slate,fur,detail){
 const legs=[],pelvis=new THREE.Bone()
 torso.add(pelvis)
 for(const x of [-.51,.422])for(const s of [1,-1]){
  const hip=new THREE.Bone()
  hip.position.set(x,.817,s*.234)
  pelvis.add(hip)
  legs.push(hip)
 }
 const skin=sculpt(torso,[-1.06,-.097,-.631],[1,1.725,.631],.028,
  (x,y,z)=>{
   let d=blend(oval(x+.125,y-.837,z,.824,.44,.431),oval(x-.37,y-.986,z,.48,.608,.464),.147)
   if(y>1.16)return d
   const hind=x<-.04,u=x-(hind?-.51:.422),w=Math.abs(z)-.234
   let leg=oval(u-(hind?.032:0),y-.656,w,hind?.283:.192,.37,hind?.217:.184)
   leg=blend(leg,oval(u+(hind?.078:0),y-.367,w,.15,.299,.146),.087)
   leg=blend(leg,oval(u-.031,y-.152,w,.221,.143,.183),.071)
   if(y<.3)for(const j of [-1,0,1]){
    const toe=oval(u-.193+.031*Math.abs(j),y-.106,w-.096*j,.117,.098,.074)
    leg=blend(leg,toe,.019)
   }
   return blend(d,leg,.112)
  },(x,y,z)=>{
   const shoulder=.91+.38*x+.058*cos(x*6)+.045*sin(z*10)
   return fur(slate,(shoulder-y)*4.18)
  })
 const tufts=groom(skin,p=>V(-.85*smooth((p.y-.19)*2),-.76,.07*Math.sign(p.z))
  .multiplyScalar(.48+.6*smooth(p.y*1.6)),.098)
 function weight(g){
  const pos=g.attributes.position,indices=[],weights=[]
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const amount=smooth((.911-y)/.51)
   const front=smooth((x+.264)/.42),near=smooth((z+.13)/.26)
   // Feet are independent below the chest. Blend inward near the centre line.
   const side=near>.5?1:2
   const legWeight=amount*(1-smooth((y-.322)*7)*(1-Math.abs(2*near-1)))
   indices.push(0,side,side+2,0)
   weights.push(1-legWeight,legWeight*(1-front),legWeight*front,0)
  }
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4))
  g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
 }
 torso.updateWorldMatrix(true,true)
 const rig=new THREE.Skeleton([pelvis,...legs])
 function bind(source){
  const object=new THREE.SkinnedMesh(source.geometry,source.material)
  torso.add(object);object.bind(rig,new THREE.Matrix4())
  object.frustumCulled=false
  object.receiveShadow=true
  return object
 }
 for(const g of [skin.resolution.high,skin.resolution.low,tufts.geometry])weight(g)
 const coat=bind(skin)
 coat.resolution=skin.resolution
 detail.push(bind(tufts))
 skin.removeFromParent()
 return {legs,coat}
}
// Fit the eye to the actual cheek surface, including its closed-lid pose.
// Keeping the highlight in the iris texture avoids separate floating spheres.
function puppyEye(head,field,side){
 const map=texture(256,256,c=>{
  function disc(x,y,r,fill){
   c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
  }
  c.fillStyle='#211b32';c.fillRect(0,0,256,256)
  disc(128,137,111,'#fff9ee')
  const x=128+side*13
  const gradient=c.createLinearGradient(x,29,x,231)
  for(const [stop,tone] of [[0,'#0d102e'],[.42,'#19376b'],[.8,'#269ae4'],[1,'#98faff']])
   gradient.addColorStop(stop,tone)
  disc(x,127,108,'#132441')
  disc(x,127,100,gradient)
  for(let j=0;j<80;j++){
   const a=PI*j/40
   c.strokeStyle=j%2?'#daffff59':'#0c3bb13d'
   c.lineWidth=2
   c.beginPath();c.moveTo(x+68*cos(a),127+68*sin(a))
   c.lineTo(x+96*cos(a),127+96*sin(a));c.stroke()
  }
  disc(x+side*6,106,76,'#121329')
  const shine=c.createLinearGradient(0,20,0,122)
  shine.addColorStop(0,'#668de477');shine.addColorStop(1,'#668de400')
  disc(x,93,68,shine)
  disc(x-29,72,29,'#ffffff')
  disc(x+51,145,12,'#effaff')
  disc(x-57,180,7,'#b9f6ff')
 })
 const g=new THREE.BufferGeometry(),open=[],closed=[],uv=[],tri=[]
 function vertex(list,u,v,blink){
  const angle=side*.731-u*.203
  const y=.066+v*(blink?.009:.138)+(blink?.033:.009)*(1-u*u)
  let a=.32,b=.956
  for(let k=0;k<12;k++){
   const r=(a+b)*.5
   if(field(r*cos(angle),y,r*sin(angle))<0)a=r
   else b=r
  }
  const r=b+.003+(blink?.005:.038)*(1-u*u-v*v)
  list.push(r*cos(angle),y,r*sin(angle))
 }
 for(let i=0;i<=10;i++)for(let j=0;j<48;j++){
  const u=i*.1*cos(j*PI/24),v=i*.1*sin(j*PI/24)
  vertex(open,u,v,false);vertex(closed,u,v,true)
  uv.push(.5+.5*u,.5+.5*v)
  const a=i*48+j,b=i*48+(j+1)%48
  if(i<10)tri.push(a,a+48,b+48,a,b+48,b)
 }
 g.setAttribute('position',new THREE.Float32BufferAttribute(open,3))
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 g.morphAttributes.position=[new THREE.Float32BufferAttribute(closed,3)]
 g.setIndex(tri)
 return mesh(head,g,new THREE.MeshBasicMaterial({map}))
}
function puppy(world){
 const root=group(world),torso=group(root),detail=[]
 const shade=shadow(world,0,0,0,2.4,1.32,.74)
 const cream=new THREE.Color(0xfff7e9),slate=new THREE.Color(0x494758),charcoal=new THREE.Color(0x393349)
 const fur=(base,mix)=>base.clone().lerp(cream,smooth(mix))
 const {legs,coat}=body(torso,slate,fur,detail)
 // A gently tapered spiral, with the white of the tip spreading into the curl.
 const tail=group(torso,-.728,.98,0)
 const path=new THREE.CatmullRomCurve3([V(),V(-.31,.227,.02),V(-.442,.629,.067),V(-.254,.93,.065),V(.087,.96,0),V(.282,.767,-.03),V(.25,.58,-.046)])
 const frames=path.computeFrenetFrames(52,false),pos=[],indices=[],colors=[]
 for(let i=0;i<=52;i++){
  const u=i/52,r=(.122+.096*sin(PI*u))*(1-u**6)
  const c=fur(slate,(u-.24)*2.27)
  for(let j=0;j<32;j++){
   const ang=j*PI/16,k=32*i+j,next=32*i+(j+1)%32
   const v=path.getPointAt(u).addScaledVector(frames.normals[i],r*cos(ang)).addScaledVector(frames.binormals[i],r*sin(ang))
   pos.push(...v.toArray());colors.push(c.r,c.g,c.b)
   if(i<52)indices.push(k,next,k+32,next,next+32,k+32)
  }
 }
 const curl=new THREE.BufferGeometry()
 curl.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 curl.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
 curl.setIndex(indices);curl.computeVertexNormals()
 const tuft=mesh(tail,curl,coat.material)
 detail.push(groom(tuft,p=>V(p.y-.59,-p.x-.07,.05).normalize(),.121))
 const head=group(torso,.471,1.77,0)
 const blush=new THREE.Color(0xee938e)
 function skull(x,y,z){
   z=Math.abs(z)
   let h=oval(x+.044,y,z,.698,.661,.672)
   h=blend(h,oval(x-.123,y+.18,z-.286,.459,.39,.41),.172)
   h=blend(h,oval(x-.547,y+.175,z,.392,.229,.319),.138)
   // Taper the muzzle into a small rounded chin.
   h=blend(h,oval(x-.477,y+.29,z,.336,.168,.26),.088)
   const u=clamp((y-.338)/.766)
   const ear=oval(x+.105-.08*u,y-.633,z-.366-.095*u,.246-.129*u,.469,.318-.194*u)
   return blend(h,ear,.083)
 }
 const face=sculpt(head,[-.83,-.72,-.81],[1.052,1.21,.81],.022,skull,(x,y,z)=>{
   z=Math.abs(z)
   const u=clamp((y-.338)/.766)
   const brow=Math.exp(-(((z-.372)/.178)**2))
   const mask=-.222+.36*smooth((x-.08)*2.6)+brow*.237-.159*smooth((.26-z)*5)
   const col=fur(charcoal.clone().lerp(slate,smooth((.58-y)*1.49)),(mask-y)*7*smooth((x+.17)*2.46))
   const cheek=Math.exp(-(((z-.54)/.101)**2+((y+.15)/.088)**2))
   col.lerp(blush,.276*cheek*smooth((x-.21)*5))
   if(y>.42){
    const t=Math.abs(z-.372-.088*u)
    const inner=smooth((x-.012)*14)*smooth((.208-.163*u-t)*35)*smooth((y-.506)*12)
    col.lerp(cream,inner).lerp(blush,inner*smooth((.158-.134*u-t)*27)*smooth((y-.5)*7))
   }
   return col
  })
 detail.push(groom(face,p=>{
  const side=Math.sign(p.z)
  if(p.y>.475)return V(-.28,.886,.087*side)
  const socket=Math.hypot(Math.abs(p.z)-.44,p.y-.066)
  const length=smooth((.636-p.x)*2.62)*smooth((socket-.19)*10)
  return V(-1,-.61,.12*side).multiplyScalar(length)
 },.092))
 const eyes=[],glass=new THREE.MeshPhongMaterial({color:0x151527,specular:0x9291ae,shininess:37})
 for(const s of [-1,1]){
  eyes.push(puppyEye(head,skull,s))
  const smile=[]
  for(let i=0;i<=15;i++){
   const t=i/15,y=-.253-.039*sin(PI*t)+.04*t**4,z=s*.261*t
   let a=.54,b=.95
   for(let j=0;j<10;j++){
    const x=(a+b)/2
    if(skull(x,y,z)<0)a=x
    else b=x
   }
   smile.push([b,y,z])
  }
  wire(head,0x422232,smile,.009,true)
 }
 const noseShape=ball(head,glass,.917,-.067,0,.108,.096,.139,26)
 noseShape.geometry=noseShape.geometry.clone()
 const surface=noseShape.geometry.attributes.position
 for(let i=0;i<surface.count;i++)surface.setZ(i,surface.getZ(i)*(.96+.33*surface.getY(i)))
 noseShape.geometry.computeVertexNormals()
 const nose=group(head,.957,.022,0)
 // Two rolled edges and the same knitted motif as the flowing scarf ends.
 const band=new THREE.MeshPhongMaterial({map:knit(false),specular:0x3e1820})
 band.map.wrapS=THREE.RepeatWrapping;band.map.wrapT=THREE.RepeatWrapping;band.map.repeat.set(2.2,1.89);band.map.offset.y=.555
 for(const [y,r] of [[1.166,.494],[1.305,.505]]){
  const wrap=mesh(torso,new THREE.TorusGeometry(r,.105,16,80),band,.353,y,0)
  wrap.rotation.x=-PI/2;wrap.rotation.y=.088
  wrap.scale.z=1.22
 }
 ball(torso,red,.128,1.221,.478,.192,.161,.143)
 const scarf=group(torso)
 const flutter=[ribbon(torso,1),ribbon(torso,0,scarf)]
 const skins=[]
 torso.traverse(o=>{if(o.resolution)skins.push(o)})
 function closeUp(near){
  for(const skin of skins)skin.geometry=near?skin.resolution.high:skin.resolution.low
  for(const hair of detail)hair.visible=near
 }
 function tread(x,side,yaw){
  const {x:px,y,z}=root.position
  if(z>1)return 0
  const worldX=px+x*cos(yaw)+side*sin(yaw)
  return Math.max(0,Math.min(1,(3.55-Math.abs(worldX))/.88))-y
 }
 function animate(time,steps,sniff,sneeze,yaw,lookBack){
  const run=steps!==null,phase=run?steps*2*PI/1.09:0
  const breathe=.012*sin(time*3)
  head.rotation.z=.105+breathe+.045*sin(time*1.65)+sniff*.25-sneeze*.46
  head.rotation.x=.052*sin(time*1.32)
  head.rotation.y=.069*cos(time*1.43)-.617*lookBack+.464*sniff
  const blink=Math.max(0,1-Math.abs((time+1)%4.2-2)*11)
  for(const eye of eyes)eye.morphTargetInfluences[0]=smooth(Math.max(sneeze,blink))
  const slope=tread(.422,0,yaw)-tread(-.51,0,yaw)
  const pitch=slope*.397
  torso.rotation.z=pitch
  torso.position.y=(run?.044*Math.abs(sin(phase)):breathe)+Math.abs(slope)*.261
  tail.rotation.y=.32*sin(time*(run?10:5.3))
  tail.rotation.z=.11*cos(time*4.4)
  legs.forEach((leg,i)=>{
   const stride=phase+(i===1||i===2?PI:0)
   const x=i<2?-.51:.422
   const rise=tread(x,leg.position.z,yaw)
   leg.rotation.z=(run?.33*sin(stride):0)-pitch*.71
   leg.position.y=.817+(run?.12*Math.max(0,cos(stride)):0)+rise*cos(pitch)-x*sin(pitch)-torso.position.y
  })
  for(const flap of flutter)flap(time)
  root.rotation.y=yaw
  shade.position.copy(root.position);shade.position.y+=.053
  shade.rotation.z=yaw
 }
 return {root,nose,scarf,animate,closeUp}
}
// Preserve the scalloped Bezier edge while giving the membrane a camber.
// Splitting the longest edge keeps the ridges on the same surface as the silk.
function wingPanel(parent,outline,upper,enamel,rim){
 const points=outline.getPoints(14)
 const triangles=THREE.ShapeUtils.triangulateShape(points,[])
 const coords=[],uv=[]
 const depth=(x,y)=>.132*sin(2.72*x)+.085*x*y+(upper?.026:-.036)*x
 function patch(a,b,c){
  const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a)
  const longest=Math.max(ab,bc,ca)
  if(longest>.018){
   if(longest!==ab&&longest===bc)return patch(b,c,a)
   if(longest!==ab)return patch(c,a,b)
   const mid=a.clone().lerp(b,.5)
   patch(a,mid,c);patch(mid,b,c)
   return
  }
  for(const {x,y} of [a,b,c]){
   coords.push(x,y,depth(x,y))
   uv.push(x/1.26,(y+.64)/2.02)
  }
 }
 for(const [a,b,c] of triangles)patch(points[a],points[b],points[c])
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 const normals=[]
 for(let i=0;i<coords.length;i+=3){
  const x=coords[i],y=coords[i+1]
  normals.push(...V(-.359*cos(2.72*x)-.085*y-(upper?.026:-.036),-.085*x,1).normalize().toArray())
 }
 g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
 const silk=mesh(parent,g,enamel)
 silk.renderOrder=upper?2:1
 const loop=outline.getSpacedPoints(96).slice(0,-1).map(v=>V(v.x,v.y,depth(v.x,v.y)))
 mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop,true),104,.0165,7,true),rim)
 return depth
}
function roseSilk(){
 const silk=texture(512,768,c=>{
  const wash=c.createLinearGradient(0,0,270,768)
  for(const [at,tone] of [[0,'#fa446d'],[.22,'#ff80ae'],[.41,'#ffc4de'],[.585,'#ff7ea3'],[.75,'#ffdaab'],[1,'#e9437f']])wash.addColorStop(at,tone)
  c.fillStyle=wash;c.fillRect(0,0,512,768)
  c.save();c.translate(0,509)
  for(let i=0;i<250;i++){
   c.rotate(-.007)
   c.fillStyle=i%5?'#fff9f217':'#fff8f733'
   c.fillRect(0,0,540,1.8)
  }
  c.restore()
  for(const [x,y,r] of [[221,229,122],[385,352,91],[309,545,102],[129,465,174]]){
   const glint=c.createRadialGradient(x,y,0,x,y,r)
   glint.addColorStop(0,'#fff5d5bb');glint.addColorStop(1,'#ffe0dd00')
   c.fillStyle=glint;c.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let i=1;i<510;i++){
   const x=256+252*sin(i*41.1),y=384+374*cos(i*15.4)
   c.fillStyle=i%4?'#fff3edb8':'#fffff7'
   c.beginPath();c.arc(x,y,i%9?1.71:4,0,PI*2);c.fill()
   if(i%13===0){
    c.beginPath();c.moveTo(x-9,y);c.lineTo(x-2,y-2);c.lineTo(x,y-12);c.lineTo(x+2,y-2)
    c.lineTo(x+9,y);c.lineTo(x+2,y+2);c.lineTo(x,y+12);c.lineTo(x-2,y+2);c.fill()
   }
  }
 })
 return new THREE.MeshPhongMaterial({map:silk,transparent:true,opacity:.856,side:THREE.DoubleSide,
  depthWrite:false,specular:0xffe8dc,shininess:17,emissiveMap:silk,emissive:0xffcaaf,emissiveIntensity:.59})
}
function butterfly(world){
 const root=group(world),wings=[],hindwings=[],fan=group(root)
 const enamel=roseSilk()
 const rim=new THREE.MeshPhongMaterial({color:0xffbf69,emissive:0xaa4731,emissiveIntensity:.62,specular:0xffea92})
 for(const side of [-1,1]){
  const wing=group(fan)
  wings.push(wing)
  const upper=new THREE.Shape(),lower=new THREE.Shape()
  upper.moveTo(.02,.02)
  upper.bezierCurveTo(.02,.68,.48,1.45,.92,1.32)
  upper.bezierCurveTo(1.08,1.27,1.05,1.12,1.02,1.03)
  upper.bezierCurveTo(1.2,.99,1.23,.77,1.12,.62)
  upper.bezierCurveTo(1.31,.45,.96,.22,.72,.176)
  upper.quadraticCurveTo(.32,.12,.02,.02)
  lower.moveTo(.017,.043)
  lower.bezierCurveTo(.38,.215,1.14,.32,1.084,-.065)
  lower.quadraticCurveTo(1.06,-.23,.875,-.287)
  lower.quadraticCurveTo(.867,-.52,.624,-.495)
  lower.bezierCurveTo(.46,-.716,.11,-.374,.017,.043)
  const front=group(wing),rear=group(wing)
  const top=wingPanel(front,upper,true,enamel,rim)
  const bottom=wingPanel(rear,lower,false,enamel,rim)
  hindwings.push(rear)
  const veins=[
   [[.03,.04],[.33,.8],[.81,1.21],[.956,1.18],[.91,1.077],[.86,1.14]],
   [[.04,.04],[.382,.67],[.79,.97],[1.02,1.03]],
   [[.03,.04],[.4,.45],[.83,.66],[1.12,.62]],
   [[.03,.04],[.33,.21],[.74,.38],[1.1,.34]],
   [[.04,.04],[.69,.094],[.966,-.029],[.84,-.116],[.87,-.05]],
   [[.03,.04],[.377,-.026],[.68,-.138],[.875,-.287]],
   [[.03,.04],[.3,-.151],[.497,-.305],[.624,-.495]]
  ]
  for(const [i,path] of veins.entries()){
   const points=new THREE.CatmullRomCurve3(path.map(([x,y])=>V(x,y,0))).getPoints(30)
   const panel=i<4?front:rear,height=i<4?top:bottom
   for(const v of points)v.z=height(v.x,v.y)+.004
   const curve=new THREE.CatmullRomCurve3(points)
   mesh(panel,new THREE.TubeGeometry(curve,32,.011,6,false),rim)
   if(i===0||i===4){
    const tip=points.at(-1)
    ball(panel,lightGold,tip.x,tip.y,tip.z,.023)
   }
  }
  wing.scale.x=side
  wire(root,lightGold,[[0,.254,.027],[.034*side,.563,.068],[.198*side,.829,.109],[.316*side,.852,.148],[.347*side,.79,.17],[.294*side,.763,.18]],.011,true)
  ball(root,rim,.296*side,.763,.18,.035)
 }
 const pearl=new THREE.MeshPhongMaterial({color:0xffb474,specular:0xfff6d1,shininess:21})
 ball(root,pearl,0,.046,0,.09,.166,.089)
 for(let i=0;i<5;i++){
  const size=.026+i*.011
  ball(root,i%2?rim:pearl,.038*(1-i/4)**2,-.384+i*.079,.012,size,.064,size)
 }
 ball(root,rim,0,.219,.037,.127)
 for(const s of [-1,1]){
  ball(root,ink,.075*s,.236,.131,.055)
  ball(root,sun,.083*s,.263,.171,.014)
 }
 const feet=V(-.26,-.17,0)
 for(const s of [-1,1]){
  wire(root,rim,[[0,.055,0],[-.181,.018,.067*s],[feet.x,feet.y,.056*s]],.012,true)
  wire(root,rim,[[0,-.027,0],[-.132,-.069,.069*s],[-.188,-.229,.057*s]],.009,true)
 }
 // Convert the contact point from the butterfly's frame to the scene's frame.
 function offset(){return feet.clone().multiply(root.scale).applyQuaternion(root.quaternion)}
 const aura=glow(root,0,.15,-.06,3.44,0xff8597,.58)
 function animate(t,land,yaw,perch){
  root.rotation.order='YXZ'
  root.rotation.y=yaw+(land?.23*(1-perch):-.14)
  root.rotation.z=(land?.57:.24)+sin(t*2)*.064
  const angle=land?.86+.16*sin(t*4):.468+.401*sin(t*9)
  fan.rotation.z=-.8*perch
  wings[0].rotation.y=-angle*(1-perch)-perch*(2.26+.136*cos(5*t))
  wings[1].rotation.y=angle*(1-perch)+perch*(-.12+.26*sin(5*t))
  for(const rear of hindwings){
   rear.rotation.y=.12+.082*sin(t*(land?4:9)-.68)
   rear.rotation.z=-.076+.051*cos(t*(land?4:9))
  }
  aura.material.opacity=.45+.16*sin(t*3)
 }
 return {root,animate,offset}
}
export function friends(world){return {dog:puppy(world),fly:butterfly(world)}}
