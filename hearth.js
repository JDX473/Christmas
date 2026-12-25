// The entrance is drawn in the same HDR pass as the tree so even the
// smallest window lights are reflected by the existing water shader.
const treeHome=(()=>{
 const {sin,cos,PI}=Math,tau=2*PI,smooth=THREE.MathUtils.smoothstep
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const lens={value:new THREE.Vector4()},clock={value:0}
 const sharedHome={...uniforms,lens,clock}
 const homeGLSL=shared+`
 uniform vec4 lens; // centre height, radius, visibility, gathered fraction
 uniform float clock;
 vec4 place(vec2 p){
  return vec4(2.*p.x*lens.y/aspect,2.*(lens.x+p.y*lens.y)-1.,0.,1.);
 }`
 function mount(object,order){
  object.frustumCulled=false
  object.renderOrder=order
  object.visible=false
  scene.add(object)
  return object
 }
 // A soft pocket between the lower boughs. At close range the rim
 // picks up sky blue from above and gold from the water.
 const glass=mount(new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),new THREE.ShaderMaterial({
  transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,uniforms:sharedHome,
  vertexShader:homeGLSL+`
   varying vec2 p;
   void main(){p=position.xy;gl_Position=place(p);}`,
  fragmentShader:homeGLSL+`
   varying vec2 p;
   void main(){
    float r=length(p),h=lens.w,px=1./(lens.y*unit);
    vec2 n=p/max(.001,r);
    float edge=abs(r-1.);
    float light=pow(max(0.,dot(n,vec2(-.62,.785))),12.);
    float glint=pow(max(0.,dot(n,vec2(.76,.65))),35.);
    float low=pow(max(0.,dot(n,vec2(.82,-.57))),6.);
    vec3 tint=vec3(1.,.50,.15);
    vec3 sky=vec3(.38,.64,1.);
    vec3 line=tint*(.073+.71*glint+.21*low)+sky*.56*light;
    vec3 c=line*exp(-edge/max(.008,px*.69));
    c+=line*.19*exp(-edge*18.);
    c+=sky*.038*light*exp(-abs(r-.94)*26.);
    c+=tint*(.007+.027*low)*smoothstep(.51,1.,r)*(1.-smoothstep(.95,1.05,r));
    float pocket=length(p*vec2(.92,1.));
    float shade=(1.-smoothstep(.71,1.56,pocket))*.985;
    gl_FragColor=vec4(c*h,shade)*lens.z;
   }`
 })),1)

 // Build the miniature from soft, irregular strands, in units of globe radii.
 const gold=[1,.49,.115],pearl=[1,.8,.54],ice=[.72,.87,1],blush=[1,.29,.19]
 const lines=[],wing=1,mist=2,rim=3,baseRing=4,flare=5,snow=6,glint=7
 let seed=1926
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const fuzz=()=>rand()+rand()-1
 function dot(x,y,color,strength,size,kind=0){
  lines.push(x,y,rand(),...color.map(v=>v*strength),size,kind,rand())
 }
 function strand(path,c=gold,power=.56,width=.031,kind=0,scatter=.009){
  for(let j=1;j<path.length;j++){
   const [a,b]=path[j-1],[x,y]=path[j],count=Math.ceil(Math.hypot(x-a,y-b)/.016)
   for(let i=0;i<count;i++){
    const f=(i+rand()*.62)/count
    dot(a+(x-a)*f+scatter*fuzz(),b+(y-b)*f+scatter*fuzz(),c,
      power*(.29+rand()**2*1.6),width*(.62+rand()*.83),kind)
   }
  }
 }
 function path(d){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','path')
  svg.setAttribute('d',d)
  const points=[],length=svg.getTotalLength(),n=Math.ceil(length*54)
  for(let i=0;i<=n;i++){
   const {x,y}=svg.getPointAtLength(i/n*length)
   points.push([x,y])
  }
  return points
 }

 // Snow on the pitched roof, eaves, chimney, a four-pane amber window.
 strand([[-.85,-.043],[-.382,.418],[.059,-.028]],ice,.83,.041,0,.023)
 strand([[-.8,-.054],[-.38,.364],[.028,-.049]],pearl,.5,.026)
 strand([[-.731,.039],[-.72,-.595],[-.057,-.595],[-.057,.031]],gold,.43,.029)
 strand([[-.648,.203],[-.648,.366],[-.548,.36],[-.548,.265]],pearl,.63,.026)
 strand([[-.674,.37],[-.526,.37]],ice,.52,.039)
 strand([[-.768,-.591],[-.017,-.591]],pearl,.46,.033,0,.021)
 strand([[-.583,-.432],[-.201,-.432]],pearl,.37,.028)
 for(let i=0;i<7;i++){
  const x=-.796+i*.137
  const y=.36-Math.abs(x+.38)
  strand([[x,y],[x,y-.042-rand()*.051]],ice,.35,.014)
 }
 for(let i=0;i<140;i++){
  const x=rand()*.48-.24,y=rand()*.11
  if(Math.abs(x)<.13)dot(x-.39,y-.39, gold,.046,.072)
  dot(-.382+x*1.91,.43-Math.abs(x)*1.85+fuzz()*.034,pearl,.29,.023)
 }
 for(const dx of [-.072,.072])for(const dy of [-.081,.081]){
  for(let i=0;i<54;i++)dot(-.39+dx+(.5-rand())*.092,-.236+dy+(.5-rand())*.115,gold,.52,.033)
 }
 dot(-.39,-.248,gold,.077,.64)
 dot(-.57,.33,pearl,.8,.24,flare)

 // A seated puppy in profile, looking up towards the butterfly.
 const outline=path('M .141 -.232 Q .052 -.137 .108 -.04 L .137 .123 Q .178 .131 .242 .025 L .303 .042 L .36 .178 Q .42 .15 .422 .015 L .481 -.044 L .566 -.042 Q .604 -.143 .492 -.198 L .394 -.24 Q .446 -.317 .388 -.435 L .419 -.65 Q .507 -.69 .455 -.734 L .306 -.734 L .268 -.473 Q .269 -.562 .222 -.637 Q .305 -.646 .314 -.736 L .046 -.737 Q -.107 -.61 .027 -.408 Q .048 -.302 .141 -.232')
 strand(outline,pearl,1.05,.033)
 strand(path('M .046 -.711 C -.225 -.754 -.271 -.569 -.213 -.502 Q -.167 -.65 -.031 -.57'),ice,.63,.029)
 strand(path('M .04 -.59 Q .084 -.447 .21 -.504'),pearl,.58,.025)
 strand(path('M .405 -.188 Q .347 -.144 .326 -.055'),pearl,.53,.021)
 strand([[.163,.039],[.184,-.027],[.206,.01]],ice,.68,.022)
 strand([[.379,.082],[.383,.012]],ice,.68,.019)
 strand([[.11,-.22],[.193,-.269],[.386,-.25]],blush,.87,.043)
 strand([[.14,-.238],[.034,-.298],[-.063,-.254]],blush,.45,.028)
 dot(.409,-.087,ice,2.12,.049)
 dot(.568,-.061,pearl,.86,.062)
 dot(.559,-.052,gold,.87,.041)
 dot(.271,-.288,gold,1.45,.058)
 for(let i=0;i<190;i++){
  const a=rand()*tau,d=Math.sqrt(rand())
  dot(.233+.133*cos(a)*d,-.1+.118*sin(a)*d,pearl,.091,.021)
 }
 for(const s of [-1,1]){
  for(const [w,h] of [[.172,.159],[.102,-.087]]){
   const loop=[]
   for(let j=0;j<=24;j++){
    const a=j*tau/24
    loop.push([.642+s*w*((1-cos(a))*.5+.168*sin(a)),.331+h*((1-cos(a))*.5-.18*sin(a))])
   }
   strand(loop,h>0?[1,.58,.39]:gold,.88,.032,wing)
  }
 }
 dot(.642,.316,blush,1.46,.089,wing)
 dot(.642,.382,[1,.18,.25],.19,.328,wing)
 strand([[.621,.378],[.583,.495],[.563,.516]],pearl,.46,.019,wing)
 strand([[.663,.378],[.701,.495],[.721,.516]],pearl,.46,.019,wing)

 for(let i=0;i<1050;i++){
  const a=rand()*tau,r=.83+rand()*.67
  dot(cos(a)*r,sin(a)*r,rand()<.73?gold:pearl,.12+rand()**8*.78,.016+rand()**3*.035,mist)
 }
 for(let i=0;i<490;i++){
  const a=rand()*tau
  dot(cos(a),sin(a),rand()<.78?gold:ice,.047+rand()**9*.47,.023,rim)
 }
 for(let i=0;i<640;i++){
  const a=rand()*tau
  const band=i%3===0?rand():i%2
  dot((.665-.052*sin(PI*band))*cos(a),-.749+.043*sin(a)-band*.084,gold,.23+rand()**4*.75,.029,baseRing)
 }
 for(let i=0;i<560;i++){
  const x=rand()*2-1
  dot(x*.91,-.778+fuzz()*.057+.068*x*x,rand()<.2?ice:gold,.14+rand()**5*.68,.025)
 }
 dot(-.18,-.792,gold,.088,.47)
 dot(.732,.681,pearl,1.61,.45,glint)
 dot(-.79,-.593,gold,.62,.27,glint)
 for(let i=0;i<80;i++)dot(rand()*2-1,rand()*2-1,ice,rand()*.33,.027,snow)
 const geometry=new THREE.BufferGeometry()
 const data=new THREE.InterleavedBuffer(new Float32Array(lines),9)
 for(const [i,k] of ['position','tint','params'].entries())
  geometry.setAttribute(k,new THREE.InterleavedBufferAttribute(data,3,i*3))
 const dust=mount(new THREE.Points(geometry,new THREE.ShaderMaterial({
  uniforms:sharedHome,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,
  vertexShader:homeGLSL+`
   attribute vec3 params,tint;
   varying vec3 col;
   varying float kind;
   void main(){
    vec2 p=position.xy;
    float t=clock,h=lens.w,s=params.z,k=params.y;
    float phase=TAU*s;
    float f=sin(phase*31.+t*(1.4+s*2.1));
    float power=.81+.19*f;
    kind=0.;
    if(k==1.){
     p.x=.642+(p.x-.642)*(.83+.17*cos(t*5.6));
     p+=vec2(.043*cos(t*1.4),.043*sin(t*2.2));
     power*=1.+.32*h;
    }
    if(k==2.){
     float a=atan(p.y,p.x)+t*.088+sin(t*.27+phase)*.22;
     float r=mix(length(p),.988,h)+.041*f;
     p=vec2(cos(a),sin(a))*r;
     power*=.47+.53*pow(.5+.5*f,4.);
     power*=1.-.75*h;
    }
    if(k==3.){
     p*=1.+.015*f+(1.-h)*(.13+.31*position.z);
     power*=h;
    }
    if(k==4.){
     p+=vec2(.19*sin(phase),.078*f)*(1.-h);
     power*=.19+.81*h;
    }
    if(k==5.||k==7.)kind=6.;
    if(k==7.)power*=h*(.54+.46*f);
    if(k==6.){
     p.y=2.*fract(s+t*(.07+position.z*.074))-1.;
     power*=h*(1.-smoothstep(.71,.96,length(p)));
    }
    if(k<=1.){
     p.x+=sin(t*.66)*.016*(position.z-.5);
     p*=1.-.075*h;
    }
    float size=params.x*lens.y*unit;
    if(k!=5.&&k!=7.)size/=pow(approach.x,.21);
    gl_PointSize=max(1.42,size);
    col=tint*power*lens.z*min(1.,size*.97);
    gl_Position=place(p);
   }`,fragmentShader:snowFragment
 })),2)
 const size=()=>Math.max(24,uniforms.scale.value*innerHeight*.081)
 const enabled=()=>!target&&!openingLetter&&!memories.busy()&&
  (stage==='invite'||stage==='explore')&&uniforms.spread.value===0
 let near=false,gather=0,travel
 function aim(x,y,hand=false){
  const r=size(),dy=y-(innerHeight*(1-uniforms.base.value)-r*.83)
  const dist=Math.hypot(x-innerWidth*.5,dy)
  near=enabled()&&dist<r*1.46+(hand?18:5)
  const hit=near&&dist<r*1.14+(hand?16:3)
  canvas.classList.toggle('over-home',hit)
  return hit
 }
 function clear(){
  near=false
  canvas.classList.remove('over-home')
 }
 function enter(){
  clear()
  return new Promise(resolve=>{travel={elapsed:0,resolve}})
 }
 function reset(){
  clear();travel=null;gather=0
  uniforms.approach.value.set(1,0)
 }
 function update(dt){
  const u=uniforms
  const opacity=smooth(u.age.value,5.8,7.12)*(1-smooth(u.spread.value,0,.092))*(1-smooth(u.heart.value,0,.24))
  const moving=!!travel
  glass.visible=dust.visible=opacity>0
  if(near&&!enabled())clear()
  const focus=Number(moving||near)
  gather+=reduce.matches?focus-gather:(focus-gather)*(1-Math.exp(-dt*(focus?5.9:4.6)))
  // Use bounded frame deltas so compiling the game or hiding the tab
  // cannot skip the whole camera move.
  if(moving)travel.elapsed+=dt
  const f=moving?travel.elapsed/(reduce.matches?.24:2.06):0
  const push=reduce.matches?0:smooth(f,.16,1)
  const r=size()/innerHeight
  const zoom=1+push*(.335*Math.min(1,u.aspect.value)/r-1)
  const center=u.base.value+.83*r
  const cy=center+(.5-center)*push
  u.approach.value.set(zoom,cy-.83*r*zoom-u.base.value)
  lens.value.set(cy,r*zoom,opacity,gather)
  clock.value=reduce.matches?0:u.time.value
  if(f>=1&&travel.resolve){
   travel.resolve()
   travel.resolve=null
  }
 }
 return {aim,clear,enter,reset,update}
})()
