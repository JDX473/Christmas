// Local units: the leader of the fir is one unit above the lake.
// Position, RGB radiance, diameter, sprite family and random phase.
function winterCloud(){
 const {sin,cos,PI}=Math, tau=2*PI
 let seed=473
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const signed=()=>random()*2-1
 const mist=()=>signed()*signed()
 const gold=[1,.49,.14],pearl=[1,.81,.55],ice=[.37,.59,1],white=[.86,.93,1]
 const detail=[],fixed=[]
 function add(p,c,power,size,kind=0){
  const out=kind===0?detail:fixed
  out.push(...p,c[0]*power,c[1]*power,c[2]*power,size,kind,random())
 }
 function branch(level,index,count){
  const h=level/14, f=(1-h)**.83
  const a=tau*(index+signed()*.16)/count+level*2.38
  const length=(.426+.047*signed())*f
  const height=.193+h*.853+signed()*.041*Math.sqrt(f)-.018*h**9
  const bend=.15*signed(), sag=(.205+.029*signed())*f
  const cold=random()<.22, shade=.95+.72*random()
  const pigment=cold?ice:gold
  // A hanging bough curves up at its tip. Side shoots hang below the ridge.
  function spine(t){
   const angle=a+bend*t, radius=length*t
   return [radius*cos(angle),height-sag*(1.7*t-.72*t*t-.255*t**7),radius*sin(angle)]
  }
  function pendant(p){
   const len=(.017+.048*random())*f
   for(let i=0;i<len*490;i++)add([p[0],p[1]-i/490,p[2]],gold,i%3?.42:1.4,.0017,1)
   add([p[0],p[1]-len,p[2]],pearl,2.1,.006,1)
  }
  for(let i=0;i<155;i++){
   const t=random(),p=spine(t)
   add(p,cold?white:pearl,(.12+t*t)*shade,.001+random()*.0025)
  }
  const pairs=Math.ceil(8+f*14)
  for(let j=0;j<pairs;j++){
   const t=(j+.25+random()*.65)/pairs,p=spine(t)
   const sun=(.085+1.45*t)*shade*(1-.6*h*h)
   for(const side of [-1,1]){
    const angle=a+side*(.49+.63*random())
    const w=length*(.12+.19*random())*(1-t)**.62
    const drop=(.032+.091*random())*Math.sqrt(f)*(1-t)**.78
    const shoot=u=>[p[0]+cos(angle)*w*u,p[1]-drop*u*(.48+.52*u)+.009*f*sin(PI*u),p[2]+sin(angle)*w*u]
    for(let m=0;m<12;m++){
     const u=(m+random())/12,q=shoot(u)
     const b=angle+(m%2?1:-1)*(.4+random()),d=w*(.15+.31*random())*(1-u*.6)
     const dy=-Math.sqrt(f)*(.01+.038*random())*(1-t*.88)
     for(let k=0;k<5;k++){
      const v=(k+random())/5
      const pos=[q[0]+d*v*cos(b)+mist()*.003,q[1]+dy*v+mist()*.004,q[2]+d*v*sin(b)+mist()*.003]
      add(pos,random()<.15?pearl:pigment,sun*(.08+random()**5*1.5),.0011+random()**3*.0032)
     }
     add(q,cold?white:pearl,sun*(.21+random()*.95),.001+random()*.002)
    }
    if(t>.64&&random()<.048)pendant(shoot(1))
   }
   if(t>.26&&random()<.32)add(p,random()<.28?white:pearl,1.8+random()*3,.004+random()**2*.007,1)
   if(t>.48&&random()<.071)add(p,random()<.16?ice:gold,2.1+random()*2,.048+random()**2*.093,2)
  }
 }
 for(let i=0;i<14;i++){
  const count=14-Math.floor(i*.66)
  for(let j=0;j<count;j++)branch(i,j,count)
 }
 for(let i=0;i<3600;i++){
  const t=random(),b=tau*random(),radius=random()*.095*t**1.26
  add([radius*cos(b),1.032-.29*t,radius*sin(b)],random()<.22?white:gold,.25+random()*.78,.0024,1)
 }
 // parametric orbit: t, offset across the stream, radial offset.
 for(let i=0;i<17700;i++){
  const t=random(), width=.006+.039*random()
  const size=random()
  add([t,mist()*width,mist()*width*1.8],random()<.22?pearl:gold,.24+size**6*2.3,.001+size**26*.008,3)
 }
 const invitation=fixed.length/9
 for(let i=0;i<1650;i++)add([signed()*.5,random(),0],random()<.4?ice:white,.25+random(),.0006+random()**8*.0035,4)
 add([0,1.047,0],gold,1,.146,5)
 add([0,1.047,0],gold,1,.4,6)
 for(let i=0;i<340;i++)add([0,1.047,0],pearl,1.3,.003+random()*.005,7)
 // Thin all levels evenly when reducing GPU load.
 for(let i=detail.length-9;i>0;i-=9){
  const j=Math.floor(random()*(i/9+1))*9
  for(let k=0;k<9;k++){const tmp=detail[i+k];detail[i+k]=detail[j+k];detail[j+k]=tmp}
 }
 const array=new Float32Array(fixed.length+detail.length)
 array.set(fixed);array.set(detail,fixed.length)
 const buffer=new THREE.InterleavedBuffer(array,9),geometry=new THREE.BufferGeometry()
 for(const [name,offset] of [['position',0],['tint',3],['params',6]])
  geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,3,offset))
 return {geometry,invitation,fixed:fixed.length/9,detail:detail.length/9}
}
