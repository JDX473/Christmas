import {PI,sin,cos,group,drum,ring,ball,box,solid,tile,star,glow,batch,
 gold,cream,lightGold,sun,snow} from './art.js'
import {orrery} from './orrery.js'
import {stairs,post,pier,archway,garland,trail,midnight,lapis,warm} from './landscape.js'
import {windowLight,crystal,frost} from './castle.js'

function moonDial(p){
 const arm=group(p,0,-1.28,-3.84)
 arm.rotation.x=-.43
 for(const [r,w,m] of [[9.51,.133,gold],[9.74,.029,lightGold],[9.34,.036,lightGold],[10.79,.013,gold]]){
  ring(arm,m,0,0,0,r,w,146)
 }
 for(let i=0;i<60;i++){
  const a=i*PI/30,major=i%5===0
  box(arm,lightGold,9.46*sin(a),9.46*cos(a),.146,major?.072:.034,major?.29:.139,.042).rotation.z=-a
  if(major)ball(arm,lightGold,10.79*sin(a),10.79*cos(a),0,.077)
 }
 for(const a of [0,PI/2,-PI/2]){
  star(arm,9.53*sin(a),9.53*cos(a),.2,.816,8)
  glow(arm,9.53*sin(a),9.53*cos(a),.25,2.419)
 }
 const crescent=new THREE.Shape()
 crescent.moveTo(.36,1.14)
 crescent.bezierCurveTo(-1.792,.98,-1.48,-1.613,.36,-1.035)
 crescent.quadraticCurveTo(.825,-.9,1.013,-.398)
 crescent.bezierCurveTo(.146,-1.001,-.768,.28,.36,1.14)
 const chain=group(arm,-2.59,9.21,.168)
 trail(chain,0,0,0,0,-1.13,0,lightGold,.024)
 ball(chain,gold,0,-1.13,0,.11)
 const moon=group(chain,-.247,-2.24,0)
 solid(moon,crescent,gold,0,0,0,.16,.06)
 solid(moon,crescent,warm,0,0,.131,.081,.011)
 glow(moon,0,0,.29,4.47,0xffb63b,.81)
 for(const s of [-1,1]){
  const orbit=group(arm)
  orbit.rotation.z=s*.433
  orbit.scale.y=.56
  ring(orbit,gold,0,0,-.642,11.66,.014,114)
  for(const t of [.3,1.1,2.76,3.71,4.68,5.38])ball(orbit,lightGold,11.66*cos(t),11.66*sin(t),-.643,.098,.18,.095)
 }
}
function lanternTree(p){
 const fir=group(p,2.969,5.194,-3.58)
 drum(fir,gold,0,.29,0,.082,.744)
 for(let j=0;j<164;j++){
  const f=j/164,a=f*8.397*PI,r=(1-f)*1.33+.055
  ball(fir,j%4?sun:lightGold,r*sin(a),.49+f*2.66,r*cos(a),j%5?.041:.075,undefined,undefined,7)
 }
 for(let j=0;j<158;j++){
  const f=Math.sqrt((j*137%157)/157),r=.98*f*(.7+.29*cos(j*3.7))
  ball(fir,j%2?warm:gold,r*cos(j*2.4),.49+(1-f)*2.72,r*sin(j*2.4),.042,undefined,undefined,6)
 }
 star(fir,0,3.35,0,.42,6)
 glow(fir,0,3.35,.25,1.6)
 glow(fir,0,1.394,0,4.05,0xffac29,.6)
 return fir
}
export function observatory(root){
 const still=group(root)
 moonDial(still)
 for(const s of [-1,1]){
  pier(still,s*7.21,0,3,midnight)
  tile(still,midnight,s*5.9,-.275,3,2.77,.455,1.49)
  tile(still,cream,s*5.9,-.067,3,2.79,.123,1.52)
  for(let i=0;i<3;i++)ball(still,gold,s*(4.76+.42*i),.056,3,.067)
  stairs(still,s*7.21,-.1,4.068,s*3.08,-2.83,7.11,11,1.272,midnight)
  stairs(still,s*3.08,-2.83,7.11,0,-2.85,7.67,4,1.265,lapis)
  archway(still,s*1.58,-2.92,7.39,3.17,1.62,midnight,1.06).rotation.y=s*.174
  for(const x of [7.12,8.11]){
   const top=(x===7.12?4.68:3.12)-(s>0?.79:0)
   box(still,midnight,s*x,top*.5-1.31,-1.43,1.07,top+2.62,1.3)
   windowLight(group(still,s*x,top-2.09,-.76),.382,1.128)
   box(still,lightGold,s*x,top,-1.43,1.192,.136,1.452)
   drum(still,lapis,s*x,top+.746,-1.43,.036,1.46,.8,8)
   drum(still,gold,s*x,top+.147,-1.43,.815,.094,.872,8)
   ball(still,lightGold,s*x,top+1.523,-1.43,.112)
   glow(still,s*x,top+1.523,-1.43,.89)
   frost(still,s*x,top+.157,-1.43,1.008)
  }
 }
 // Two flights disappear behind the star, joining the sanctuary in the distance.
 stairs(still,-7.17,.02,1.942,-5.89,2.39,-2.056,9,1.43,midnight)
 stairs(still,-5.89,2.39,-2.056,.62,5.19,-3.58,14,1.396,lapis)
 stairs(still,7.19,-.04,1.82,5.46,5.16,-3.08,17,1.32,midnight)
 archway(still,3.003,5.155,-3.58,4.99,4.527,lapis,2.798)
 for(const x of [.664,5.39]){
  post(still,x,-.99,-3.12,5.93,midnight,.266)
  crystal(still,x,-1.01,-3.12,1.77,.343)
  post(still,x,5.18,-4.582,.81,lapis)
 }
 tile(still,snow,3.026,5.156,-3.58,5.08,.092,2.888)
 garland(still,3.07,4.715,-2.099,3.64)
 lanternTree(still)
 const treeGlow=glow(root,2.95,6.2,-2.55,4.07,0xffc360,.1)
 const tip=group(still,0,-3.16,7.57)
 drum(tip,midnight,0,-.728,0,.823,1.41,.36,8)
 drum(tip,gold,0,-1.5,0,.48,.159,.44)
 crystal(tip,0,-1.695,0,1.83,.481)
 star(tip,0,-.65,.612,.405)
 for(let i=-4;i<=4;i++){
  if(!i)continue
  const x=i*.68,y=-2.98,z=7.74-Math.abs(x)*.116,h=1.96-.29*Math.abs(i)
  trail(still,x,y,z,x,y-h,z,lightGold,.017)
  ball(still,gold,x,y-h,z,.09)
  crystal(still,x,y-h-.05,z,.43+.2*(i%2===0),.119)
 }
 const chart=orrery(root)
 const span=group(root,0,0,3)
 for(let j=-5;j<=5;j++){
  const x=j*.825
  tile(span,lapis,x,-.199,0,.797,.283,1.427)
  tile(span,0xaecffb,x,-.043,0,.81,.07,1.43)
  star(span,x,.023,0,.123).rotation.x=-PI/2
 }
 for(const z of [-.715,.715])box(span,warm,0,-.034,z,9.126,.079,.049)
 batch(span);batch(still)
 return {handles:chart.handles,update(t,angles,flow,progress,selected,opening,walk){
  chart.update(t,angles,flow,progress,selected,opening,walk)
  span.visible=progress>0
  span.scale.x=Math.max(.001,progress)
  treeGlow.material.opacity=flow.complete?.779+.185*sin(t*4):.115
 }}
}
