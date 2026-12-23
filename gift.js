// The parcel uses the tree's renderer, but has its own lighting and depth buffer pass.
const gift=(()=>{
 const stage3D=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,50)
 cam.position.z=10
 function group(parent){
  const g=new THREE.Group()
  parent.add(g)
  return g
 }
 const tilt=group(stage3D),parcel=group(tilt),lid=group(parcel),bow=group(parcel)
 tilt.rotation.x=.235
 lid.position.y=.17
 bow.position.set(-.107,-.412,1.18)
 bow.rotation.z=-.084
 const V=THREE.Vector3
 const velvet=canvasMap(1024,640,c=>{
  const ivory=c.createLinearGradient(0,0,0,640)
  ivory.addColorStop(0,'#ce9a9d');ivory.addColorStop(.16,'#fff8f0')
  ivory.addColorStop(.74,'#fff1eb');ivory.addColorStop(1,'#efc6c4')
  c.fillStyle=ivory;c.fillRect(0,0,1024,640)
  for(let i=0;i<145000;i++){
   c.fillStyle=i%2?'#fffafa51':'#ae57751c'
   c.fillRect(Math.random()*1024,Math.random()*640,1.6,1.4)
  }
  for(let row=0;row<4;row++)for(let j=0;j<6;j++){
   c.save()
   c.translate(62+170*j+row%2*56,75+row*155)
   c.rotate(row%2 ? .42 : -.42)
   c.fillStyle='#e784a9be'
   for(const [x,y,r] of [[0,10,17],[-23,-6,6],[-9,-19,7],[9,-19,7],[23,-6,6]]){
    c.beginPath();c.ellipse(x,y,r,r*.86,0,0,Math.PI*2);c.fill()
   }
   c.restore()
  }
  for(let i=0;i<145;i++){
   c.fillStyle='#ce8e45';c.font=(6+Math.random()*19)+'px Georgia'
   c.fillText('✦',Math.random()*1024,Math.random()*640)
  }
 })
 velvet.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy())
 const cloth=new THREE.MeshPhongMaterial({map:velvet,color:0xe2edff,specular:0x422135,shininess:32})
 const lidFabric=canvasMap(1024,176,c=>{
  const blush=c.createLinearGradient(0,0,0,176)
  blush.addColorStop(0,'#ec80a5');blush.addColorStop(.42,'#ffb1ce');blush.addColorStop(1,'#d75c88')
  c.fillStyle=blush;c.fillRect(0,0,1024,176)
  for(let x=0;x<1024;x+=64){
   c.fillStyle='#fff1e8'
   c.beginPath();c.arc(x+32,26,32,0,Math.PI);c.fill()
   c.fillStyle='#d9789a'
   c.beginPath();c.arc(x+32,43,5,0,Math.PI*2);c.fill()
   c.fillStyle='#ffebc2';c.font='32px Georgia';c.fillText('✦',x+17,120)
  }
 })
 const blush=new THREE.MeshPhongMaterial({map:lidFabric,color:0xe0e6ff,specular:0x4b1727,shininess:32})
 const top=new THREE.MeshPhongMaterial({color:0xe888ab,shininess:30})
 const trim=new THREE.MeshPhongMaterial({color:0xfbc071,specular:0xffeed2,shininess:28})
 const lamp=new THREE.MeshBasicMaterial({color:0xffe1a0})
 const core=new THREE.MeshBasicMaterial({color:0xffeba8})
 const ambient=new THREE.HemisphereLight(0xffedd6,0xd3a3ae,1.45)
 stage3D.add(ambient)
 function light(color,strength,x,y,z){
  const l=new THREE.DirectionalLight(color,strength)
  l.position.set(x,y,z)
  stage3D.add(l)
 }
 light(0xffeedb,2.45,-4,6,4)
 light(0xffcd93,3.6,2,2,-3)
 light(0xffd1a3,1.2,2,0,4)
 function add(parent,geometry,material,x=0,y=0,z=0){
  const m=new THREE.Mesh(geometry,material)
  m.position.set(x,y,z)
  parent.add(m)
  return m
 }
 // Bevel each edge with a narrow rounded band while preserving the UV layout.
 function box(parent,mat,w,h,d,x,y,z,edge=0){
  const n=edge?12:1,geo=new THREE.BoxGeometry(w,h,d,n,n,n)
  if(edge){
   const p=geo.attributes.position,normal=geo.attributes.normal
   const corner=new V(w/2-edge,h/2-edge,d/2-edge),lo=corner.clone().negate()
   const point=new V(),base=new V()
   for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i)
    base.copy(point).clamp(lo,corner)
    point.sub(base).normalize()
    normal.setXYZ(i,point.x,point.y,point.z)
    base.addScaledVector(point,edge)
    p.setXYZ(i,base.x,base.y,base.z)
   }
  }
  return add(parent,geo,mat,x,y,z)
 }
 const side=2.08
 for(const s of [-1,1]){
  box(parcel,cloth,side,1.32,.06,0,-.50,s*1.01,.018)
  box(parcel,cloth,.06,1.32,1.98,s*1.01,-.50,0,.018)
 }
 box(parcel,trim,2.083,.013,2.083,0,-1.105,0)
 box(parcel,lamp,2.07,.019,2.07,0,.162,0)
 const mouth=box(parcel,core,2.01,.01,2.01,0,.173,0)
 const projected=new V()
 box(lid,[blush,blush,top,top,blush,blush],2.195,.362,2.195,0,.181,0,.026)
 for(const h of [.039,.315])box(lid,trim,2.198,.012,2.198,0,h,0)
 // Folded satin strips. The normals follow the cloth through each curl of the bow.
 const silk=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  vertexShader:`
   varying vec2 st;
   varying vec3 n,eye;
   void main(){
    st=uv;
    vec4 mv=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    eye=-mv.xyz;
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 n,eye;
   void main(){
    vec3 normal=normalize(n)*(gl_FrontFacing?1.:-1.);
    vec3 r=reflect(-normalize(eye),normal);
    float f=dot(normal,normalize(vec3(-.45,1.,.66)));
    float edge=abs(st.x-.5)*2.;
    float sheen=.5+.5*cos(7.*r.x+3.*r.y-2.*r.z);
    float a=.27+.36*f+.37*sheen+.13*sin(st.x*8.)+.045*cos(st.x*24.);
    vec3 col=mix(vec3(.55,.065,.22),vec3(1.,.68,.81),clamp(a,0.,1.));
    col+=vec3(.45,.44,.38)*(pow(sheen,12.)*.53+pow(max(0.,f),14.)*.65);
    float thread=(edge-.92)*56.;
    col=mix(col,vec3(1.,.85,.55),exp(-thread*thread))+.016*sin(st.x*375.);
    gl_FragColor=vec4(col,1.);
   }`
 })
 const moving=[]
 function strip(parent,path,width,axis,fold,kind=0,side=1){
  const center=new THREE.CatmullRomCurve3(path.map(p=>new V(...p)))
  const rows=64,cols=14,geo=new THREE.PlaneGeometry(1,1,cols,rows)
  const p=geo.attributes.position
  for(let i=0;i<=rows;i++){
   const t=i/rows,c=center.getPoint(t),tangent=center.getTangent(t)
   const across=axis(t).clone()
   across.addScaledVector(tangent,-across.dot(tangent)).normalize()
   const up=new V().crossVectors(across,tangent)
   for(let j=0;j<=cols;j++){
    const u=2*j/cols-1
    const v=c.clone().addScaledVector(across,width(t)*u*.5)
    v.addScaledVector(up,fold*(u*u+.18*Math.sin(6*u+4*t)))
    if(kind===2)v.addScaledVector(tangent,-.14*(1-Math.abs(u))*t**12)
    p.setXYZ(i*(cols+1)+j,v.x,v.y,v.z)
   }
  }
  geo.computeVertexNormals()
  const m=add(parent,geo,silk)
  if(kind)moving.push({m,side,kind,original:p.array.slice(),cols,rows})
  return m
 }
 const across=()=>new V(1,0,0)
 for(let i=0;i<4;i++){
  const band=group(parcel),cap=group(lid)
  band.rotation.y=cap.rotation.y=i*Math.PI/2
  strip(band,[[0,-1.16,1.052],[0,-.49,1.055],[0,.15,1.052]],()=>.322,across,.008)
  strip(cap,[[0,.006,1.108],[0,.295,1.112],[0,.366,1.073],[0,.376,.92],[0,.376,0]],()=>.33,across,.006)
 }
 for(const s of [-1,1]){
  const arch=s===1?.55:.59
  strip(bow,[[0,.115,0],[s*.31,.34,-.026],[s*.70,arch,-.055],[s*.913,.49,-.01],
   [s*.947,.28,.052],[s*.72,.135,.109],[s*.33,.089,.09],[0,.112,0]],
   t=>.175+.34*Math.sin(Math.PI*t)**.7,
   t=>new V(.24*s*Math.sin(2*Math.PI*t),-.57-.21*Math.sin(t*6.),1),s*.041,1,s)
  const path=[[0,.09,.035],[.19*s,-.1,.087],[.31*s,-.43,.126],[.51*s,-.67,.069],[.65*s,s>0?-.88:-.99,.185]]
  strip(bow,path,t=>.23+.12*t,t=>new V(1,.41*s,.32*Math.sin(t*7)),.029,2,s)
 }
 const knot=box(bow,silk,.328,.303,.419,0,.155,.045,.074)
 knot.rotation.z=-.1
 function canvasMap(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'))
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  return map
 }
 // A little ivory card tied to the lid, offset from the central ribbon.
 const paper=canvasMap(512,328,c=>{
  c.fillStyle='#fff8f0';c.fillRect(0,0,512,328)
  c.strokeStyle='#bb883c';c.lineWidth=4;c.strokeRect(15,15,482,298)
  c.fillStyle='#82302a';c.font='italic 74px Georgia';c.textAlign='center'
  c.fillText('To',256,126)
  c.font='bold 118px "KaiTi","STKaiti",serif';c.fillText('宝宝',256,262)
 })
 const tag=group(lid)
 tag.position.set(.817,-.178,1.166);tag.rotation.z=-.235
 add(tag,new THREE.PlaneGeometry(.556,.357),new THREE.MeshBasicMaterial({map:paper}))
 const cord=new THREE.CatmullRomCurve3([[.035,.395,.12],[.55,.39,.46],[.816,.377,1.06],[.842,.335,1.135],[.856,-.023,1.176]].map(p=>new V(...p)))
 add(lid,new THREE.TubeGeometry(cord,46,.008,6,false),trim)
 add(tag,new THREE.TorusGeometry(.018,.007,6,20),trim,0,.16,.012)
 // A cherry-red bow pin moves with the handwritten tag when the lid lifts.
 const pin=group(tag)
 pin.position.set(0,.208,.043)
 const cherry=new THREE.MeshPhongMaterial({color:0xd70837,specular:0xff8caa,shininess:36})
 for(const sign of [-1,1]){
  const wing=new THREE.Shape()
  wing.moveTo(0,0)
  wing.bezierCurveTo(.085,.083,.147,.098,.142,.001)
  wing.bezierCurveTo(.14,-.089,.088,-.063,0,0)
  const loop=add(pin,new THREE.ExtrudeGeometry(wing,{depth:.022,bevelSize:.012,bevelThickness:.018,bevelSegments:4}),cherry)
  loop.scale.x=sign
 }
 add(pin,new THREE.SphereGeometry(.045,18,14),cherry,0,0,.026)
 const soft=canvasMap(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.33,.65],[.73,.12],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const posePlush=createPlush(parcel,soft)
 function sprite(parent,x,y,z,w,h,color,opacity=1,additive=true){
  const m=new THREE.Sprite(new THREE.SpriteMaterial({
   color,map:soft,opacity,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending
  }))
  m.position.set(x,y,z);m.scale.set(w,h,1);parent.add(m)
  return m
 }
 const contact=canvasMap(256,256,c=>{
  c.fillStyle='#15050d'
  for(const blur of [30,12,3]){
   c.filter='blur('+blur+'px)'
   c.fillRect(45,45,166,166)
  }
 })
 const ground=add(parcel,new THREE.PlaneGeometry(3.25,3.25),
  new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.88}),0,-1.164,0)
 ground.rotation.x=-Math.PI/2
 const shadow=sprite(stage3D,0,-1.21,-2,4.75,1.15,0x180b1c,.84,false)
 sprite(parcel,0,-1.19,-1.6,3.43,.93,0x18081b,.87,false)
 const seam=sprite(parcel,0,.166,1.12,3.32,.137,0xff9a27)
 const flare=sprite(parcel,0,.166,1.14,1.32,.66,0xffad36)
 const openingGlow=sprite(parcel,0,.19,1.27,3.52,1.18,0xffc452,0)
 const flash=sprite(stage3D,0,0,2,1,1,0xffd786,0)
 const jewel=sprite(bow,0,.15,.29,.55,.55,0xffb128)
 sprite(bow,0,.15,.31,.039,.44,0xfff8c9)
 sprite(bow,0,.15,.31,.39,.041,0xfff8c9)
 const sparks=new THREE.BufferGeometry()
 const seeds=new Float32Array(1100*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 sparks.setAttribute('position',new THREE.BufferAttribute(seeds,3))
 const fx={t:{value:0},size:{value:new THREE.Vector2()},px:{value:1},fade:{value:1}}
 const glitter=new THREE.Points(sparks,new THREE.ShaderMaterial({
  uniforms:fx,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
  vertexShader:`
   uniform float t,px,fade;
   uniform vec2 size;
   varying vec4 color;
   void main(){
    vec3 s=position;
    float a=s.x*6.283,blink=.62+.38*sin(t*2.7+a*40.);
    float bright=pow(s.z,9.);
    vec3 p;
    float w;
    if(s.y<.44){
     p=vec3((s.x-.5)*size.x+.06*sin(t+s.y*451.),(fract(s.y/.44-t*(.012+s.z*.028))-.5)*size.y,s.z*5.-2.);
     color=vec4(.76,.87,1.,(.25+bright*.44)*blink);
     w=2.+bright*6.;
    }else{
     float u=fract(t*.098+s.x*9.);
     float b=a*2.+u*3.7;
     p=vec3((1.43+.66*s.z)*cos(b),u*2.84-1.28+.22*sin(a*19.),1.7*sin(b));
     color=vec4(1.,.65,.28,(.49+bright)*sin(3.14159*u)*blink);
     w=2.25+bright*5.3;
    }
    color.a*=fade;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=w*px;
   }`,
  fragmentShader:`
   varying vec4 color;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(color.rgb,color.a*exp(-4.*dot(p,p)));
   }`
 }))
 glitter.frustumCulled=false
 stage3D.add(glitter)
 const button=$('#start'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
 let opening=null,pointer=null,pull=0,preview=0,direction=1,lastPull=-1
 const smooth=THREE.MathUtils.smoothstep
 function unwrap(){
  if(opening!==null||stage!=='waiting')return
  opening=performance.now()
  pointer=null
  setStage('unwrapping')
  $('#invitation').inert=true
 }
 button.addEventListener('click',unwrap)
 button.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  pointer={id:e.pointerId,x:e.clientX}
  button.setPointerCapture(e.pointerId)
 }
 button.onpointermove=e=>{
  if(pointer?.id!==e.pointerId)return
  const dx=e.clientX-pointer.x
  direction=dx<0?-1:1
  pull=Math.min(1,Math.abs(dx)/Math.min(innerWidth*.24,innerHeight*.19))
  if(pull===1)unwrap()
 }
 button.onpointercancel=()=>{pointer=null;pull=0}
 button.onpointerup=e=>{
  if(pointer?.id===e.pointerId)unwrap()
 }
 function untie(amount){
  if(amount===lastPull)return
  lastPull=amount
  for(const {m,side,kind,original,cols,rows} of moving){
   const p=m.geometry.attributes.position
   const reach=amount*(side===direction?1.22:.9)
   for(let i=0;i<p.count;i++){
    const t=Math.floor(i/(cols+1))/rows
    const f=kind===1?Math.sin(Math.PI*t):t
    const x=original[i*3],y=original[i*3+1],z=original[i*3+2]
    p.setXYZ(i,x+side*reach*f*(kind===1 ? .43 : 1.44),y*(1-reach*.63)+Math.sin(f*4)*reach*.11,z*(1-reach*.44))
   }
   p.needsUpdate=true
   m.geometry.computeVertexNormals()
  }
  knot.scale.setScalar(1-.58*amount)
 }
 function reset(){
  opening=pointer=null;preview=pull=0;direction=1
 }
 function seconds(now){
  return opening===null?0:Math.max(0,now-opening)/(reduce.matches?235:1000)
 }
 function draw(now,dt){
  const motion=!reduce.matches,t=motion?now*.001:0
  const age=seconds(now)
  if(age>=2.24)return false
  const height=Math.max(6.32,3.94*innerHeight/innerWidth)
  const width=height*innerWidth/innerHeight
  cam.left=-width*.5;cam.right=width*.5;cam.top=height*.5;cam.bottom=-height*.5
  cam.position.y=.326+(height-6.32)*.156
  cam.updateProjectionMatrix()
  const lift=smooth(age,.48,1.52),fade=smooth(age,1.46,2.2)
  preview+=(pull-preview)*(1-Math.exp(-dt*15))
  const release=preview*.53+(1-preview*.53)*smooth(age,0,.72)
  untie(release)
  bow.scale.setScalar(.67*(1-.999*smooth(age,.5,.92)))
  bow.visible=age<.92
  posePlush(t,age,preview,direction)
  parcel.rotation.y=-.335+.035*Math.sin(t*.68)+preview*.047*direction
  parcel.rotation.z=.037*release*Math.sin(24*age)*(1-lift)
  parcel.scale.setScalar(1-.999*fade)
  // The base contracts into the outgoing sparks, the lid keeps flying away.
  lid.position.y=(.17+.065*preview+lift*height*.54)/parcel.scale.y
  lid.position.x=lift*2.21/parcel.scale.x
  lid.scale.setScalar(1-.999*smooth(age,1.08,1.52))
  lid.rotation.z=-lift*.56
  lid.rotation.x=-lift*.48
  tag.rotation.z=-.235+.04*Math.sin(t*1.76)-preview*.29*direction
  const pulse=.58+.22*Math.sin(2.36*t)
  jewel.material.opacity=pulse
  flare.material.opacity=.18*pulse+preview*.32
  seam.material.opacity=pulse*.6+release*.58
  shadow.material.opacity=.84*(1-fade)
  openingGlow.material.opacity=smooth(age,.56,.95)*.64
  const glow=smooth(age,.53,1.38)*(1-smooth(age,1.65,2.24))
  flash.material.opacity=glow*.39
  flash.position.y=.025+cam.position.y*smooth(age,.6,2.)
  flash.scale.set(1.5+glow*6.,.18+glow*5.,1)
  fx.t.value=t;fx.fade.value=1-smooth(age,.78,1.6)
  fx.px.value=R.getPixelRatio()
  fx.size.value.set(width,height*1.3)
  R.render(stage3D,cam)
  projected.setFromMatrixPosition(mouth.matrixWorld).project(cam)
  uniforms.mouth.value.set(projected.x*cam.right/height,.5+.5*projected.y)
  return true
 }
 return {draw,reset,ready:now=>seconds(now)>=.78}
})()
