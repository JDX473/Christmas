// Distances are measured in walkway tiles. Y points up, Z towards the viewer.
const T=THREE
export const {PI,sin,cos}=Math, V=(...p)=>new T.Vector3(...p)
export const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function add(root,o,x=0,y=0,z=0){
 root.add(o)
 o.position.set(x,y,z)
 return o
}
export const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
const materials=new Map(),geometries=new Map()
export function paint(color,shine=0){
 if(color.isMaterial)return color
 const key=color+':'+shine
 if(!materials.has(key))materials.set(key,new T.MeshPhongMaterial({
  color,specular:shine?0xffe9b4:0x272134,shininess:shine?34:16,
  emissive:shine?0x5c280c:0,emissiveIntensity:.27
 }))
 return materials.get(key)
}
export const cream=0xffeee2,pink=0xe397a5,rose=0xc86780,snow=0xfffaff
export const gold=paint(0xffb943,1),lightGold=paint(0xffd58a,1)
export const lit=color=>new T.MeshBasicMaterial({color})
export const sun=lit(0xffefac)
export function mesh(p,g,m,...xyz){
 const o=add(p,new T.Mesh(g,paint(m)),...xyz)
 o.castShadow=!o.material.transparent
 o.receiveShadow=true
 return o
}
export function geo(key,make){
 if(!geometries.has(key))geometries.set(key,make())
 return geometries.get(key)
}
export function ball(p,m,x,y,z,a,b=a,c=a,n=14){
 const o=mesh(p,geo('ball'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.72))),m,x,y,z)
 o.scale.set(a,b,c)
 return o
}
export function box(p,m,x,y,z,w,h,d){
 const o=mesh(p,geo('cube',()=>new T.BoxGeometry()),m,x,y,z)
 o.scale.set(w,h,d)
 return o
}
export function drum(p,m,x,y,z,top,h,bottom=top,n=28){
 const g=geo(['c',top,h,bottom,n].join(),()=>new T.CylinderGeometry(top,bottom,h,n))
 return mesh(p,g,m,x,y,z)
}
export function ring(p,m,x,y,z,r,t,n=48){
 const g=geo(['r',r,t,n].join(),()=>new T.TorusGeometry(r,t,7,n))
 return mesh(p,g,m,x,y,z)
}
export function wire(p,m,xyz,r,curved=false){
 const line=new T.CatmullRomCurve3(xyz.map(v=>V(...v)))
 return mesh(p,new T.TubeGeometry(line,curved?Math.max(18,xyz.length*3):xyz.length-1,r,6,false),m)
}
export function solid(p,shape,m,x,y,z,d,bevel=.025){
 const g=new T.ExtrudeGeometry(shape,{depth:d,curveSegments:d===.52?64:10,bevelEnabled:!!bevel,
  bevelSegments:2,bevelThickness:bevel,bevelSize:bevel})
 return mesh(p,g,m,x,y,z-d/2)
}
export function tile(p,m,x,y,z,w,h,d,r=.075){
 const a=w/2,b=d/2,s=new T.Shape()
 s.moveTo(-a+r,-b)
 s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
 s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
 s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
 s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
 const o=solid(p,s,m,x,y,z,h,Math.min(.022,h*.16))
 o.rotation.x=-PI/2
 // Extrusion starts at local z=0. After the turn its depth runs up the Y axis.
 o.position.set(x,y-h/2,z)
 return o
}
const rays=[lit(0xfff3b6),lit(0xf5a52c)]
export function star(p,x,y,z,r,count=4){
 const o=group(p,x,y,z)
 for(let i=0;i<count*2;i++){
  const a=i*PI/count,b=a+PI/count
  const one=i%2?.3:1,two=i%2?1:.3
  const pos=[0,0,.25,one*sin(a),one*cos(a),0,two*sin(b),two*cos(b),0]
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const m=rays[i%2?0:1]
  m.side=T.DoubleSide
  mesh(o,g,m)
 }
 o.scale.setScalar(r)
 return o
}
export function texture(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return t
}
const haloMap=texture(128,128,c=>{
 const grad=c.createRadialGradient(64,64,0,64,64,64)
 for(const [v,a] of [[0,1],[.13,.77],[.35,.34],[.65,.11],[1,0]])grad.addColorStop(v,'rgba(255,255,255,'+a+')')
 c.fillStyle=grad;c.fillRect(0,0,128,128)
})
export function glow(p,x,y,z,size,color=0xffbf54,strength=.62){
 const s=add(p,new T.Sprite(new T.SpriteMaterial({map:haloMap,color,opacity:strength,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false})),x,y,z)
 s.scale.setScalar(size)
 return s
}
export function shadow(p,x,y,z,w,d,opacity=.48){
 const m=new T.MeshBasicMaterial({map:haloMap,color:0x652244,transparent:true,opacity,depthWrite:false})
 const o=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z)
 o.rotation.x=-PI/2
 return o
}
// Pack repeated snow caps, needles, columns and garlands into shared draw calls.
export function batch(root){
 const sets=new Map()
 root.updateMatrixWorld(true)
 const inv=root.matrixWorld.clone().invert()
 root.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  const key=o.geometry.id+'-'+o.material.id
  if(!sets.has(key))sets.set(key,[])
  sets.get(key).push(o)
 })
 for(const nodes of sets.values()){
  if(nodes.length<3)continue
  const inst=new T.InstancedMesh(nodes[0].geometry,nodes[0].material,nodes.length)
  inst.castShadow=inst.receiveShadow=true
  nodes.forEach((o,i)=>{
   inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld))
   o.removeFromParent()
  })
  root.add(inst)
 }
 // Bake the remaining static mouldings into one indexed mesh per material.
 // Keep translucent pieces separate so Three can sort the edges of the ice.
 const shared=new Map()
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.vertexColors)return
  if(!shared.has(o.material))shared.set(o.material,[])
  shared.get(o.material).push(o)
 })
 for(const [material,nodes] of shared){
  if(nodes.length<2)continue
  const vertices=[],indices=[],normals=[],uv=[]
  for(const node of nodes){
   const geo=node.geometry,attrs=geo.attributes,base=vertices.length/3
   const matrix=inv.clone().multiply(node.matrixWorld)
   const normalMatrix=new T.Matrix3().getNormalMatrix(matrix)
   const v=V()
   for(let i=0;i<attrs.position.count;i++){
    v.fromBufferAttribute(attrs.position,i).applyMatrix4(matrix)
    vertices.push(v.x,v.y,v.z)
    if(attrs.normal)v.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(normalMatrix)
    else v.set(0,0,1)
    normals.push(v.x,v.y,v.z)
    uv.push(attrs.uv?.getX(i)||0,attrs.uv?.getY(i)||0)
   }
   const count=geo.index?geo.index.count:attrs.position.count
   for(let i=0;i<count;i++)indices.push(base+(geo.index?geo.index.getX(i):i))
   node.removeFromParent()
  }
  const combined=new T.BufferGeometry()
  combined.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  combined.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  combined.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  combined.setIndex(indices)
  mesh(root,combined,material)
 }
}
