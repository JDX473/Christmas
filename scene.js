const $=s=>document.querySelector(s),canvas=$('#tree')
const R=new THREE.WebGLRenderer({canvas,alpha:true})
const scene=new THREE.Scene(),view=new THREE.Camera(),post=new THREE.Scene()
const hdr=R.capabilities.isWebGL2&&R.extensions.has('EXT_color_buffer_float')
const layer=new THREE.WebGLRenderTarget(1,1,{
 type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthBuffer:false,
 generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
})
const uniforms={layer:{value:layer.texture}}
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
 extensions:{shaderTextureLOD:true}
}))
screen.frustumCulled=false
post.add(screen)
let quality=1
function resize(){
 const a=innerWidth/innerHeight,u=uniforms
 const ratio=Math.min(Math.max(1.35,devicePixelRatio),2.4,Math.sqrt(3500000/(innerWidth*innerHeight)))
 R.setPixelRatio(ratio*(.74+.26*quality))
 R.setSize(innerWidth,innerHeight,false)
 layer.setSize(canvas.width,canvas.height)
 u.unit.value=canvas.height;u.aspect.value=a
 u.scale.value=Math.min(.59,a*1.015)
 u.base.value=.49-u.scale.value*.535
 u.density.value=Math.pow(quality,-.8)
 cloud.geometry.setDrawRange(0,cloud.fixed+Math.floor(cloud.detail*quality))
}
resize();addEventListener('resize',resize)
const start=performance.now()
let opened=start,target=0,rotation=0,openingLetter=false,last=start,frames=0,check=start
function render(now){
 const dt=Math.min(.1,(now-last)/1000),u=uniforms
 last=now;u.time.value=(now-start)/1000;u.age.value=(now-opened)/1000
 $('header').style.opacity=Math.min(1,Math.max(0,(u.age.value-4.75)/1.25))
 u.turn.value=rotation+u.time.value*.055
 u.spread.value+=(target-u.spread.value)*(1-Math.exp(-dt*3))
 u.heart.value+=(Number(openingLetter)-u.heart.value)*(1-Math.exp(-dt*3.6))
 R.setRenderTarget(layer)
 R.render(scene,view)
 R.setRenderTarget(null)
 R.render(post,view)
 frames++
 if(now-check>2400){
  if(frames*1000/(now-check)<29&&quality>.36&&!document.hidden){
   quality=Math.max(.36,quality*.68);resize()
  }
  check=now;frames=0
 }
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
