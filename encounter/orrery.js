import {V,PI,cos,sin,group,mesh,ball,ring,glow,wire,lit,batch,texture,star,smooth,gold,lightGold} from './art.js'
import {centers,patterns,step,gates,projected,wrap,radius as R} from './puzzles.js'

const ink=lit(0x161c49),pale=lit(0xffdf98),white=lit(0xfff6cf),ice=lit(0xace1ff)
const polar=(a,r,z)=>[r*cos(a*step),r*sin(a*step),z]

// The etched backplates are behind all three rotors, so no star near a
// crossing disappears under the edge of another dial.
function enamel(){
 const map=texture(512,512,c=>{
  c.translate(256,256)
  const wash=c.createRadialGradient(0,0,0,0,0,256)
  for(const [at,color] of [[0,'#5454a1'],[.31,'#303673'],[.73,'#1b265a'],[1,'#0f1843']])wash.addColorStop(at,color)
  c.fillStyle=wash;c.fillRect(-256,-256,512,512)
  for(let i=0;i<96;i++){
   c.rotate(PI/48)
   c.fillStyle=i%8?'#ffe6ab96':'#ffe5a8'
   c.fillRect(-1.26,-245,2.52,i%8?8:21)
   const r=55+(i*113)%154
   c.fillStyle='#d5e7ff99'
   c.fillRect(-1,r,i%3?2:3,i%3?2:3)
  }
  c.lineWidth=1.4;c.strokeStyle='#a5abff5c'
  for(const r of [73,155,216,248]){
   c.beginPath();c.arc(0,0,r,0,PI*2);c.stroke()
  }
  for(let i=0;i<6;i++){
   c.rotate(PI/6)
   c.beginPath();c.ellipse(0,0,152,52,0,0,2*PI);c.stroke()
  }
 })
 return new THREE.MeshBasicMaterial({map})
}
function constellation(rotor,[a,b]){
 const g=group(rotor),shine=lit(0xbddcff),gap=(b-a+12)%12
 const stretch=gap===6?.83:gap===4?1.08:1.37
 const points=[polar(a,R,.14),polar(a+.39,1.61,.14),
  polar(a+gap/2,stretch,.14),polar(a+gap-.39,1.61,.14),polar(b,R,.14)]
 const curve=new THREE.CurvePath()
 for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(V(...points[i-1]),V(...points[i])))
 wire(g,ink,points.map(([x,y])=>[x,y,.067]),.088)
 wire(g,shine,points,.046)
 for(let j=1;j<4;j++)ball(g,shine,...points[j],j===2?.113:.077)
 for(const k of [a,b]){
  const jewel=group(g,...polar(k,R,.168))
  ball(jewel,ink,0,0,0,.259,.259,.074)
  ring(jewel,shine,0,0,.049,.223,.026,24)
  star(jewel,0,0,.082,.202)
 }
 batch(g)
 const light=glow(rotor,0,0,0,1.23,0xffc34b,.94)
 return (active,reverse,t)=>{
  shine.color.set(active?0xffde78:0xbddcff)
  light.visible=active
  if(active){
   curve.getPoint(reverse?1-t:t,light.position)
   light.position.z+=.28
  }
 }
}
function dial(chart,back,i){
 const [x,y,z]=centers[i]
 mesh(chart,new THREE.CircleGeometry(R,96),back,x,y,.54+i*.018)
 const rotor=group(chart,x,y,z),trim=group(rotor)
 ring(trim,ink,0,0,-.085,R,.089,96)
 ring(trim,gold,0,0,0,R,.044,96)
 ring(trim,pale,0,0,.046,R-.089,.012,96)
 for(let j=0;j<12;j++){
  ball(trim,lightGold,...polar(j,R,.049),.066)
  ball(trim,pale,...polar(j+.5,R-.163,.047),.033)
 }
 ball(trim,ink,0,0,.037,.51,.51,.127)
 ring(trim,gold,0,0,.137,.492,.045)
 ring(trim,pale,0,0,.146,.385,.015)
 star(trim,0,0,.2,.354,4+i)
 // A small swept arrow on the spindle shows the direction of a tap.
 const arrow=mesh(trim,new THREE.TorusGeometry(.611,.022,6,30,1.43*PI),pale,0,0,.138)
 arrow.rotation.z=.47
 const tip=mesh(trim,new THREE.ConeGeometry(.083,.191,5),pale,...polar(.87,.61,.138))
 tip.rotation.z=.46+PI
 batch(trim)
 const wires=patterns[i].map(p=>constellation(rotor,p))
 const halo=glow(rotor,0,0,.436,1.69,0xffc05d)
 return (angle,litWire,t,selected)=>{
  rotor.rotation.z=angle*step
  halo.material.opacity=selected?.86:litWire?.46:.129
  wires.forEach((w,j)=>w(litWire?.wire===j,litWire?.reverse,t))
 }
}
// At each intersection show the two input stars side by side, even if
// one would otherwise be completely hidden behind the nearer ring.
function halfStar(parent,side){
 const s=new THREE.Shape()
 s.moveTo(0,.31)
 s.lineTo(.076*side,.078);s.lineTo(.31*side,0)
 s.lineTo(.076*side,-.078);s.lineTo(0,-.31)
 s.closePath()
 return mesh(parent,new THREE.ShapeGeometry(s),ice,.012*side,0,.17)
}
function hasStar(i,slot,angles){
 return patterns[i].some(pair=>pair.includes(wrap(slot-angles[i])))
}
function keepsake(root){
 const g=group(root,0,2.7,3.2)
 g.rotation.x=-.43
 const points=[]
 for(let j=0;j<96;j++){
  const a=j*PI/48
  const x=16*sin(a)**3,y=13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)
  points.push([x*.153,y*.136+.32,0])
 }
 for(const [i,p] of points.entries()){
  ball(g,pale,...p,i%4?.032:.058,undefined,undefined,7)
  if(i%12===0)star(g,...p,.202)
 }
 batch(g)
 const spark=star(g,0,.02,0,.58,8)
 batch(spark)
 glow(g,0,0,.13,3.91,0xffba4f,.78)
 g.traverse(o=>o.castShadow=false)
 return (t,progress,walk)=>{
  const k=smooth((progress-.29)*1.43)*(1-smooth(walk*3))
  g.visible=k>0
  g.scale.setScalar(Math.max(.001,k))
  spark.scale.setScalar(.54+.098*sin(t*3))
  g.position.y=3.15+.116*sin(t*2)+walk*4
 }
}
export function orrery(root){
 const chart=group(root,0,1.78,3),back=enamel()
 chart.rotation.x=-.43
 const wheels=centers.map((_,i)=>dial(chart,back,i))
 const heart=keepsake(root)
 const sockets=[]
 function socket(i,slot,end=false){
  const [x,y]=projected(i,slot)
  const g=group(chart,x,y,4.32)
  const bezel=group(g)
  ball(bezel,ink,0,0,0,.421,.421,.102)
  ring(bezel,end?lightGold:pale,0,0,.076,.374,.027,32)
  for(let j=0;j<4;j++)ball(bezel,pale,...polar(j*3,.381,.094),.044)
  batch(bezel)
  const left=halfStar(g,-1),right=halfStar(g,1)
  const halo=glow(g,0,0,.22,1.63,0xffce61)
  sockets.push({i,slot,left,right,halo})
 }
 socket(0,6,true);socket(2,0,true)
 gates.forEach((gate,i)=>gate.forEach((_,slot)=>socket(i,slot)))
 chart.traverse(o=>o.castShadow=false)
 chart.updateMatrixWorld(true)
 const handles=centers.map(p=>V(...p).applyMatrix4(chart.matrixWorld))
 return {handles,update(t,angles,flow,progress,selected,opening,walk){
  const rise=smooth(progress)
  chart.rotation.y=-.48*opening+.58*rise
  chart.position.y=1.78+rise*4.08
  chart.scale.setScalar(Math.max(.001,1-rise))
  chart.visible=progress<1
  const pulse=(t*.618)%1
  wheels.forEach((draw,i)=>draw(angles[i],flow.path[i],pulse,selected===i))
  sockets.forEach(({i,slot,left,right,halo})=>{
   const source=i===0&&slot===6
   const active=source||flow.path[i]?.outlet===slot
   left.visible=source||hasStar(i,slot,angles)
   right.visible=i===2||hasStar(source?0:i+1,source?slot:gates[i].get(slot),angles)
   const joined=left.visible&&right.visible
   left.material=right.material=active?white:ice
   halo.material.color.set(active?0xffce61:0x67beff)
   halo.material.opacity=(active||joined)?(joined?.63:.32)+.16*sin(4.3*t):.03
  })
  heart(t,progress,walk)
 }}
}
