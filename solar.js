// Orthographic projection of the orbit plane. DOM targets use the same centers as WebGL.
const solar=(()=>{
 const worlds=[
  ['心动星',.370,-2.87,.102,0xff96ae],
  ['初雪星',.337,-2.12,.086,0xcae2ff],
  ['陪伴星',.320,-1.33,.094,0x52d9df],
  ['梦境星',.373,-.47,.120,0xd099ff],
  ['暖阳星',.349,.46,.110,0xffbc5e],
  ['绘梦星',.300,1.42,.089,0xffb5a0],
  ['未来星',.348,2.36,.142,0x7aaaff],
  ['太阳',0,0,.153,0xffae47]
 ]
 const atlas=new THREE.TextureLoader().load('worlds.png')
 atlas.flipY=false
 const space=new THREE.Scene(),quad=new THREE.PlaneGeometry(2,2)
 const viewport=new THREE.Vector2()
 const clock={value:0},pixel={value:1}
 const uvVertex=`
 varying vec2 q;
 uniform vec2 viewport,center;
 uniform float radius;
 void main(){
   q=position.xy*vec2(2.5,-2.5);
   gl_Position=vec4(((center+q*radius)/viewport-.5)*vec2(2.,-2.),0.,1.);
 }`
 const common=`
 uniform float id,t,alpha,hot;
 uniform vec3 tint;
 uniform vec2 light;
 const float PI=3.14159265;
 `
 // Ray/sphere intersection in disc coordinates, with a porous night-side limb.
 const planetFragment=common+`
 varying vec2 q;
 uniform sampler2D atlas;
 float hash(vec2 p){
   vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 vec3 surface(vec2 uv){
   vec2 cell=vec2(mod(id,4.),floor(id/4.));
   return texture2D(atlas,(cell+.015+.97*uv)/vec2(4.,2.)).rgb;
 }
 void main(){
   float r=length(q),d=abs(r-1.);
   if(r>2.48)discard;
   vec2 dir=q/max(r,.0001);
   float side=dot(dir,light);
   bool sun=id>6.5;
   float angle=atan(q.y,q.x);
   vec3 gold=vec3(1.,.65,.34);
   float rays=pow(.5+.5*sin(59.*angle+sin(angle*41.+t*.46)+sin(angle*97.)),4.);
   vec3 glow;
   if(sun){
     glow=gold*((.38+.21*rays)*exp(-d*8.)+.18*exp(-d*2.7)+.64*exp(-d*42.));
   }else{
     glow=mix(tint,gold,smoothstep(-.4,.5,side))*(.09+.46*max(side,0.)+hot*.25)
       *(.55*exp(-d*6.)+exp(-d*36.));
   }
   float a=max(glow.r,max(glow.g,glow.b));
   vec3 color=glow;
   if(r<1.){
     float z=sqrt(max(0.,1.-r*r));
     float tilt=.24*sin(id*7.+1.);
     vec2 v=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*q;
     float spin=t*(.008+.002*sin(id*9.))+(id==6. ? .14 : 0.);
     float lng=atan(v.x,z)/PI+spin+.5;
     vec2 p=vec2(fract(lng),.5+asin(v.y)/PI);
     // Cross-fade a narrow overlap as the panorama wraps around the meridian.
     vec3 tex=surface(vec2(.08+.84*p.x,p.y));
     if(p.x<.09)tex=mix(surface(vec2(.92+.84*p.x,p.y)),tex,smoothstep(0.,.09,p.x));
     float grain=hash(floor(q*135.));
     float rim=pow(1.-z,3.);
     float lightness=dot(q,light)*.91+z*.39;
     vec3 c=tex*(.28+.89*smoothstep(-.55,.95,lightness));
     if(id==6.)c=tex*vec3(.77,.78,1.1)*(.79+.2*lightness)+tex*tex*.16;
     if(sun){
       c=mix(tex*vec3(.94,.74,.62),vec3(1.,.71,.43),.40)+vec3(.0,.036,.077);
       float arc=q.y+q.x*.35+.14*sin(q.x*4.+z*3.+t*.37)+.17*sin(q.y*6.+q.x*2.-t*.19);
       float streams=pow(.5+.5*cos(arc*20.+sin(z*11.)),20.);
       c+=vec3(1.,.86,.72)*(streams*(.13+.24*grain)+pow(grain,22.)*.78+.26*rim);
     }else{
       c+=mix(tint*.26,vec3(1.3,.84,.49),smoothstep(-.1,.95,side))*(rim+pow(1.-z,1.3)*.27);
       c+=hot*vec3(.14,.105,.067);
     }
     float erosion=sun ? .025 : .025+.20*(1.-smoothstep(-.92,.16,side));
     float edge=1.-erosion*(.45+.22*sin(angle*12.+t*.48)+.46*grain);
     float mask=smoothstep(-.012,.012,edge-r);
     color+=c*mask;
     a=mix(min(1.,a),1.,mask);
   }
   gl_FragColor=vec4(color/max(.001,a),min(1.,a)*alpha);
 }`
 const dustVertex=common+`
 uniform vec2 viewport,center,orbit,origin;
 uniform float radius,pixel,seen,phase;
 varying vec4 sparkle;
 void main(){
   float seed=position.x, h=position.y, k=position.z;
   float f=fract(seed*1531.23), g=fract(h*756.41);
   float blink=.62+.38*sin(t*(1.+g)+seed*500.);
   float size=1.+2.4*pow(g,12.);
   vec3 gold=vec3(1.,.69,.36);
   vec2 pos;
   float power;
   if(k<0.){
     float a=seed*6.283185+t*.014;
     vec2 ellipse=vec2(cos(a),sin(a));
     pos=ellipse*orbit;
     pos.y-=pos.x*.118;
     pos+=origin+vec2(f-.5,h-.5)*(.45+7.*pow(g,6.));
     float tail=pow(.5+.5*cos(a-phase+.28),21.);
     power=(.64+1.36*seen+.82*tail)*(1.-.58*g);
     size*=1.19;
   }else{
     float a=seed*6.283185;
     vec2 local;
     if(k>1.){
       a+=t*(.18+.015*f);
       float ring=1.36+.09*(f>.33?1.:0.)+.16*pow(h,3.);
       local=vec2(cos(a),.19*sin(a))*ring;
       local=mat2(.933,-.36,.36,.933)*local;
       power=sin(a)<0.&&length(local)<.99?0.:.91+.81*f;
       size*=1.25;
     }else{
       float life=fract(k+t*(.09+.06*f));
       float sun=step(6.5,id);
       a+=.18*sin(t*.42+f*7.)+.36*life;
       vec2 normal=vec2(cos(a),sin(a));
       float shade=(1.-sun)*smoothstep(-.25,.98,-dot(normal,light));
       float drift=pow(life,2.)*(.11+.46*h)*(shade+.22+sun*.27);
       local=normal*(1.-.23*shade-.075*h+drift);
       local-=light*life*life*shade*(.16+.43*f);
       local.y+=.08*life*sin(7.*a+t+f)*shade;
       if(sun>.5&&f<.5)local*=sqrt(h);
       power=sin(life*PI)*(.54+shade*1.6+sun*.58+hot*.2);
       size*=1.21;
       gold=mix(gold,tint,.8*step(.38,g));
     }
     pos=center+local*radius;
   }
   gl_Position=vec4((pos/viewport-.5)*vec2(2.,-2.),0.,1.);
   gl_PointSize=max(1.2,size*pixel);
   sparkle=vec4(gold+pow(g,30.)*.39,alpha*power*blink);
 }`
 const dustFragment=`
 varying vec4 sparkle;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   gl_FragColor=vec4(sparkle.rgb,sparkle.a*exp(-3.5*dot(p,p)));
 }`
 function grains(count,kind){
  const data=new Float32Array(3*count)
  for(let i=0;i<count;i++){
   data[i*3]=i/count
   data[i*3+1]=Math.random()
   data[i*3+2]=kind||Math.random()
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.BufferAttribute(data,3))
  return geo
 }
 const halo=grains(2700,0),corona=grains(6500,0),rings=grains(3400,2),path=grains(3300,-1)
 const origin=new THREE.Vector2()
 const bodies=worlds.map(([name,distance,angle,size,color],id)=>{
  const center=new THREE.Vector2(),orbit=new THREE.Vector2(),light=new THREE.Vector2()
  const u={t:clock,pixel,viewport:{value:viewport},center:{value:center},orbit:{value:orbit},
   origin:{value:origin},light:{value:light},id:{value:id},atlas:{value:atlas},
   tint:{value:new THREE.Color(color).convertLinearToSRGB()},alpha:{value:0},phase:{value:0},
   hot:{value:0},radius:{value:0},seen:{value:0}}
  function add(geo,order){
   const dots=geo!==quad
   const mat=new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:dots?dustVertex:uvVertex,fragmentShader:dots?dustFragment:planetFragment,
    blending:dots?THREE.AdditiveBlending:THREE.NormalBlending
   })
   const obj=dots?new THREE.Points(geo,mat):new THREE.Mesh(geo,mat)
   obj.renderOrder=order
   obj.frustumCulled=false
   space.add(obj)
   return obj
  }
  if(id<7)add(path,0)
  const ball=add(quad,1),dust=add(id===7?corona:halo,2)
  const ring=(id===3||id===6)?add(rings,3):null
  return {name,distance,angle,size,center,orbit,light,u,ball,dust,ring}
 })
 let elapsed=0,offset=0,hover=-1,flight=-1,zoom=0,finalStart=null
 function reset(){
  elapsed=offset=zoom=0;hover=flight=-1
  finalStart=null
  for(const {u} of bodies)u.seen.value=u.hot.value=0
 }
 function draw(dt){
  const s=uniforms.spread.value
  if(s<.18)return
  const collapse=finalStart===null?0:THREE.MathUtils.smoothstep(performance.now()-finalStart,0,1640)
  if(collapse===1)return
  const w=innerWidth,h=innerHeight
  const portrait=w<h,short=Math.min(w,h)
  viewport.set(w,h)
  origin.set(w*.5,h*.49)
  pixel.value=R.getPixelRatio()*Math.max(.83,Math.min(1.4,short/760))
  if(flight<0&&hover<0&&s>.8&&finalStart===null)elapsed+=dt
  clock.value=uniforms.time.value
  const xScale=Math.min(w,h*2.05),yScale=Math.min(h,w*2.15)
  bodies.forEach((b,i)=>{
   const {center,orbit,light,u}=b
   // Small differences in angular velocity keep the system lively without eclipsing targets.
   const a=b.angle+elapsed*.022+offset+.026*Math.sin(i*3.+elapsed*.13)+collapse*1.1
   u.phase.value=a
   orbit.set(xScale*b.distance,yScale*b.distance*.958)
   const dx=orbit.x*Math.cos(a),dy=orbit.y*Math.sin(a)-dx*.118
   const fade=i===7?THREE.MathUtils.smoothstep(s,.18,.62):THREE.MathUtils.smoothstep(s,.39+i*.038,.76+i*.036)
   const travel=1-Math.pow(1-fade,2)
   center.set(origin.x+dx*travel*(1-collapse),origin.y+dy*travel*(1-collapse))
   light.set(-dx,-dy).normalize()
   u.hot.value+=(Number(hover===i)-u.hot.value)*(1-Math.exp(-dt*6))
   const depth=1+.075*Math.sin(a)
   let r=b.size*short*(i===7?1:depth)*(1+u.hot.value*.12)
   if(portrait)r*=1.03
   if(flight===i){
    center.lerp(origin,zoom)
    r+=zoom*(.41*short-r)
   }
   u.alpha.value=fade*(flight===i?1:1-zoom*.9)*(1-collapse)
   u.radius.value=Math.max(.1,r*(.06+.94*travel)*(1-collapse))
   b.ball.renderOrder=flight===i?5:1
   b.dust.renderOrder=flight===i?6:2
   if(b.ring)b.ring.renderOrder=flight===i?7:3
  })
  R.autoClear=false
  R.render(space,view)
  R.autoClear=true
 }
 return {bodies,draw,reset,focus:i=>hover=i,mark:i=>bodies[i].u.seen.value=1,
  rotate:delta=>offset+=delta,fly:(i,f)=>{flight=i;zoom=f},
  finale:on=>finalStart=on?performance.now():null}
})()
