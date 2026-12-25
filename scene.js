const $=s=>document.querySelector(s),canvas=$('#tree')
const R=new THREE.WebGLRenderer({canvas,alpha:true})
const scene=new THREE.Scene(),view=new THREE.Camera(),post=new THREE.Scene()
const hdr=R.capabilities.isWebGL2&&R.extensions.has('EXT_color_buffer_float')
const layer=new THREE.WebGLRenderTarget(1,1,{
 type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:false,
 generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
})
const uniforms={layer:{value:layer.texture},mouth:{value:new THREE.Vector2(0,.5)}}
uniforms.approach={value:new THREE.Vector2(1,0)}
for(const key of ['time','age','turn','spread','heart','unit','aspect','scale','base','density'])uniforms[key]={value:0}
const cloud=winterCloud()
const points=new THREE.Points(cloud.geometry,new THREE.ShaderMaterial({
 uniforms,vertexShader:snowVertex,fragmentShader:snowFragment,
 transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false
}))
points.frustumCulled=false
scene.add(points)
const screen=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
 uniforms,vertexShader:quadVertex,fragmentShader:finish,depthTest:false,depthWrite:false,
 transparent:true,premultipliedAlpha:true,
 extensions:{shaderTextureLOD:true}
}))
screen.frustumCulled=false
post.add(screen)
let quality=1,handScale=1
function setHandScale(scale){
 if(scale===handScale)return
 handScale=scale
 resize()
}
function resize(){
 const a=innerWidth/innerHeight,u=uniforms
 const ratio=Math.min(Math.max(1.35,devicePixelRatio),2.4,Math.sqrt(3500000/(innerWidth*innerHeight)))
 R.setPixelRatio(ratio*(.74+.26*quality)*handScale)
 R.setSize(innerWidth,innerHeight,false)
 layer.setSize(canvas.width,canvas.height)
 u.unit.value=canvas.height;u.aspect.value=a
 u.scale.value=Math.min(.59,a*1.015)
 u.base.value=.49-u.scale.value*.535
 u.density.value=Math.pow(quality,-.8)
 updateParticles()
}
function updateParticles(){
 if(opened===null)cloud.geometry.setDrawRange(cloud.invitation,cloud.fixed-cloud.invitation)
 else cloud.geometry.setDrawRange(0,cloud.fixed+Math.floor(cloud.detail*quality))
}
const start=performance.now()
let opened=null,target=0,rotation=0,openingLetter=false,last=start,frames=0,check=start
let spreadStart=0,spreadFrom=0
function changeWorld(on){
 spreadStart=performance.now()
 spreadFrom=uniforms.spread.value
 target=Number(on)
}
resize();addEventListener('resize',resize)
function render(now){
 if(stage==='encounter')return
 const elapsed=now-last,dt=Math.min(.1,elapsed/1000),u=uniforms
 if(active&&elapsed<(handScale<1?40:16)){requestAnimationFrame(render);return}
 // A slow shader compile or a suspended tab must not skip the fountain.
 if(opened!==null&&u.age.value<5.6)opened+=Math.max(0,elapsed-120)
 last=now;u.time.value=(now-start)/1000
 // Keep the illuminated box in the framebuffer while the actual tree particles launch.
 let overBox=false
 if(opened===null||now-opened<1800){
  overBox=gift.draw(now,dt)
  if(opened===null){
   if(!gift.ready(now)){
    requestAnimationFrame(render)
    return
   }
   begin(now)
  }
 }
 const age=u.age.value=Math.max(0,(now-opened)/1000)
 $('header').style.opacity=Math.max(0,Math.min(1,(age-5.65)/1.25,(14-age)/2,1-u.spread.value*4))
 u.turn.value=rotation+age*.055
 const duration=target?3900:openingLetter?820:2000
 const f=THREE.MathUtils.smoothstep((now-spreadStart)/duration,0,1)
 u.spread.value=spreadFrom+(target-spreadFrom)*f
 advanceStory(age)
 u.heart.value+=(Number(openingLetter)-u.heart.value)*(1-Math.exp(-dt*3.6))
 treeHome.update(dt)
 frames++
 if(now-check>2400){
  if(age>2&&frames*1000/(now-check)<29&&quality>.36&&!document.hidden){
   quality=Math.max(.36,quality*.68);resize()
  }
  check=now;frames=0
 }
 if(u.spread.value<1){
  R.setRenderTarget(layer)
  R.render(scene,view)
  R.setRenderTarget(null)
  R.autoClear=!overBox
  R.render(post,view)
  R.autoClear=true
 }else R.clear()
 solar.draw(dt)
 requestAnimationFrame(render)
}
