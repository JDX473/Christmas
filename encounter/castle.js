import {PI,sin,cos,group,mesh,ball,box,drum,ring,wire,solid,tile,star,
 cream,pink,rose,gold,lightGold,snow,sun,glow,shadow,texture,lit,batch} from './art.js'
import {pairs,pads} from './route.js'

function arch(width,height){
 const a=width/2,s=new THREE.Shape()
 s.moveTo(-a,0);s.lineTo(a,0);s.lineTo(a,height-a*1.44)
 s.quadraticCurveTo(a,height-a*.68,0,height)
 s.quadraticCurveTo(-a,height-a*.68,-a,height-a*1.44)
 s.closePath()
 return s
}
const amber=lit(0xffdb8c),iceWhite=lit(0xe9fbff)
export function windowLight(p,w,h){
 solid(p,arch(w+.32,h+.23),cream,0,-.084,.008,.126)
 solid(p,arch(w+.18,h+.13),rose,0,-.039,.083,.052)
 solid(p,arch(w+.075,h+.05),gold,0,-.02,.124,.036)
 solid(p,arch(w,h),amber,0,0,.159,.024,0)
 box(p,gold,0,h*.48,.182,.03,h*.96,.04)
 for(const y of [.26,.54])box(p,gold,0,h*y,.184,w,.036,.035)
 for(const s of [-1,1])wire(p,gold,[[0,h*.55,.182],[s*w*.132,h*.719,.182],[s*w*.42,h*.779,.182]],.024,true)
 box(p,cream,0,0,.126,w+.34,.087,.26)
 glow(p,0,h*.49,.225,w*2.04,0xffb237,.39)
}
export function frost(p,x,y,z,s){
 for(let i=-3;i<=3;i++)
  ball(p,snow,x+s*i*.146,y+.015,z+.035*sin(i*4),s*.174,s*(.087+.028*cos(i*4)),s*.152,12)
}
export function pine(p,x,y,z,s){
 const g=group(p,x,y,z)
 g.scale.setScalar(s)
 drum(g,0x734130,0,.285,0,.129,.58)
 shadow(g,0,.036,0,2.1,1.77)
 for(let i=0;i<4;i++){
  const r=.816-i*.148,h=.37+i*.497
  const layer=group(g,0,h,0)
  layer.rotation.y=i*.764
  drum(layer,0x285853,0,.436,0,.087,.83,r*.92,14)
  drum(layer,snow,0,.588,0,.034,.867,r*.92,14)
  for(let j=0;j<9;j++){
   const a=j*2*PI/9
   const branch=group(layer,0,.157+.041*cos(j*3.35),0)
   branch.rotation.y=a
   ball(branch,0x24534a,0,-.062,r*.59,r*.281,.15,r*.557,10).rotation.x=.48
   ball(branch,snow,0,.068,r*.564,r*.295,.159,r*.572,12).rotation.x=.48
   if(!(j%2))ball(branch,j%3?sun:0xb41441,0,-.204,r*.974,.072,undefined,undefined,9)
  }
 }
 ball(g,snow,0,2.848,0,.07,.15,.074)
}
// Rings of facets with alternating offsets. Adjacent faces share positions but
// have independent normals and colours to catch the light like cut crystals.
const jewel=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:24,specular:0xffdebc,emissive:0x51243e,emissiveIntensity:.28})
const ice=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:.61,depthWrite:false,specular:0xeaffff})
function facets(parent,levels,n,palette,material){
 const pos=[],rgb=[]
 const corners=levels.map(([y,r,shift=0])=>Array.from({length:n},(_,j)=>{
  const a=(j+shift)*2*PI/n
  return [r*sin(a),y,r*cos(a)]
 }))
 function triangle(a,b,c,k){
  pos.push(...a,...b,...c)
  const color=new THREE.Color(palette[k%palette.length])
  for(const factor of [.93,1,1.08])rgb.push(color.r*factor,color.g*factor,color.b*factor)
 }
 for(let i=1;i<levels.length;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,u=corners[i-1],v=corners[i],f=j*3+i*i
  if(levels[i][2]>.1){
   triangle(u[j],u[k],v[j],f);triangle(v[j],u[k],v[k],f+3)
  }else{
   triangle(u[j],u[k],v[k],f);triangle(u[j],v[k],v[j],f+2)
  }
 }
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return mesh(parent,g,material)
}
export function crystal(p,x,y,z,h,r){
 const g=group(p,x,y,z)
 facets(g,[[-h,.001],[-h*.71,r*.55,.5],[-h*.38,r*.79],[-h*.22,r*.92,.5],[0,r]],6,
  [0x85b4eb,0xc7ebff,0xbcd6ff,0xffedf7,0x86c8f0,0xf8fcff,0x8dbeed],ice)
 for(const s of [-1,1])wire(g,iceWhite,[[s*r*.84,0,.5*r],[s*r*.67,-h*.38,.384*r],[0,-h,0]],.011,true)
}
export function archSpan(parent,x,y,z,width,height,depth,material){
 const a=width/2,k=a*.79,s=new THREE.Shape()
 s.moveTo(-a,0);s.lineTo(-a,height);s.lineTo(a,height);s.lineTo(a,0);s.lineTo(k,0)
 s.bezierCurveTo(k,height*.36,k*.79,height*.58,0,height*.84)
 s.bezierCurveTo(-k*.79,height*.58,-k,height*.36,-k,0)
 s.closePath()
 solid(parent,s,material,x,y,z,depth,.018)
 for(const side of [-1,1]){
  const line=[[k,0],[k*.94,height*.32],[k*.66,height*.56],[0,height*.84]]
  wire(parent,cream,line.map(([u,v])=>[x+side*u,y+v,z+depth/2+.019]),.036,true)
 }
}
function tower(p,moving){
 const depth=-3.49,base=group(p,0,0,depth)
 const oct=(m,y,r,h,r2=r)=>{drum(base,m,0,y,0,r,h,r2,8).rotation.y=PI/8}
 oct(pink,.09,1.37,6.02,1.24)
 oct(rose,-3.45,1.25,1.06,.31)
 crystal(base,0,-3.95,0,1.08,.267)
 for(const y of [-2.83,-.22,3.22,6.35]){
  oct(cream,y,1.464,.177,1.388)
  oct(gold,y-.123,1.397,.08)
  oct(rose,y-.221,1.359,.115,1.309)
 }
 for(let i=-2;i<=2;i++){
  const f=group(base);f.rotation.y=i*PI/4
  windowLight(group(f,0,.612,1.224),.629,2.058)
  box(f,cream,-.489,1.39,1.216,.084,3.167,.096)
 }
 // Keep the central sightline open under the canopy for all three detents.
 for(const z of [-.485,.485]){
  archSpan(base,0,5.24,z,2.396,1.048,.284,pink)
  for(const side of [-1,1]){
   const x=side*1.07
   drum(base,pink,x,4.27,z,.166,1.952,.193,8)
   for(const h of [3.43,5.187]){
    drum(base,cream,x,h,z,.237,.16,.209,8)
    drum(base,gold,x,h-.087,z,.218,.048,.204,8)
   }
  }
 }
 const bell=group(moving,0,6.04,depth+.026)
 drum(bell,gold,0,-.485,0,.055,1)
 const lower=[ [.014,-1.77],[.633,-1.77],[.646,-1.692],[.596,-1.638],[.532,-1.556],[.461,-1.374],[.409,-1.088],[.36,-.961],[.288,-.888],[.144,-.848],[.031,-.843] ]
 mesh(bell,new THREE.LatheGeometry(lower.map(([r,y])=>new THREE.Vector2(r,y)),44),gold)
 for(const [h,r] of [[-1.725,.64],[-1.554,.538],[-1.07,.412]])ring(bell,lightGold,0,h,0,r,.028).rotation.x=PI/2
 ball(bell,gold,0,-.812,0,.135,.152,.135)
 ball(bell,gold,0,-1.831,0,.131)
 const bellGlow=glow(bell,0,-1.37,.512,2.25,0xffac44,.33)
 facets(base,[[6.428,1.334],[7.019,1.136,.5],[7.61,.87],[8.31,.63,.5],[9.78,.028]],8,
  [0xff82ac,0xee729a,0xffacc7,0xff8eac,0xffc2d5,0xd85b91,0xf78dbe,0xf4acc4],jewel)
 const rib=(a,y,r)=>[r*sin(a),y,r*cos(a)]
 for(let i=0;i<8;i++){
  const a=i*PI/4,b=a+PI/8
  wire(base,gold,[rib(a,6.43,1.35),rib(b,7.025,1.16),rib(a+PI/4,6.43,1.35)],.033)
  wire(base,lightGold,[rib(b,7.025,1.16),rib(b,9.8,.041)],.035)
  ball(base,snow,1.15*sin(a),6.472,1.15*cos(a),.53,.108,.507)
 }
 ball(base,gold,0,9.797,0,.158)
 const finial=star(base,0,10.48,0,.69,8)
 glow(finial,0,0,.29,3.43)
 return {bell,bellGlow}
}
function surround(p,outer,icicles){
 // The music-box frame is a single band, with a narrow pair of polished rims.
 const arc=group(p,0,-1.22,-3.69)
 arc.scale.y=.886
 arc.rotation.x=-.098
 const shape=new THREE.Shape()
 shape.absarc(0,0,10.66,0,2*PI,false)
 const hole=new THREE.Path()
 hole.absarc(0,0,10.03,0,2*PI,true);shape.holes.push(hole)
 const band=solid(arc,shape,cream,0,0,0,.52)
 band.castShadow=false
 for(const r of [10.06,10.345,10.62])ring(arc,gold,0,0,.292,r,.039,144)
 const studs=[]
 for(const side of [-1,1]){
  const stud=star(arc,side*10.143,1.883,.355,.79)
  studs.push(stud)
  glow(stud,0,0,.1,2.9,0xffbb55,.48)
  for(let i=0;i<32;i++){
   const a=.39+i*.038
   ball(arc,snow,side*10.59*cos(a),10.59*sin(a),-.058,.301,.156+.037*cos(i),.329,12)
  }
  const plinth=group(p,side*7.12,6.36,-1.65)
  tile(plinth,pink,0,-.24,0,3.34,.45,2.12,.22)
  tile(plinth,lightGold,0,-.052,0,3.42,.07,2.2,.22)
  tile(plinth,snow,0,.05,0,3.42,.15,2.22,.23)
  for(const x of [-.803,.803])archSpan(plinth,x,-1.629,.397,1.604,1.286,.775,pink)
  for(const x of [-1.434,0,1.434])tile(plinth,gold,x,-1.646,.397,.375,.085,.817)
  const drops=side<0?plinth:icicles
  if(side>0)drops.position.copy(plinth.position)
  crystal(drops,-side*1.434,-1.697,.397,2.31,.266)
  crystal(drops,0,-1.697,.397,1.411,.253)
  if(side<0){
   pine(plinth,-.38,.14,0,1.17)
   pine(plinth,.88,.14,.29,.67)
  }
  if(side>0)pine(plinth,-1.214,.154,-.233,.685)
  for(let k=0;k<2;k++){
   const low=group(k?outer:p,side*(5.39+k*6.83),-6.42+k*4.13,-1.8-k*1.2)
   tile(low,pink,0,-.24,0,2.28,.45,1.75,.27)
   tile(low,gold,0,-.083,0,2.34,.06,1.84,.27)
   tile(low,snow,0,.02,0,2.36,.16,1.87,.27)
   drum(low,rose,0,-.79,0,1,.72,.38,7)
   crystal(low,0,-1,0,1.77,.38)
   pine(low,0,.06,0,k?.75:1.04)
  }
 }
 for(const s of [-1,1]){
  const curve=[]
  for(let i=0;i<=36;i++){
   const x=-7.7+i*15.4/36
   curve.push([x,-4.99-x*x*.041+s*.17,-3.88+x*x*.014])
  }
  wire(p,lightGold,curve,.056)
  if(s===1)wire(p,pink,curve.map(([x,y,z])=>[x,y-.17,z]),.185)
 }
 star(p,0,-4.99,-3.55,.437)
 for(const x of [-2.6,-1.3,0,1.3,2.6]){
  const h=-6.35-Math.abs(Math.cos(x*1.21))*1.33
  const r=x===0?.63:Math.abs(x)>2?.34:.23
  wire(p,lightGold,[[x,-4.99-x*x*.041,-3.88+x*x*.014],[x,h,-3.9]],.019)
  ball(p,lightGold,x,h+r,-3.9,.09)
  const gem=star(p,x,h,-3.9,r)
  glow(gem,0,0,.09,2.8,0xffd476)
 }
 const door=group(p,7.31,6.548,-1.666)
 door.rotation.y=-.247
 solid(door,arch(1.9,2.53),pink,0,-.11,-.26,.76)
 windowLight(door,1.089,2.063)
 for(const sign of [-1,1]){
  box(door,pink,.883*sign,.959,-.336,.222,1.99,.91)
  box(door,cream,.883*sign,.166,-.336,.263,.333,.936)
 }
 star(door,0,2.456,.221,.216)
 for(const s of [-1,1]){
  const beam=box(door,rose,.56*s,2.19,0,1.62,.21,1.22)
  beam.rotation.z=-s*.68
  const cap=box(door,snow,.56*s,2.33,0,1.66,.16,1.26)
  cap.rotation.z=-s*.68
 }
 ring(door,0x286848,0,1.13,.322,.369,.098)
 for(let i=0;i<12;i++)ball(door,i%2?0xcd253c:sun,.36*sin(i*.524),1.13+.36*cos(i*.524),.415,.052)
 for(const s of [-1,1])ball(door,0xc82c43,.1*s,1.5,.449,.13,.092,.046)
 return {studs,door}
}
function balcony(p,side){
 const g=group(p,side*7.84,2,2)
 // The inner edge remains exactly at x = ±6, including the bevel.
 tile(g,pink,0,-.412,0,3.49,.5,2.66,.457)
 tile(g,gold,0,-.235,0,3.604,.069,2.737,.487)
 tile(g,cream,0,-.119,0,3.644,.194,2.797,.54)
 for(const z of [-.918,.918]){
  for(const x of [-.781,.781])archSpan(g,x,-1.593,z,1.564,1.04,.388,pink)
  for(const x of [-1.4,0,1.4]){
   const col=group(g,x,-1.663,z)
   tile(col,cream,0,.061,0,.387,.123,.43,.064)
   tile(col,gold,0,-.036,0,.402,.079,.446,.071)
   if(z>0)crystal(col,0,-.078,0,3.16-.57*Math.abs(x),.225)
  }
 }
 for(const sign of [-1,1]){
  const end=group(g,sign*1.389,0,0)
  end.rotation.y=sign*PI/2
  archSpan(end,0,-1.588,0,2.06,1.04,.318,pink)
 }
 for(const i of [-1,0,1])frost(g,i*.905,.012,-1.1,1.11)
 const drift=group(g,side*1.504,.012,0)
 drift.rotation.y=PI/2
 for(const i of [-1,0,1])frost(drift,.734*i,0,0,.99)
 frost(g,side*.913,.012,1.082,1.024)
 if(side===1){
  drum(g,lightGold,-.254,.004,0,1.005,.025,1.013,64)
  drum(g,cream,-.254,.024,0,.925,.028,.935,64)
  ring(g,gold,-.254,.036,0,.968,.027,72).rotation.x=PI/2
 }
}
function stairs(p,s){
 const g=group(p,0,0,0)
 if(s<0)g.rotation.y=PI
 const edges=[4,3.46,3.24,3.02,2.8,2]
 const shape=new THREE.Shape()
 shape.moveTo(2,-1.27)
 for(let i=4;i>=0;i--){
  const x=(edges[i]+edges[i+1])/2,w=edges[i]-edges[i+1],y=i*.25
  tile(g,cream,x,y-.117,0,w-.019,.204,1.68,.034)
  shape.lineTo(edges[i+1],y-.14)
  shape.lineTo(edges[i],y-.14)
 }
 shape.lineTo(4,-1.27);shape.lineTo(3.662,-1.27)
 shape.absarc(3,-1.27,.662,0,PI,false)
 shape.lineTo(2,-1.27)
 solid(g,shape,pink,0,0,0,1.54,.016)
 for(const sign of [-1,1]){
  const rim=[]
  for(let i=0;i<=28;i++)rim.push([3+.706*cos(i*PI/28),-1.27+.706*sin(i*PI/28),sign*.794])
  wire(g,cream,rim,.044)
  box(g,gold,3+.83*sign,-1.285,0,.325,.053,1.59)
 }
}
function floorEmblem(root,pair,kind){
 const halves=[]
 for(const [i,pos] of pair.entries()){
  const map=texture(256,512,c=>{
   c.translate(i?0:256,256)
   c.lineWidth=23;c.strokeStyle='#fff';c.lineCap='round'
   if(kind==='snow'){
    for(let j=0;j<6;j++){
     c.beginPath();c.moveTo(0,0);c.lineTo(0,-221)
     c.moveTo(-58,-168);c.lineTo(0,-111);c.lineTo(58,-168)
     c.stroke();c.rotate(PI/3)
    }
   }else{
    c.scale(i?1:-1,1)
    c.stroke(new Path2D('M 0 8 C 75 -212 229 -213 215 -121 Q 202 -40 92 0 C 284 47 143 212 60 132 Q 20 101 0 8 M 0 8 Q 75 -62 154 -108 M 0 8 Q 90 38 113 88 M 0 0 Q 1 -91 43 -121'))
   }
  })
  const mat=new THREE.MeshBasicMaterial({map,color:0xde872c,transparent:true,depthWrite:false})
  const half=mesh(root,new THREE.PlaneGeometry(.526,1.39),mat,pos[0]+(i?.263:-.263),pos[1]+.021,pos[2])
  half.rotation.x=-PI/2
  // Two upright halves share a projected centre only at the correct camera angle.
  const symbol=mesh(root,new THREE.PlaneGeometry(.86,1.72),new THREE.MeshBasicMaterial({
   map,transparent:true,depthWrite:false,depthTest:false
  }),pos[0],pos[1]-.94,pos[2]+.95)
  symbol.geometry.translate(i?.43:-.43,0,0)
  symbol.renderOrder=4
  halves.push({half,symbol})
 }
 return halves
}
export function buildCastle(world){
 const still=group(world),outer=group(world),icicles=group(world)
 const {studs,door}=surround(still,outer,icicles)
 const {bell,bellGlow}=tower(still,world)
 for(const side of [-1,1]){balcony(still,side);stairs(still,side)}
 const signs={snow:floorEmblem(world,pairs.snow,'snow'),wing:floorEmblem(world,pairs.wing,'wing')}
 const plate=group(world,...pads.plate)
 drum(plate,gold,0,.052,0,.412,.114)
 drum(plate,0xa65928,0,.111,0,.352,.026)
 ball(plate,lightGold,0,.139,.086,.16,.037,.128)
 for(let i=0;i<4;i++)ball(plate,sun,(i-1.5)*.139,.141,-.145+.095*(i%3===0),.055,.036,.077)
 const base=group(still,0,1,0)
 drum(base,pink,0,-.88,0,1.11,1.15,.26)
 crystal(base,0,-1.4,0,1.27,.25)
 drum(base,gold,0,-.39,0,1.22,.39)
 for(const r of [1.16,.87,.63])ring(base,lightGold,0,-.18,0,r,.029).rotation.x=PI/2
 const bridge=group(world,0,1,0)
 const inlay=texture(768,256,c=>{
  const sky=c.createLinearGradient(0,0,118,254)
  sky.addColorStop(0,'#78b5e4');sky.addColorStop(.23,'#c2e7ff');sky.addColorStop(.59,'#9dd5ed');sky.addColorStop(1,'#d1f3fc')
  c.fillStyle=sky;c.fillRect(0,0,768,256)
  for(let j=0;j<19;j++){
   c.strokeStyle=j%3?'#ffffff79':'#ffffffdf';c.lineWidth=j%3?2:4
   c.beginPath();c.moveTo(j*43,0);c.lineTo(j*43+139*cos(j*36),256);c.stroke()
  }
 })
 tile(bridge,0x76bfe8,0,-.155,0,3.96,.235,1.17,.067)
 const surface=mesh(bridge,new THREE.PlaneGeometry(3.94,1.13),new THREE.MeshBasicMaterial({map:inlay}),0,-.01,0)
 surface.rotation.x=-PI/2
 for(const z of [-.58,.58])box(bridge,iceWhite,0,-.023,z,3.97,.053,.039)
 for(const s of [-1,1]){
  wire(bridge,gold,[[1.935*s,.005,-.558],[1.606*s,.005,0],[1.935*s,.005,.558]],.037)
  box(bridge,gold,1.932*s,.004,0,.061,.047,1.12)
  ball(bridge,lightGold,1.805*s,.012,0,.065)
 }
 const handle=group(bridge)
 for(const x of [-.39,.39])ball(handle,gold,x,.18,0,.14)
 const bar=drum(handle,lightGold,0,.18,0,.074,.8);bar.rotation.z=PI/2
 const destination=glow(world,7.61,2.16,2,2.7)
 const doorLight=glow(world,7.22,7.5,-1.24,4)
 batch(still)
 batch(outer)
 return {bell,bellGlow,bridge,handle,plate,studs,door,signs,destination,doorLight,outer,icicles}
}
