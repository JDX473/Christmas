import {V,PI,cos,sin,group,drum,ball,box,ring,wire,tile,star,glow,lit,mesh,
 gold,lightGold,cream,snow,sun,batch,texture} from './art.js'
import {frost,windowLight,crystal,archSpan,pine} from './castle.js'

export const midnight=0x354485,lapis=0x6674ad,clay=0xd66e58,peach=0xf6ad86
export const warm=lit(0xffe4a0)
export function stairs(p,x,y,z,X,Y,Z,n,width,m){
 const line=group(p,x,y,z),run=Math.hypot(X-x,Z-z)
 line.rotation.y=Math.atan2(z-Z,X-x)
 const step=run/n,h=(Y-y)/n
 for(let i=0;i<n;i++){
  const g=group(line,(i+.5)*step,h*(i+.5),0)
  box(g,m,0,-.417,0,step+.012,.695,width)
  box(g,cream,0,-.054,0,step+.017,.121,width+.052)
  box(g,gold,0,-.117,0,step+.021,.035,width+.048)
 }
}
export function post(g,x,y,z,h,m,r=.21){
 drum(g,m,x,y+h*.5,z,r,h,r,8)
 for(const height of [0,h]){
  drum(g,gold,x,y+height,z,r*1.15,.096,undefined,8)
  drum(g,cream,x,y+height+.105,z,r*1.23,.127,undefined,8)
 }
}
export function pier(p,x,y,z,m,h=3.6){
 const g=group(p,x,y,z)
 for(const [r,at,height,b,c] of [[1.25,-h/2,h,1.18,m],[1.38,-.32,.25,1.36,cream],[1.42,-.5,.1,1.4,gold],[1.48,-.12,.23,1.48,snow],[1.25,-h,.11,1.25,gold],[1.21,-h-.57,1.03,.14,m]]){
  drum(g,c,0,at,0,r,height,b,8).rotation.y=PI/8
 }
 windowLight(group(g,0,-2.47,1.14),.5,1.19)
 crystal(g,0,-h-1,0,.87,.22)
 ring(g,lightGold,0,.017,0,1.04,.038).rotation.x=PI/2
 for(const side of [-1,1])frost(g,side*.98,.02,.8,.47)
 return g
}
export function archway(p,x,y,z,w,h,m,d=1.25){
 const g=group(p,x,y,z)
 archSpan(g,0,-h,0,w,h,d,m)
 box(g,gold,0,-.165,0,w,.073,d+.04)
 box(g,cream,0,-.068,0,w+.03,.136,d+.095)
 return g
}
export function trail(p,x,y,z,X,Y,Z,mat,r=.044){
 const mid=V(x+X,y+Y,z+Z).multiplyScalar(.5)
 const a=V(X-x,Y-y,Z-z),length=a.length()
 const o=drum(p,mat,mid.x,mid.y,mid.z,r,length,r,8)
 o.quaternion.setFromUnitVectors(V(0,1,0),a.normalize())
 return o
}
export function garland(parent,x,y,z,w){
 const g=group(parent,x,y,z)
 for(let i=-15;i<=15;i++){
  const f=i/15,k=.25*Math.cos(PI*f*2),u=f*w*.5
  ball(g,i%2?0x20584d:0x176762,u,k,0,.148,.15,.12,8)
  if(i%2===0)ball(g,i%4?sun:0xc82942,u,k,.1,.078,undefined,undefined,8)
 }
 for(const s of [-1,1])ball(g,0xe12c4b,.16*s,.25,.19,.21,.148,.09).rotation.z=s*.35
 ball(g,gold,0,.24,.25,.096)
}
export function skyPoints(parent,night){
 let seed=253
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pos=[],col=[]
 function add(x,y,z,r,g,b){
  pos.push(x,y,z);col.push(r,g,b)
 }
 for(let i=0;i<(night?3200:550);i++){
  const a=rnd()**4
  add((rnd()-.5)*89,(rnd()-.5)*72,-6-rnd()*5,.12+.85*a,.14+.78*a,.3+.7*a)
 }
 if(night)for(const side of [-1,1])for(let i=0;i<3700;i++){
  const y=(rnd()-.5)*55,noise=(rnd()+rnd()+rnd()-1.5)
  const x=side*14+y*.67+noise*3.4+Math.cos(y*.38)*.64
  const c=.128+.36*rnd()**3
  add(x,y,-7,c*.73,c,1.85*c)
 }
 const geo=new THREE.BufferGeometry()
 geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3))
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({vertexColors:true,size:night?1.58:1.5,
  transparent:true,opacity:night?.64:.48,depthWrite:false,fog:false,blending:night?THREE.NormalBlending:THREE.AdditiveBlending}))
 parent.add(pts)
 return pts
}
export function hearth(p){
 const cabin=group(p,4,0,2.24)
 // Warm planks, a gable with a snow saddle, lit windows and a wreath.
 function gable(g,w,h,d){
  box(g,0x9f3f36,0,h*.5,0,w,h,d)
  for(let i=1;i<13;i++)box(g,0xcb5e3c,-w*.5+i*w/13,h*.5,d*.5,.042,h,.045)
  const shape=new THREE.Shape()
  shape.moveTo(-w/2,0);shape.lineTo(0,w*.402);shape.lineTo(w/2,0)
  mesh(g,new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}),0x90342f,0,h,-d/2)
  for(const s of [-1,1]){
   const side=group(g,s*w/4,h+w*.2,0)
   side.rotation.z=-s*.679
   tile(side,0x93283b,0,0,0,w*.66+.39,.217,d+.6)
   tile(side,snow,0,.15,0,w*.66+.42,.22,d+.66,.145)
   for(let i=-3;i<=3;i++)ball(side,snow,i*w*.105,.149,d*.5+.286,.235,.103,.102)
  }
 }
 gable(cabin,3.28,2.37,2.25)
 const wing=group(cabin,2.09,0,0)
 gable(wing,1.61,1.67,1.84)
 windowLight(group(wing,0,.29,.933),.518,.995)
 box(cabin,0x722b32,0,.81,1.164,1.056,1.62,.109)
 box(cabin,warm,0,.802,1.225,.81,1.46,.077)
 for(const x of [-1.02,1.02])windowLight(group(cabin,x,.62,1.15),.464,1.011)
 for(let j=0;j<18;j++){
  const a=2*PI*j/18
  ball(cabin,j%2?0x13635a:0x145044,.407*cos(a),2.36+.407*sin(a),1.21,.128,.127,.103,9)
  if(j%3===0)ball(cabin,sun,.412*cos(a),2.36+.412*sin(a),1.315,.052)
 }
 for(const s of [-1,1])ball(cabin,0xe83348,.15*s,1.982,1.355,.17,.105,.098)
 ball(cabin,gold,0,1.989,1.41,.077)
 windowLight(group(cabin,0,2.147,1.137),.26,.437)
 box(cabin,0xbd6149,.848,3.032,-.37,.53,1.48,.5)
 box(cabin,snow,.848,3.811,-.37,.665,.156,.605)
 for(let i=0;i<6;i++)box(cabin,0x863835,.852,2.78+i*.147,-.109,.54,.02,.012)
 const halo=glow(cabin,0,.88,1.34,3.11,0xff9628,.63)
 pine(p,1.44,0,2.19,1.19)
 pine(p,6.93,0,1.99,.829)
 for(let i=0;i<13;i++){
  const a=i*2.39,r=1.01-i*.056
  ball(p,sun,1.44+r*cos(a),.68+.17*i,2.19+r*sin(a),.056)
 }
 star(p,1.44,3.61,2.17,.272)
 for(const x of [2.08,5.91,6.52])frost(p,x,.02,3.26,.76)
 const smoke=[],map=texture(96,96,c=>{
  const f=c.createRadialGradient(48,48,0,48,48,48)
  f.addColorStop(0,'#ffefe8');f.addColorStop(.49,'#ffefe896');f.addColorStop(1,'#ffefe800')
  c.fillStyle=f;c.fillRect(0,0,96,96)
 })
 for(let i=0;i<7;i++){
  const puff=new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false}))
  p.add(puff);smoke.push(puff)
 }
 return {halo,smoke}
}
