import {V,group,glow,shadow,smooth,sin,cos,PI} from './art.js'

// Only mesh geometry changes between LODs. Both rigs follow the same controllers
// so the contact points, including the scarf, do not jump during a camera move.
function actorRig(scene){
 const puppy=scene.getObjectByName('Husky'),butterfly=scene.getObjectByName('Butterfly')
 const joints={}
 const eyelid={value:0},glints=scene.getObjectByName('Husky_Glint')
 scene.traverse(o=>{
  if(o.isBone)joints[o.name]=o
  if(!o.isSkinnedMesh)return
  o.frustumCulled=false
  o.receiveShadow=true
  const m=o.material
  if(['Velvet','Fluff'].includes(m.name)){
   m.onBeforeCompile=shader=>{
    if(m.name==='Velvet'&&o.geometry.attributes.uv){
     shader.vertexShader='varying vec2 coat;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ncoat = uv;')
     shader.fragmentShader=`
      varying vec2 coat;
      float fibreNoise(vec2 p){
       vec2 i=floor(p), f=fract(p);
       f=f*f*(3.-2.*f);
       vec4 h=fract(vec4(i.x,i.x+1.,i.x,i.x+1.)*.1031+
                    vec4(i.y,i.y,i.y+1.,i.y+1.)*.1733);
       h=fract((h+19.19)*h*(h+21.17));
       return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y)-.5;
      }
     `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 lane=coat;
      lane.y+=.006*fibreNoise(lane*vec2(5.,19.));
      float px=fwidth(lane.y);
      float coarse=fibreNoise(lane*vec2(7.,61.))*(1.-smoothstep(.008,.023,px));
      float fine=fibreNoise(lane*vec2(21.,154.))*(1.-smoothstep(.004,.013,px));
      diffuseColor.rgb*=1.+.17*coarse+.37*fine;
     `)
    }
    // Hair card normals describe the underlying fur surface on both sides.
    if(m.name==='Fluff')shader.fragmentShader=shader.fragmentShader.replace(
     '#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal *= faceDirection;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 skyDir = mat3(viewMatrix)*normalize(vec3(6.,4.,-6.));
     float facing = pow(1.-clamp(abs(normal.z),0.,1.),1.93);
     float rim = smoothstep(-.29,.75,dot(normal,skyDir));
     float peach = smoothstep(-.04,.83,dot(normal,vec3(-.79,.61,0.)));
     outgoingLight += facing*(vec3(.05,.04,.08)+vec3(1.49,.654,.25)*(rim+peach));
     outgoingLight *= vec3(1.04,1.,.939);
     #include <opaque_fragment>
    `)
   }
  }
  if(o.name.startsWith('Butterfly_'))glasswingMaterial(o)
  if(m.name==='Sapphire'){
   m.metalness=0;m.roughness=.66
   // Reveal the fur beneath the lid, keeping the pupil round during a blink.
   m.onBeforeCompile=shader=>{
    shader.uniforms.eyelid=eyelid
    shader.vertexShader='varying vec2 eye;\n'+shader.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\neye = vec2(2.*uv.x-1.,1.-2.*uv.y);')
    shader.fragmentShader='varying vec2 eye; uniform float eyelid;\n'+shader.fragmentShader.replace(
     '#include <color_fragment>',`
      #include <color_fragment>
      float arc=.19-.35*eye.x*eye.x;
      float edge=abs(eye.y-arc*eyelid)-mix(1.04,.065,eyelid);
      if(edge>0.)discard;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.013,.029),smoothstep(-.12,-.045,edge));
     `)
   }
  }
 })
 for(const key of ['Spine','Skull','WeaveL3','Thorax','UpperL','LowerR','Petal','FeelerL','FeelerR','DewL','DewR','TarsusL','TarsusR']){
  if(!joints[key])throw new Error('Missing character joint '+key)
 }
 for(const obj of [...scene.children]){
  if(obj.isSkinnedMesh)(obj.name.startsWith('Husky_')?puppy:butterfly).add(obj)
 }
 const toes=[]
 for(const s of [1,-1]){
  const tip=joints[s===1?'FeelerL':'FeelerR']
  glow(tip,s*.336,.573,-.021,.30,0xffb252,.84)
  toes.push(group(joints[s===1?'TarsusL':'TarsusR'],s*.016-.164,-.264-.039*s,.064))
 }
 // The top edge at u=.875 is fully weighted to the last scarf bone.
 // Leave enough clearance for the new wings behind the puppy's cheek.
 const perch=group(joints.WeaveL3,.184,-.193,.203)
 return {puppy,butterfly,joints,perch,toes,eyelid,glints,nose:group(joints.Skull,1.118,.088,0)}
}
const limbs=['RearL','RearR','FrontL','FrontR']
const sides=['L','R']
function placeDog(dog,{joints:j,eyelid,glints},time,steps,sniff,sneeze,yaw,lookBack){
 const walking=steps!==null,cycle=walking?steps*2*PI/1.12:0
 const blink=Math.max(0,1-Math.abs((time+1)%4.2-2)*10)
 eyelid.value=smooth(Math.max(sneeze,blink))
 if(glints)glints.visible=eyelid.value<.52
 const breathe=sin(time*2.86)
 function ground(x,z){
  const p=dog.position
  if(p.z>1)return 0
  const u=p.x+x*cos(yaw)+z*sin(yaw)
  return Math.max(0,Math.min(1,(3.55-Math.abs(u))/.88))-p.y
 }
 const slope=ground(.432,0)-ground(-.52,0)
 const pitch=.41*slope,hop=(walking?.044*Math.abs(sin(cycle)):.011*breathe)+.227*Math.abs(slope)
 j.Spine.rotation.z=pitch
 j.Spine.position.y=.92+hop
 // The tentative sniff in the puzzle stops at .56. Reserve the raised
 // paw and three-quarter turn for the moment she touches his nose.
 const curiosity=smooth(Math.max(0,(sniff-.57)/.43))
 dog.rotation.y=yaw-.161*curiosity
 j.Skull.rotation.set(.052*sin(time*1.32)+.068*lookBack+.097*curiosity,
  .035*cos(time*1.43)-.537*lookBack-.092*curiosity,
  .109+.011*breathe+.043*sin(time*1.65)+.259*sniff-sneeze*.47-.27*pitch)
 j.Plume.rotation.set(.072*breathe,.236*sin(time*(walking?10:5.3)),.067*cos(time*4.4))
 for(const [i,side] of sides.entries()){
  const s=i?-1:1
  const twitch=smooth(1-Math.abs((time+1.7*i)%4.87-2.15)*4)
  j['Ear'+side].rotation.x=s*(.063+.118*twitch+.067*sniff)
  j['Ear'+side].rotation.z=.09*twitch-.151*sneeze+.051*sin(time*3+i)
  for(let k=0;k<4;k++){
   const bone=j['Weave'+side+k],phase=3.52*time-1.04*k+i*.81
   bone.rotation.z=.081*sin(phase)-.006*s
   bone.rotation.y=.044*cos(phase+.82)
  }
 }
 for(const [i,id] of limbs.entries()){
  const leg=j[id],t=cycle+(i===1||i===2?PI:0)
  const lift=walking?Math.max(0,cos(t)):0
  const swing=walking?.312*sin(t):0
  const x=i<2?-.52:.432
  const rise=ground(x+.28*swing,leg.position.z)
  const paw=id==='FrontR'?curiosity:0
  leg.rotation.z=swing-pitch*.83+.9*paw
  leg.position.y=-.116+.117*lift+rise*cos(pitch)-x*sin(pitch)-hop+.188*paw
  j['Paw'+id].rotation.z=-.75*swing-.16*lift-1.55*paw
 }
}
function glasswingMaterial(mesh){
 const m=mesh.material
 if(m.name==='Filigree'){
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float shine=pow(max(0.,dot(normal,normalize(vec3(-.23,.41,.91)))),6.);
    outgoingLight+=vec3(.93,.65,.48)*shine;
    #include <opaque_fragment>
   `)
  }
 }
 if(m.name==='PeachFuzz'||m.name==='Apricot'){
  m.onBeforeCompile=shader=>{
   if(m.name==='PeachFuzz')shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\nnormal *= faceDirection;')
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.-abs(normal.z),2.6);
    outgoingLight=outgoingLight*.65+diffuseColor.rgb*vec3(.419,.308,.276)
                 +edge*vec3(.49,.247,.123);
    #include <opaque_fragment>
   `)
  }
 }
 if(m.name==='Crystal'){
  m.transparent=true;m.opacity=.9;m.depthWrite=false
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=smoothstep(.29,.82,1.-abs(normal.z));
    float caustic=pow(max(0.,dot(normal,normalize(vec3(.42,-.73,.61)))),12.);
    outgoingLight+=vec3(1.,.76,.39)*(rim+caustic);
    diffuseColor.a=.5+.49*max(rim,caustic);
    #include <opaque_fragment>
   `)
  }
  mesh.renderOrder=3
 }
 if(m.name!=='Silk')return
 mesh.renderOrder=2
 m.depthWrite=false;m.transparent=true;m.opacity=.68;m.forceSinglePass=true
 m.onBeforeCompile=shader=>{
  // Material coordinates stick to the wing through both bends. Neighbouring
  // facets reflect different parts of the sky as the wing turns.
  shader.vertexShader='varying vec2 vein;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>','#include <begin_vertex>\nvein=vec2(uv.x,1.-uv.y);')
  shader.fragmentShader='varying vec2 vein;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
    vec2 cut=mat2(1.,.26,-.34,1.)*vein*vec2(8.,12.);
    cut+=.18*sin(cut.yx*1.72);
    vec2 cell=floor(cut);
    float facet=step(1.,fract(cut.x)+fract(cut.y));
    float angle=fract(dot(cell,vec2(.376,.716))+.37*facet);
    vec2 f=fract(cut);
    float bevel=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
    float glint=pow(max(0.,cos(6.283*angle+normal.x*4.+normal.y*3.)),8.)
               *(.21+.79*smoothstep(.0,.28,bevel));
    float fresnel=pow(1.-abs(normal.z),2.);
    float edge=smoothstep(.38,1.62,length(vein));
    outgoingLight=outgoingLight*.46+diffuseColor.rgb*.54;
    outgoingLight+=vec3(.31,.19,.17)*(glint+fresnel)+vec3(.107,.022,.046);
    diffuseColor.a=clamp(.28+.44*edge+.16*glint+.27*fresnel,.28,.91);
    #include <opaque_fragment>
   `)
 }
}
function placeWings(j,t,land,perch){
 const phase=t*(land?4.3:9)
 j.Petal.rotation.set(.036*sin(t*3)-.106*perch,.106+.082*sin(t*1.96)-.602*perch,-.053*cos(t*2.47)-.308*perch,'YXZ')
 for(const [i,side] of sides.entries()){
  const sign=i?-1:1
  // Tuck the feet behind the abdomen in flight and level them for landing.
  const foot=j['Tarsus'+side]
  foot.rotation.set(land?0:1.04,0,land?.36*(1-perch):.512+.049*sin(phase),'XZY')
  foot.scale.setScalar(land?1:.71)
  const flap=sign*((land?.391:.375)+(land?.21:.435)*sin(phase))
  const fold=i?-2.19-.083*cos(phase):.11+.092*sin(phase)
  j['Feeler'+side].rotation.z=sign*(.052*sin(t*4.31+i*.59)+.035*perch)
  j['Dew'+side].rotation.z=.089*sin(phase-.9)-.147*perch
  for(const id of ['Upper','Lower']){
   const rear=id==='Lower'
   const bone=j[id+side]
   bone.rotation.order='ZXY'
   bone.rotation.z=-.417*perch+(rear?sign*(-.042+.043*cos(phase)):0)
   bone.rotation.y=flap*(1-perch)+fold*perch+(rear?sign*(.128+.081*sin(phase-.68)):0)
   j[id+'Tip'+side].rotation.y=sign*.087*sin(phase-.91)
  }
 }
}
export async function loadActors(world){
 let loader
 async function load(file){
  const url=new URL('./models/'+file+'.glb',import.meta.url)
  const cancel=new AbortController()
  const timeout=setTimeout(()=>cancel.abort(),file==='stage'?8000:30000)
  let buffer
  try{
   const response=await fetch(url,{signal:cancel.signal})
   if(!response.ok)throw new Error(file+' '+response.status)
   buffer=await response.arrayBuffer()
  }finally{clearTimeout(timeout)}
  const {scene}=await loader.parseAsync(buffer,new URL('.',url).href)
  return actorRig(scene)
 }
 let stage
 try{
  loader=(await import('./models/loader.js')).loader
  stage=await load('stage')
 }catch(error){
  console.warn('Using built-in characters',error)
  return (await import('./friends.js')).friends(world)
 }
 const dog=group(world),fly=group(world),shade=shadow(world,0,0,0,2.43,1.38,.65)
 const aura=glow(fly,0,.15,-.06,3.44,0xff8597,.58)
 const scarf=group(dog)
 const left=V(),right=V(),origin=V()
 let portrait,requested=false,tier=stage
 function attach(rig){
  dog.add(rig.puppy)
  fly.add(rig.butterfly)
  rig.puppy.visible=rig.butterfly.visible=rig===stage
 }
 attach(stage)
 function closeUp(near,phase){
  if(!requested&&phase>=1){
   requested=true
   load('portrait').then(rig=>{attach(rig);portrait=rig})
    .catch(e=>console.warn('Using stage detail',e))
  }
  const target=near&&portrait?portrait:stage
  if(tier===target)return
  tier.puppy.visible=tier.butterfly.visible=false
  tier=target
  tier.puppy.visible=tier.butterfly.visible=true
 }
 function animate(t,steps,sniff,sneeze,yaw,lookBack){
  placeDog(dog,tier,t,steps,sniff,sneeze,yaw,lookBack)
  tier.perch.getWorldPosition(scarf.position)
  dog.worldToLocal(scarf.position)
  shade.position.copy(dog.position);shade.position.y+=.053
  shade.rotation.z=yaw
 }
 function flap(t,land,yaw,perch){
  fly.rotation.set(0,yaw+(land?.12-.35*perch:-.12),(land?.15+.394*perch:.122)+sin(t*2)*.039,'YXZ')
  placeWings(tier.joints,t,land,perch)
  aura.material.opacity=.318+.102*sin(t*3)
 }
 function footOffset(){
  // Follow the actual animated points of contact through the camera move.
  tier.toes[0].getWorldPosition(left)
  tier.toes[1].getWorldPosition(right)
  return left.lerp(right,.5).sub(fly.getWorldPosition(origin))
 }
 return {
  dog:{root:dog,animate,scarf,get nose(){return tier.nose},closeUp},
  fly:{root:fly,animate:flap,offset:footOffset}
 }
}
