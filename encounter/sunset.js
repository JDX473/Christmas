import {group,PI,sin,cos,drum,ball,ring,box,star,glow,wire,tile,lit,batch,
 cream,gold,sun,snow,lightGold,texture,mesh} from './art.js'
import {stairs,pier,archway,garland,peach,clay,hearth,post,warm} from './landscape.js'
import {frost,pine,windowLight,crystal} from './castle.js'
import {corners,waypoints} from './puzzles.js'

const thread=lit(0xd72c50),flame=lit(0xffdd6a)
function ribbon(p,path){
 wire(p,0x9f1d41,path,.078,true)
 wire(p,thread,path.map(([x,y,z])=>[x,y+.04,z+.02]),.051,true)
}
function bow(p,x,y,z,r){
 const g=group(p,x,y,z)
 g.scale.setScalar(r)
 for(const s of [-1,1]){
  ribbon(g,[[0,0,0],[s*.53,.36,0],[s*.81,.24,.08],[s*.66,-.128,.246],[0,0,.08]])
  ribbon(g,[[0,0,0],[s*.31,-.28,.05],[s*.32,-.676,.17],[s*.589,-1,.07]])
  drum(g,gold,s*.589,-1,.07,.061,.255,.19)
  ball(g,sun,s*.589,-1.153,.07,.067)
 }
 ball(g,0xc32843,0,0,.17,.193)
}
function hinge(parent,x,z){
 const base=group(parent,x,0,z)
 const axle=group(base)
 drum(base,0xb95740,0,-3.217,0,.593,5.351,.348,8)
 for(const y of [-.77,-1.03,-5.29]){
  drum(base,gold,0,y,0,.776,.149,.775,12)
  drum(base,cream,0,y-.18,0,.669,.197,.606,12)
 }
 drum(base,peach,0,-.566,0,.973,.418,.592,16)
 drum(base,gold,0,-.376,0,.962,.086,undefined,24)
 const litPath=group(axle)
 for(const angle of [0,-PI/2]){
  const arm=group(axle)
  arm.rotation.y=angle
  tile(arm,clay,-1.341,-.273,0,2.19,.484,1.497)
  tile(arm,gold,-1.341,-.089,0,2.193,.078,1.505)
  tile(arm,cream,-1.341,-.037,0,2.197,.087,1.507)
  box(arm,thread,-1.541,.033,0,1.87,.039,.137)
  const shine=group(litPath)
  shine.rotation.y=angle
  box(shine,flame,-1.541,.076,0,1.87,.033,.055)
  for(const side of [-1,1])ball(arm,gold,-2.244,.068,side*.509,.063)
 }
 drum(axle,clay,0,-.196,0,.862,.413,.892,24)
 drum(axle,gold,0,.065,0,.818,.162,undefined,40)
 drum(axle,0xa33e3c,0,.166,0,.704,.077,undefined,40)
 ring(axle,lightGold,0,.21,0,.668,.024).rotation.x=PI/2
 const plate=group(axle,0,.233,0)
 plate.rotation.x=-PI/2
 const arc=mesh(plate,new THREE.TorusGeometry(.415,.046,8,32,PI*1.45),sun)
 arc.rotation.z=-.318-PI*1.45
 drum(plate,sun,.413,-.123,0,.006,.23,.13,3).rotation.z=-.3
 star(plate,0,0,.051,.165)
 const aura=glow(base,0,.377,0,2.421)
 const lamp=ball(base,flame,0,-.972,.694,.12)
 axle.traverse(o=>o.castShadow=false)
 crystal(base,0,-5.919,0,.963,.356)
 return {axle,litPath,aura,lamp}
}
function viaduct(still){
 // The red cord descends beneath the elevated switchbacks and climbs to the house.
 for(const [x,z,w,h,a] of [[-5.17,16,6.071,3.4,0],[1.037,10,6.053,3.8,0],[-2,13,6.03,4.21,PI/2],[4,7.02,6.03,4.01,PI/2]]){
  archway(still,x,-1.713,z,w,h,clay,1.042).rotation.y=a
 }
 const cord=[[-8.8,-2.79,16],[-7.68,-3.02,17.471],[-4.49,-4.28,17.218],[-2.09,-4.19,17.11],
   [-1.154,-3.994,16.64],[-1.1,-3.571,10.99],[.66,-4.25,10.858],[4.03,-3.4,10.99],[4.96,-2.895,9.561],
   [4.897,-2.22,6.88],[5.21,-1.669,5.259],[6.12,-1.443,4.573],[7.297,-.696,4.45]]
 ribbon(still,cord)
 bow(still,-2.03,-4.21,17.18,1.16)
 bow(still,4,-3.411,11.04,.832)
 bow(still,-7.57,-3.054,17.435,.763)
 for(const [x,y,z] of [[-.03,-4.119,10.974],[2.25,-4.227,10.859],[-5.39,-4.1,17.251]]){
  star(still,x,y,z,.224,5);glow(still,x,y,z,1.38)
 }
 // A second flight high up in the sunset, bending around the far arcade.
 for(const [x,y,z,w,h] of [[-5.36,1.5,6.05,4.39,6.749],[-1.068,1.5,6.05,4.29,6.745]]){
  archway(still,x,y,z,w,h,peach)
 }
 stairs(still,-7.5,.01,14.8,-7.5,1.6,6.05,15,1.28,clay)
 stairs(still,-7.54,1.58,6.05,-3.71,2.384,6.05,8,1.28,clay)
 stairs(still,-3.71,2.384,6.05,1.209,1.59,6.05,11,1.28,clay)
 stairs(still,1.209,1.59,6.05,1.209,0,3.55,6,1.28,clay)
 tile(still,cream,-3.71,2.327,6.05,.897,.134,1.421)
 pine(still,-7.83,1.588,6.02,.726)
 pine(still,-3.71,2.394,5.814,.515)
 for(let j=0;j<10;j++){
  const x=-7.2+j*.883
  frost(still,x,1.512,6.671,.791)
  if(j%2)crystal(still,x,1.439,6.692,.649,.13)
 }
 for(const x of [-7.52,-3.71]){
  post(still,x,-5.69,6.05,7.401,clay,.314)
  frost(still,x,1.581,6.488,.597)
 }
 for(const x of [-7.51,-3.71,1.044])windowLight(group(still,x,-1.22,6.692),.268,.89)
 // Narrow glacial stream flowing over a cut in the front arch.
 const waterfall=new THREE.MeshPhysicalMaterial({color:0x97d8ff,transparent:true,opacity:.65,roughness:.34})
 for(let j=0;j<8;j++){
  box(still,waterfall,-3.83+j*.091,-5.44,16.577+.082*sin(j*3),.112,7.423,.132)
 }
 frost(still,-3.452,-1.727,16.506,.785)
}
function sunsetDisk(p){
 const map=texture(256,256,c=>{
  const f=c.createLinearGradient(0,0,0,251)
  f.addColorStop(0,'#fffde2');f.addColorStop(.54,'#ffdd92');f.addColorStop(1,'#ffc3a400')
  c.fillStyle=f;c.beginPath();c.arc(128,128,126,0,2*PI);c.fill()
 })
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map,depthWrite:false,fog:false}))
 s.position.set(-11.24,-1.376,-2.2);s.scale.setScalar(4.828)
 p.add(s)
 glow(p,-11.24,-1.376,-2.18,12,0xff9d3d,.771)
}
export function sunset(root){
 const still=group(root)
 sunsetDisk(still)
 viaduct(still)
 pier(still,-7.7,0,16,clay,3.039)
 archway(still,4.219,-.018,2.409,6.582,6.091,peach,3.733)
 tile(still,snow,4.219,-.021,2.409,6.662,.085,3.833)
 garland(still,5.941,-.59,4.331,2.39)
 const {halo,smoke}=hearth(still)
 smoke.forEach(o=>root.attach(o))
 pine(still,-8.576,0,15.182,.667)
 for(const [j,[x,z]] of waypoints.slice(1).entries()){
  const [u,v]=waypoints[j],angle=Math.atan2(v-z,x-u)
  const length=Math.hypot(x-u,z-v)
  const d1=j===0?0:2.49,d2=j===3?length:length-2.49
  const g=group(still,u,0,v)
  g.rotation.y=angle
  const mid=(d1+d2)/2
  tile(g,peach,mid,-.898,0,d2-d1,1.69,1.406)
  tile(g,cream,mid,-.056,0,d2-d1,.11,1.446)
  box(g,thread,mid,.04,0,d2-d1,.033,.129)
  for(const t of [d1+.068,d2-.068]){
   box(g,gold,t,.054,0,.067,.086,1.457)
   ball(g,sun,t,.112,0,.094)
  }
 }
 for(const x of [3.5,4.5])ball(still,gold,x,.083,4.184,.072)
 const joints=corners.map(([x,z])=>hinge(root,x,z))
 const light=glow(root,4,.29,4.14,2.54,0xffcd4d)
 const frostfall=[]
 for(let i=0;i<13;i++)frostfall.push(box(root,warm,-3.831+i%8*.085,0,16.719,.022,.316,.021))
 batch(still)
 return {update(t,angles,q,active,ready,end){
  joints.forEach(({axle,litPath,aura,lamp},i)=>{
   axle.rotation.y=(angles[i]+(i===1?2:0))*PI/2
   const aligned=q[i]===0&&!active
   litPath.visible=lamp.visible=aligned
   aura.material.opacity=aligned?.44:.144+.096*sin(t*2.7+i)
  })
  light.material.opacity=ready?.69+.215*sin(t*3.87):.078
  halo.material.opacity=(end?.93:.521)+sin(t*2.3)*.077
  smoke.forEach((o,i)=>{
   const f=(i/7+t*.228)%1
   o.position.set(4.84+.72*f+.172*sin(9*f+t),3.842+2.422*f,1.869)
   o.scale.setScalar(.54+1.14*f)
   o.material.opacity=.34*sin(PI*f)
  })
  frostfall.forEach((o,i)=>o.position.y=-1.79-7.42*((i*.381+t*.704)%1))
 }}
}
