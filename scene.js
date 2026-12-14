const $=s=>document.querySelector(s), canvas=$('#tree')
const R=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false})
const scene=new THREE.Scene(), view=new THREE.OrthographicCamera(-1,1,1,0,.1,20)
view.position.z=5
const {sin,cos,pow,PI,random:r}=Math, tau=2*PI
const uniforms={time:{value:0},age:{value:0},turn:{value:0},spread:{value:0},heart:{value:0},unit:{value:1},aspect:{value:1}}
const amber=[1,.51,.13], cream=[1,.84,.53], gold=[1,.67,.24], ruby=[1,.022,.037]
const data=[]
function dot(x,y,z,color,size,kind=0,light=1){
 const a=tau*r(),rho=pow(r(),.55), b=tau*r(), d=r()<.63?1-r()*.055:Math.sqrt(r())
 data.push([x,y,z,...color.map(c=>c*light),size,kind,r(),rho*cos(a),rho*sin(a),d*pow(sin(b),3)*.265+(1-d)*(r()-.5)*.18,d*(13*cos(b)-5*cos(2*b)-2*cos(3*b)-cos(4*b))*.016+.03])
}
// Local tree coordinates run from the foot at 0 to the crown at 1.
for(let l=0;l<15;l++){
 const level=l/15, n=24-l, length=.355*pow(1-level,.84)
 for(let j=0;j<n;j++){
  const a=(j+r()*.6)*tau/n+l*2.4, len=length*(.76+r()*.31), y=level+r()*.052, bend=r()*.35-.175
  for(let k=0;k<15;k++){
   const t=k/15, side=k%2?1:-1, tint=r()<.5?amber:gold
   for(let m=0;m<13;m++){
    const v=r(), rad=len*(.1+t*.83+v*.12)+.009*r(),theta=a+t*bend+side*v*.19+(r()-.5)*.09
    const h=y+(.136-.177*t+.057*t**5+.053*v+(r()-.5)*.04)*(1-level*.74)
    dot(rad*cos(theta),h,rad*sin(theta),r()<.16?cream:tint,.001+r()**3*.004,0,.22+r()*.68)
   }
  }
 }
}
for(let i=0;i<3800;i++){
 const t=r(),a=t*tau*4.15+.8,rad=.375*pow(1-t,.86)+r()*.007
 dot(rad*cos(a),.095+.89*t-.054*sin(a)*(1-t)+(r()-.5)*.009,rad*sin(a),r()<.65?gold:cream,.003+r()**4*.009,1,.57+r()*.43)
}
for(let i=0;i<235;i++){
 const t=r()**1.4,a=i*2.4,rad=.346*pow(1-t,.86),red=i%4===0
 dot(rad*cos(a),.056+t*.90,rad*sin(a),red?ruby:cream,red?.018+r()*.014:.009+r()*.016,red?2:3)
}
for(let i=0;i<10;i++){
 function corner(k){let a=k*PI/5,s=k%2?.029:.068;return [s*sin(a),s*cos(a)]}
 const [x,y]=corner(i),[u,v]=corner(i+1)
 for(let j=0;j<80;j++){
  let t=r(),f=j<45?1:r()
  dot((x*(1-t)+u*t)*f,1.055+(y*(1-t)+v*t)*f,0,cream,.0035,4,j<45?.88:.42)
 }
}
dot(0,1.055,0,gold,.32,5)
for(let i=0;i<330;i++)dot(0,1.055,0,cream,.003+r()*.006,6)
for(let i=0;i<3500;i++){
 let x=(r()+r()-1)*.47
 dot(x,-.009+r()*.025-.044*r()**3*(1-Math.abs(x)),r()*.5,amber,.001+r()*.004,7,r()*.76)
}
for(let i=0;i<1450;i++)dot(r()-.5,r(),0,cream,.001+r()**6*.006,8)
for(let i=data.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[data[i],data[j]]=[data[j],data[i]]}
data.sort((a,b)=>Number(!a[7])-Number(!b[7]))
const buffer=new THREE.InterleavedBuffer(new Float32Array(data.flat()),13),geometry=new THREE.BufferGeometry()
for(const [name,n,start] of [['position',3,0],['tint',3,3],['params',3,6],['dest',4,9]])
 geometry.setAttribute(name,new THREE.InterleavedBufferAttribute(buffer,n,start))
const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:false,
blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
vertexShader:`
attribute vec3 tint,params;
attribute vec4 dest;
uniform float time,age,turn,spread,heart,unit,aspect;
varying vec3 col;
varying float kind;
void main(){
 float k=params.y,s=params.z,t=time;
 kind=k;
 float phase=6.283*s, size=params.x;
 float light=.76+.24*sin(t*(1.+s*3.)+phase*8.);
 float intro=1.-smoothstep(.15+s*1.35,2.8+s*.95,age);
 float scatter=max(spread,intro);
 float a=turn+intro*4.;
 vec3 p=position;
 if(k<4.){
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  light*=.59+.41*smoothstep(-.12,.08,p.z);
  if(k==0.)light*=.75;
  if(k==1.)light*=1.55*smoothstep(2.7,3.3,age-position.y*1.4)*smoothstep(-.06,.05,p.z);
  if(k==2.)light=1.1*smoothstep(-.15,.025,p.z);
  if(k==3.)light*=1.65;
 }
 if(k==4.||k==5.||k==6.){
  light*=smoothstep(4.3,4.8,age)*(1.-spread)*(1.-heart);
  if(k==5.)light*=.82+.18*sin(t*2.);
  if(k==6.){
   float f=clamp((age-4.5)/1.65,0.,1.);
   p.xy+=dest.xy*(1.-pow(1.-f,3.))*.53;
   p.y-=.28*f*f;
   light*=1.-smoothstep(.15,1.,f);
  }
 }
 if(k==7.)light*=smoothstep(1.,3.,age)*(1.-spread)*(1.-heart);
 float scale=min(.534,aspect*1.08);
 p.xy=vec2(p.x,p.y-.52)*scale+vec2(0.,.475);
 col=tint;
 if(k<4.){
  float b=t*.056+intro*3.+spread*1.5+s*.16;
  vec2 space=mat2(cos(b),sin(b),-sin(b),cos(b))*dest.xy;
  space*=vec2(aspect,1.)*.85;
  p.xy=mix(p.xy,space+vec2(0.,.49),scatter);
  light=mix(light,.89*smoothstep(.24,.94,s),scatter);
  size*=1.+scatter*.44;
  p.xy=mix(p.xy,dest.zw*min(1.,aspect*1.46)*(1.+.026*sin(t*5.))+vec2(0.,.5),heart);
  col=mix(col,vec3(1.,.59,.21),heart);
  light=mix(light,.29*light+.04,heart);
 }
 if(k==8.){
  p.xy=vec2((position.x+.032*sin(phase+t*.39))*aspect,fract(position.y-t*(.016+s*.052)));
  col=vec3(.82,.91,1.);
  light*=.3+s*.6;
 }
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 gl_PointSize=max(1.,size*unit*(k==8.?1.:min(1.,aspect*1.95))*(k==0.?1.55:1.));
 col*=light;
}`,
fragmentShader:`
varying vec3 col;
varying float kind;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 float d=length(q);
 if(d>1.)discard;
 float f=pow(1.-d*d,3.);
 vec3 c=col;
 if(kind==2.){
  f=.48*exp(-4.*d*d)+.97*(1.-smoothstep(.37,.46,d));
  c+=vec3(.9,.6,.45)*exp(-110.*dot(q+.15,q+.15))*col.r;
 }else if(kind==3.||kind==5.){
  f=exp(-6.*d)+exp(-40.*d*d)+.85*exp(-48.*min(abs(q.x),abs(q.y)))*pow(1.-d,2.);
 }else if(kind==8.) f=exp(-4.*d*d);
 gl_FragColor=vec4(c*f,0.);
}`})
const points=new THREE.Points(geometry,material)
points.frustumCulled=false
scene.add(points)
let quality=innerWidth<700?.76:1
function backdrop(){
 const sky=$('#night'),ctx=sky.getContext('2d'),w=sky.width=canvas.width,h=sky.height=canvas.height
 const grad=ctx.createRadialGradient(w*.5,h*.7,0,w*.5,h*.55,Math.max(h*.83,w*.65))
 grad.addColorStop(0,'#23436a');grad.addColorStop(.45,'#091b36');grad.addColorStop(1,'#010612')
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
 for(let i=0;i<w*h/1450;i++){
  ctx.fillStyle='rgba(233,241,255,'+r()*.8+')';ctx.beginPath();ctx.arc(w*r(),h*r(),r()**4*h*.00155+.38,0,tau);ctx.fill()
 }
 for(let layer=0;layer<3;layer++){
  ctx.fillStyle=['#112644','#0b1b32','#061226'][layer]
  for(let i=0;i<260;i++){
   const x=r()*w,y=h*(.78+layer*.025),z=h*(.025+r()*.23*Math.abs(x/w-.5)*1.55)
   if(Math.abs(x-w/2)<h*(.28+layer*.054))continue
   ctx.beginPath();ctx.moveTo(x,y-z)
   for(let side of [1,-1]){
    for(let j=1;j<=36;j++){
     const t=side>0?j/36:1-j/36
     ctx.lineTo(x+side*z*t*(.075+r()*.16),y-z+t*z)
    }
    if(side===1)ctx.lineTo(x,y)
   }
   ctx.fill()
  }
  const snow=ctx.createLinearGradient(0,h*.77,0,h)
  snow.addColorStop(0,['#426180','#304862','#1b304c'][layer]);snow.addColorStop(1,'#040c1c')
  ctx.fillStyle=snow;ctx.beginPath();ctx.moveTo(0,h)
  for(let x=0;x<=w;x++)ctx.lineTo(x,h*(.758+layer*.036+.018*sin(x/w*6+layer*3)))
  ctx.lineTo(w,h);ctx.fill()
 }
 ctx.translate(w/2,h*(.525+.52*Math.min(.534,w/h*1.08)))
 ctx.scale(1,.17)
 const halo=ctx.createRadialGradient(0,0,0,0,0,h*.38)
 halo.addColorStop(0,'#ffbb5880');halo.addColorStop(1,'#ffd68f00')
 ctx.fillStyle=halo;ctx.fillRect(-w,-h,w*2,h*2)
}
function resize(){
 const a=innerWidth/innerHeight
 R.setPixelRatio(Math.min(devicePixelRatio,quality<.6?1:1.8))
 R.setSize(innerWidth,innerHeight,false)
 uniforms.unit.value=canvas.height;uniforms.aspect.value=a
 view.left=-a/2;view.right=a/2;view.updateProjectionMatrix()
 geometry.setDrawRange(0,Math.floor(data.length*quality))
 backdrop()
}
resize();addEventListener('resize',resize)
const start=performance.now()
let opened=start,target=0,rotation=0,openingLetter=false,last=start,frames=0,check=start
function render(now){
 const dt=Math.min(.1,(now-last)/1000),u=uniforms
 last=now;u.time.value=(now-start)/1000;u.age.value=(now-opened)/1000
 $('header').style.opacity=Math.min(1,Math.max(0,(u.age.value-4.75)/1.25))
 u.turn.value=rotation+u.time.value*.092
 u.spread.value+=(target-u.spread.value)*(1-Math.exp(-dt*3))
 u.heart.value+=(Number(openingLetter)-u.heart.value)*(1-Math.exp(-dt*3.6))
 R.render(scene,view)
 frames++
 if(now-check>2200){
  if(frames*1000/(now-check)<29&&quality>.44&&!document.hidden){
   quality=Math.max(.44,quality*.78);resize()
  }
  check=now;frames=0
 }
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
