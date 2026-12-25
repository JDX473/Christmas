// Surface nets for the puppy's continuous coat. Each grid cell intersected by
// the zero surface owns one vertex, shared by the quads around its edges.
import {mesh,V,clamp} from './art.js'
const T=THREE
export const oval=(x,y,z,a,b,c)=>(Math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)-1)*Math.min(a,b,c)
export function blend(a,b,r){
 const h=Math.max(0,r-Math.abs(a-b))
 return Math.min(a,b)-h*h/(4*r)
}
const coat=new T.MeshPhongMaterial({vertexColors:true,specular:0x24212b,shininess:8})
// Backlit fibres pick up a warm edge from the same direction as the sky key.
coat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 backlight = mat3(viewMatrix) * normalize(vec3(6.0, 4.0, -6.0));
  float edge = pow(1.0-clamp(abs(normal.z),0.0,1.0),3.0);
  float light = smoothstep(-0.18,0.8,dot(normal,backlight));
  outgoingLight += edge * (vec3(0.055,0.048,0.082) + vec3(0.58,0.31,0.16)*light);
  #include <opaque_fragment>
 `)
}
export function sculpt(parent,min,max,step,field,tint){
 const high=surface(min,max,step,field,tint)
 const low=surface(min,max,step*2.08,field,tint)
 const skin=mesh(parent,low,coat)
 skin.resolution={high,low}
 return skin
}
function surface(min,max,step,field,tint){
 const [nx,ny,nz]=min.map((v,i)=>Math.ceil((max[i]-v)/step)+1)
 const offset=[1,nx,nx*ny],n=nx*ny*nz
 const grid=new Float32Array(n),index=new Uint32Array(n)
 const corners=Array.from({length:8},(_,i)=>(i&1)+((i>>1)&1)*nx+(i>>2)*nx*ny)
 let k=0
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)
  grid[k++]=field(min[0]+x*step,min[1]+y*step,min[2]+z*step)
 const pos=[],col=[],tri=[]
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const i=x+y*nx+z*nx*ny
  let mask=0
  for(let j=0;j<8;j++)if(grid[i+corners[j]]<0)mask|=1<<j
  if(!mask||mask===255)continue
  const q=[0,0,0]
  let count=0
  for(let j=0;j<7;j++)for(let a=0;a<3;a++){
   if(j&(1<<a))continue
   const u=grid[i+corners[j]],v=grid[i+corners[j]+offset[a]]
   if((u<0)===(v<0))continue
   for(let d=0;d<3;d++)q[d]+=(j>>d)&1
   q[a]+=u/(u-v);count++
  }
  const X=min[0]+(x+q[0]/count)*step,Y=min[1]+(y+q[1]/count)*step,Z=min[2]+(z+q[2]/count)*step
  index[i]=pos.length/3
  pos.push(X,Y,Z)
  const c=tint(X,Y,Z)
  col.push(c.r,c.g,c.b)
  for(let a=0;a<3;a++){
   if((grid[i]<0)===(grid[i+offset[a]]<0))continue
   const u=offset[(a+1)%3],v=offset[(a+2)%3]
   const A=index[i],B=index[i-u],C=index[i-u-v],D=index[i-v]
   if(grid[i]<0)tri.push(A,B,C,A,C,D)
   else tri.push(A,D,C,A,C,B)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}

// Tapered tufts follow the skin normals and a comb direction. Keep these
// separate from the solid mesh so distant shots can skip the fine strands.
export function groom(skin,direction,length){
 const {position,normal,color}=(skin.resolution?.high??skin.geometry).attributes
 const pos=[],norm=[],rgb=[]
 let seed=292
 function random(){seed=1664525*seed+1013904223>>>0;return seed/4294967296}
 for(let i=0;i<position.count;i++){
  const p=V().fromBufferAttribute(position,i),n=V().fromBufferAttribute(normal,i)
  const flow=direction(p),amount=flow.length()
  if(amount<.05)continue
  flow.normalize().addScaledVector(n,-flow.dot(n))
  const tangent=V().crossVectors(n,flow).normalize()
  const c=new T.Color().fromBufferAttribute(color,i)
  for(let j=0;j<2;j++){
   const t=amount*length*(.45+.65*random())
   const a=p.clone().addScaledVector(n,-.004).addScaledVector(tangent,(random()-.5)*.024)
   const tip=a.clone().addScaledVector(flow,t).addScaledVector(n,t*.39).addScaledVector(tangent,(random()-.5)*t*.42)
   const width=.004+random()*.005
   const b=a.clone().addScaledVector(tangent,width)
   a.addScaledVector(tangent,-width)
   if(V().crossVectors(b.clone().sub(a),tip.clone().sub(a)).dot(n)<0)pos.push(...b.toArray(),...a.toArray())
   else pos.push(...a.toArray(),...b.toArray())
   pos.push(...tip.toArray())
   const tone=.73+random()*.49
   for(const f of [tone,tone,tone*1.32]){
    norm.push(n.x,n.y,n.z)
    rgb.push(clamp(c.r*f),clamp(c.g*f),clamp(c.b*f))
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data] of Object.entries({position:pos,normal:norm,color:rgb}))
  g.setAttribute(name,new T.Float32BufferAttribute(data,3))
 const hair=mesh(skin,g,coat);hair.castShadow=false
 return hair
}
