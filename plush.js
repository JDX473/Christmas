// Local origin is the seat on the lid. The feet, head and arms have their own pivots.
function createPlush(parent,soft){
 const V=THREE.Vector3
 function place(root,object,x=0,y=0,z=0){
  root.add(object)
  object.position.set(x,y,z)
  return object
 }
 const toy=place(parent,new THREE.Group())
 const head=place(toy,new THREE.Group(),0,.89,.025)
 const limbs=[],bounce={value:0}
 function fabric(color){
  const mat=new THREE.MeshPhongMaterial({color,specular:0x180d17,shininess:9,vertexColors:true})
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 fiberPos;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nfiberPos=position;')
   shader.uniforms.boxGlow=bounce
   shader.fragmentShader='varying vec3 fiberPos; uniform float boxGlow;\n'+shader.fragmentShader.replace(
    '#include <opaque_fragment>',`
     vec3 yarn=fract(floor(fiberPos*234.)*vec3(.1031,.1030,.0973));
     yarn+=dot(yarn,yarn.yzx+33.33);
     float tuft=fract((yarn.x+yarn.y)*yarn.z);
     float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
     outgoingLight*=.91+.18*tuft;
     outgoingLight+=edge*(.10+.16*tuft)*vec3(1.,.78,.61);
     outgoingLight+=boxGlow*max(0.,.22-normal.y)*vec3(1.,.48,.13);
     #include <opaque_fragment>
    `)
  }
  return mat
 }
 const cream=fabric(0xdceaff),shirt=fabric(0xffb4d6),pink=fabric(0xe42075),red=fabric(0xd20331)
 const ebony=new THREE.MeshPhongMaterial({color:0x120b1a,specular:0x26192c,shininess:65})
 const gold=new THREE.MeshPhongMaterial({color:0xffc536,specular:0xffcb62,shininess:40})
 const glint=new THREE.MeshBasicMaterial({color:0xfff5e7})
 const thread=new THREE.MeshPhongMaterial({color:0x351726})
 function puff(root,mat,x,y,z,rx,ry,rz,shape=null){
  const geo=new THREE.SphereGeometry(1,shape?96:32,shape?64:22)
  const p=geo.attributes.position
  if(shape){
   const v=new V()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    shape(v)
    p.setXYZ(i,v.x,v.y,v.z)
   }
   geo.computeVertexNormals()
  }
  geo.scale(rx,ry,rz)
  return place(root,new THREE.Mesh(geo,mat),x,y,z)
 }
 // Round the join between the cheeks and the two tapered ears, with no visible seams.
 function faceDistance(x,y,z){
  const a=Math.abs(x)
  const cheek=(a*(1+.08*y))**2.45+Math.abs(y)**2.45+Math.abs(z)**2.45
  const face=cheek**(1/2.45)-1
  const ear=Math.hypot((a-.69-.32*(y-.75))*(1+.94*Math.max(0,y-.67)),
   (y-.756)*.78,(z+.035)*1.05)-.33
  return Math.min(face,ear)-Math.max(0,.135-Math.abs(face-ear))**2/.54
 }
 puff(head,cream,0,0,0,.635,.486,.402,v=>{
  let lo=.8,hi=1.65
  for(let i=0;i<14;i++){
   const t=(lo+hi)/2
   if(faceDistance(t*v.x,t*v.y,t*v.z)>0)hi=t
   else lo=t
  }
  v.multiplyScalar(lo)
 })
 function cheekZ(x,y){
  return .402*(1-Math.abs(x/.635*(1+.08*y/.486))**2.45-Math.abs(y/.486)**2.45)**(1/2.45)
 }
 for(const s of [-1,1]){
  const x=s*.341,z=cheekZ(x,-.111)
  puff(head,ebony,x,-.111,z,.055,.079,.034).rotation.y=s*.28
  puff(head,glint,x-.012,-.085,z+.031,.011,.013,.007)
  for(let j=-1;j<=1;j++){
   const path=[0,.33,.66,1].map(t=>{
    const u=.51+.155*t-.033*(j<0?1:0)
    const y=-.151+j*(.117+.052*t)+.012*t*t
    const z=cheekZ(Math.min(u,j<0?.542:.58),y)+.01
    return new V(s*u,y,z-.045*t*t)
   })
   const curve=new THREE.CatmullRomCurve3(path)
   place(head,new THREE.Mesh(new THREE.TubeGeometry(curve,16,.007,6),thread))
  }
 }
 puff(head,gold,0,-.21,cheekZ(0,-.21),.071,.051,.04)
 const bow=place(head,new THREE.Group(),.32,.381,.273)
 bow.rotation.set(-.29,.24,-.47)
 for(const s of [-1,1]){
  puff(bow,red,s*.185,0,0,.192,.182,.113,v=>{
   v.y*=1+s*v.x*.45
   v.z*=1-.28*Math.exp(-v.y*v.y*34)*(1-s*v.x)
  })
 }
 puff(bow,red,0,0,.069,.121,.124,.115)
 puff(toy,shirt,0,.406,0,.368,.292,.286)
 puff(toy,pink,0,.218,0,.386,.268,.308)
 for(const s of [-1,1]){
  puff(toy,pink,s*.207,.394,.214,.075,.19,.058).rotation.z=-s*.19
  puff(toy,gold,s*.199,.367,.272,.039,.039,.022)
  const arm=place(toy,new THREE.Group(),s*.295,.39,0)
  puff(arm,shirt,s*.103,-.052,.025,.17,.112,.119).rotation.z=-s*.48
  puff(arm,cream,s*.233,-.129,.055,.121,.11,.115)
  const leg=place(toy,new THREE.Group(),s*.203,.148,.149)
  puff(leg,pink,0,-.044,.136,.167,.147,.213)
  puff(leg,cream,0,-.109,.351,.196,.223,.181).rotation.x=-.29
  limbs.push({arm,leg,s})
 }
 // Bake soft occlusion under the bow, chin and between the paws in the seated pose.
 toy.updateMatrixWorld(true)
 toy.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.material.vertexColors)return
  const p=mesh.geometry.attributes.position,colors=new Float32Array(3*p.count)
  const point=new V()
  for(let i=0;i<p.count;i++){
   const {x,y,z}=point.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
   let shade=0
   if(mesh.parent===head){
    const d=Math.hypot(x-.32,y-1.27,z-.30)
    shade=.57*(1-THREE.MathUtils.smoothstep(d,.19,.41))
   }else if(mesh.parent!==bow){
    const chin=Math.hypot(x*.68,y-.95,z)
    shade=.63*(1-THREE.MathUtils.smoothstep(chin,.49,.72))
    if(z>.32)shade+=.38*(1-THREE.MathUtils.smoothstep(Math.abs(x),0,.11))
   }
   colors.set([1-shade*.83,1-shade,1-shade*.86],3*i)
  }
  mesh.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
 })
 function shade(w,h,x,y,z){
  const material=new THREE.MeshBasicMaterial({
   map:soft,color:0x55142c,transparent:true,depthWrite:false
  })
  return place(parent,new THREE.Mesh(new THREE.PlaneGeometry(w,h),material),x,y,z)
 }
 const seat=shade(1.55,.94,.24,.562,.678)
 seat.rotation.x=-Math.PI/2
 const feet=shade(1.34,.62,.285,.384,1.127)
 const smooth=THREE.MathUtils.smoothstep
 // Leave a short trail of gold dust along the jump, converging on the last glint.
 const trail=new THREE.BufferGeometry(),seeds=new Float32Array(480*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=Math.random()
 const xyz=new THREE.BufferAttribute(new Float32Array(seeds.length),3)
 trail.setAttribute('position',xyz)
 const dust=place(parent,new THREE.Points(trail,new THREE.PointsMaterial({
  color:0xffc17a,map:soft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
  sizeAttenuation:false
 })))
 dust.frustumCulled=false
 const spark=place(parent,new THREE.Sprite(new THREE.SpriteMaterial({
  color:0xffcd86,map:soft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false
 })))
 function jumpPosition(v,u,preview){
  return v.set(.235-1.79*u,.54+.065*preview+2.14*u+.55*Math.sin(u*Math.PI),.872+.47*u)
 }
 const pos=new V()
 function glitter(age,preview){
  spark.visible=dust.visible=age>.4&&age<1.52
  if(!dust.visible)return
  const fade=smooth(age,.4,.79)*(1-smooth(age,1.04,1.52))
  dust.material.opacity=.79*fade
  dust.material.size=5*R.getPixelRatio()
  for(let i=0;i<seeds.length;i+=3){
   const delay=seeds[i],theta=seeds[i+1]*Math.PI*2
   const u=smooth(age-.39*delay,.27,1.21)
   jumpPosition(pos,u,preview)
   const radius=(.06+.54*delay+.53*smooth(age,1.03,1.52))*Math.sqrt(seeds[i+2])
   xyz.setXYZ(i/3,pos.x+radius*Math.cos(theta),pos.y+radius*Math.sin(theta)-.23*delay,pos.z+.14)
  }
  xyz.needsUpdate=true
  spark.position.copy(toy.position)
  spark.position.y+=.49*toy.scale.y
  spark.position.z+=.55
  spark.material.opacity=1.24*smooth(age,.85,1.09)*(1-smooth(age,1.09,1.48))
  spark.scale.setScalar(.96)
 }
 return function pose(t,age,preview,direction){
  const jump=smooth(age,.27,1.21),squash=Math.sin(Math.PI*smooth(age,.05,.36))
  const shrink=smooth(age,.62,1.21)
  toy.visible=jump<1
  bounce.value=.028+.13*preview+.34*Math.sin(Math.PI*smooth(age,.18,.99))
  jumpPosition(toy.position,jump,preview)
  toy.rotation.set(0,.215+.044*Math.sin(.92*t)-.45*jump,.28*jump)
  toy.scale.setScalar(1-.999*shrink)
  toy.scale.y*=1-.08*squash
  glitter(age,preview)
  head.rotation.set(-.135+.025*Math.sin(1.62*t)+.11*squash,.093,.076+.037*Math.sin(1.25*t)-.154*preview*direction)
  for(const {arm,leg,s} of limbs){
   leg.rotation.x=.094*Math.sin(2.3*t+s*1.2)-.37*jump
   arm.rotation.z=s*(.042*Math.sin(1.62*t)+.22*preview+1.08*Math.sin(Math.PI*jump))
  }
  seat.position.y=.562+.065*preview
  feet.position.y=.384+.065*preview
  seat.material.opacity=.84*(1-smooth(jump,0,.13))
  feet.material.opacity=.52*(1-smooth(jump,0,.09))
 }
}
