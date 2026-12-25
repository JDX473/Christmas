import {PI,sin,cos,V,add,group,glow,clamp,smooth,texture} from './art.js'
import {journey,actions,read,save} from './journey.js?v=chapter-2'
import {chapters,chapterEnding} from './chapters.js'
import {step} from './puzzles.js'
import {buildCastle} from './castle.js'
import {loadActors} from './actors.js'
import {pairs,pads,joined,walk,tilt,slot,nextAction} from './route.js'

const vec=p=>V(...p)
const names={left:'左侧星钉',right:'右侧星钉',plate:'爪印踏板',handle:'转动冰桥',rightPad:'右侧台阶',home:'蝴蝶',door:'花环门'}
const hints={
 left:'轻拖天空，试着拼好雪花',plate:'雪花合拢了，去踩爪印吧',
 handle:'转动金色把手，唤醒冰桥',rightPad:'点亮对岸的脚印',
 right:'最后一段路，藏在蝶翼里',home:'路通了，轻触蝴蝶',
 door:'绕了这么远，终于走到你身边。'
}
const clues={left:'点左边的金星，转到雪花合拢的位置',right:'点右边的金星，让两片翅膀合在一起',
 plate:'轻触台阶顶端的爪印',handle:'轻触冰桥中央的金色把手',rightPad:'轻触桥那头的脚印',home:'轻触蝴蝶，走向她'}
function particles(world){
 const g=new THREE.BufferGeometry(),n=490
 const a=new THREE.BufferAttribute(new Float32Array(n*3),3)
 const colors=new THREE.BufferAttribute(new Float32Array(n*3),3)
 const seed=Array.from({length:n},(_,i)=>{
  colors.setXYZ(i,1,i<350?1:.76,i<350?1:.29)
  return [Math.random(),Math.random(),Math.random()]
 })
 g.setAttribute('position',a);g.setAttribute('color',colors)
 const map=texture(48,48,c=>{
  const f=c.createRadialGradient(24,24,0,24,24,24)
  f.addColorStop(0,'white');f.addColorStop(.34,'white');f.addColorStop(1,'#ffffff00')
  c.fillStyle=f;c.fillRect(0,0,48,48)
 })
 const m=new THREE.PointsMaterial({size:3.5,map,transparent:true,opacity:.9,vertexColors:true,depthWrite:false})
 const dots=add(world,new THREE.Points(g,m))
 dots.frustumCulled=false
 const source=V()
 let born=-10
 function update(t,where,zoom){
  m.size=3.5+zoom*1.9
  for(let i=0;i<n;i++){
   const [u,v,w]=seed[i]
   if(i<350){
    const h=((v+.037*t*(.43+w))%1)
    a.setXYZ(i,(u-.5)*42+sin(t*.64+v*30),14-h*27,w*17-8)
   }else if(i<390){
    const f=(w+t*.61)%1
    a.setXYZ(i,where.x+sin(u*63)*v*.94*f,where.y-f*1.53,where.z+cos(u*63)*f*v*.7)
   }else{
    const dt=t-born
    if(dt>=0&&dt<1.36)a.setXYZ(i,source.x+(u-.5)*6*dt,source.y+v*4.8*dt-3.8*dt*dt,source.z+(w-.5)*5*dt)
   }
  }
  g.setDrawRange(0,t>=born&&t-born<1.36?n:390)
  a.needsUpdate=true
 }
 return {update,burst:(t,v)=>{born=t;source.copy(v)}}
}
function levelView(){
 const el=document.createElement('section')
 el.id='encounter';el.setAttribute('aria-label','归途 · 第一章 相遇')
 el.innerHTML=`
  <div class="dusk"></div>
  <canvas aria-label="转动外圈金星，让小狗走到蝴蝶身边" tabindex="0"></canvas>
  <div class="enc-title"><i>✦</i> <span></span> <i>✦</i></div>
  <div class="enc-top">
   <div>
   <button class="round" data-action="exit" aria-label="返回圣诞树" title="返回圣诞树"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
   <button class="round" data-action="chapters" aria-label="选择章节" title="选择章节" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
   <nav hidden aria-label="选择章节">${chapters.slice(1).map((title,i)=>'<button data-action="chapter'+(i+1)+'">'+title+'</button>').join('')}</nav>
   </div>
   <div>
    <button class="round" data-action="hand" aria-label="手势体验" title="手势体验"><svg viewBox="0 0 24 24"><path d="M7 14V6a1.5 1.5 0 013 0v5-7a1.5 1.5 0 013 0v7-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7a7 7 0 01-12.7 4.2l-4-6a1.6 1.6 0 012.5-2Z"/></svg></button>
    <button class="round" data-action="reset" aria-label="重新开始" title="重新开始"><svg viewBox="0 0 24 24"><path d="M3.5 10A8.5 8.5 0 112 15M3.5 4v6H10"/></svg></button>
   </div>
  </div>
  <div class="enc-choice" hidden>
   <div class="enc-heading">
    <div class="enc-name"><span>归途</span></div>
    <div id="enc-saved"></div>
   </div>
   <div class="enc-paths">
    <button data-action="continue" aria-describedby="enc-saved">继续旅程</button>
    <button data-action="restart" aria-describedby="enc-restart">重新出发</button>
   </div>
   <small id="enc-restart">重新出发会重置进度，保留已解锁章节</small>
  </div>
  <div class="enc-copy"><div class="enc-line" role="status"></div>
   <button class="enc-link" hidden></button>
  </div>`
 for(const [id,label] of Object.entries({...names,...actions})){
  const b=document.createElement('button');b.className='hit'
  b.dataset.action=id;b.setAttribute('aria-label',label)
  el.append(b)
 }
 return el
}
export async function createEncounter({leave,toggleHand,handEnabled}){
 const el=levelView(),find=s=>el.querySelector(s),canvas=find('canvas')
 const caption=find('.enc-line'),link=find('.enc-link'),buttons={}
 el.querySelectorAll('[data-action]').forEach(b=>buttons[b.dataset.action]=b)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const world=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,120)
 world.fog=new THREE.Fog(0xf4dcff,49.7,66)
 world.add(new THREE.HemisphereLight(0xf5f4ff,0xe0b6f5,1.62))
 const keyLight=add(world,new THREE.DirectionalLight(0xffe5cb,1.59),-6,15,8)
 add(world,new THREE.DirectionalLight(0xffe1bb,1.72),6,4,-6)
 keyLight.castShadow=true
 Object.assign(keyLight.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:.5,far:50})
 keyLight.shadow.camera.updateProjectionMatrix()
 keyLight.shadow.mapSize.set(1024,1024)
 keyLight.shadow.bias=-.00042;keyLight.shadow.normalBias=.028
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap
 const first=group(world),castle=buildCastle(first),{dog,fly}=await loadActors(world),snow=particles(world)
 // The architecture and the sun stay fixed. Bake their shadows once, leaving
 // the player with a separate contact shadow that follows the stair treads.
 for(const obj of [dog.root,fly.root,castle.bridge,castle.bell,castle.plate]){
  obj.traverse(o=>{o.castShadow=false})
 }
 renderer.shadowMap.needsUpdate=true
 const beacon=glow(first,0,0,0,2.28,0xffc245)
 const pawPrint=texture(128,128,c=>{
  c.fillStyle='white'
  for(const [x,y,r] of [[64,83,32],[17,55,11],[45,29,13],[83,29,13],[111,55,11]]){
   c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
  }
 })
 const crossing=add(first,new THREE.Sprite(new THREE.SpriteMaterial({map:pawPrint,color:0xffbd4a,depthTest:false})),...pads.right)
 crossing.scale.setScalar(.82);crossing.renderOrder=3
 const crossingGlow=glow(first,0,0,0,2.4,0xfff6e2,.94)
 const viewAt=V(),eye=V(),flyHome=V(7.69,3.39,2),flyTo=V()
 const footmarks=[],footGeometry=new THREE.PlaneGeometry(.57,.68)
 for(let i=0;i<8;i++){
  const m=new THREE.Mesh(footGeometry,new THREE.MeshBasicMaterial({
   map:pawPrint,color:0xcd7432,transparent:true,depthWrite:false
  }))
  m.scale.setScalar(.35);m.rotation.set(-PI/2,PI/2,0,'YXZ')
  first.add(m);footmarks.push(m)
 }
 // Keep hit areas still while the paw and butterfly float inside them.
 const landmarks={plate:vec(pads.plate),handle:V(0,1.21,0),rightPad:vec(pads.right),home:flyHome.clone(),door:V(7.22,7.64,-1.49),left:V(),right:V()}
 landmarks.rightPad.y=1.31
 const hoverOffset=V(1.035,.791,-.59)
 castle.studs.forEach((o,i)=>o.getWorldPosition(i?landmarks.right:landmarks.left))
 const settled=[pads.start,pads.plate,pads.plate,pads.right,pads.home]
 let phase=0,yaw=0,time=0,last=0,task=null,drag=null,playing=false,frame=0,idle=0,notice='',until=0
 let scale=1,zoom=0,bridgeAngle=0,pressed=0,hintAt=0,lastFoot=-1
 const expected=()=>nextAction(phase,yaw)
 const busy=()=>task||drag
 const sides={left:-1,right:1}
 const picker=find('nav'),choice=find('.enc-choice')
 let resumeChapter=1
 const previous=read('unlocked')
 let chapter=1,unlocked=[2,3].includes(previous)?previous:read(1)===4?2:1
 const trip=journey({world,cam,dog,fly,snow,el,buttons,caption,footer,reduce,unlock})
 function footer(done,help){
  el.classList.toggle('end',done)
  link.hidden=!(done||help)
  if(link.hidden)return
  const ending=done?chapterEnding(chapter):null
  const action=ending?.action??'help',label=ending?.label??'让蝴蝶带路'
  if(link.dataset.action!==action)link.dataset.action=action
  if(link.textContent!==label)link.textContent=label
  return action
 }
 function unlock(id){
  unlocked=Math.max(unlocked,id)
  save('unlocked',unlocked)
  buttons.chapters.hidden=unlocked===1
  for(let i=1;i<=3;i++){
   buttons['chapter'+i].hidden=i>unlocked
   buttons['chapter'+i].setAttribute('aria-current',String(i===chapter))
  }
 }
 function menu(open){
  picker.hidden=!open
  buttons.chapters.setAttribute('aria-expanded',String(open))
 }
 function action(name,duration,extra={}){
  task={name,at:time,duration:reduce?Math.min(duration,.35):duration,...extra}
  el.dataset.task=name
  notice='';idle=time
 }
 function start(resume,id=chapter){
  if(chapter!==id&&!reduce){
   canvas.animate([{opacity:.08},{opacity:1}],{duration:630,easing:'ease-out'})
  }
  chapter=id
  menu(false);unlock(id);save('chapter',id)
  first.visible=id===1
  find('.enc-title span').textContent=chapters[id]
  el.dataset.chapter=id
  el.dataset.task='loading';delete el.dataset.view
  el.setAttribute('aria-label','归途 · '+chapters[id])
  canvas.setAttribute('aria-label',['','转动外圈金星，让小狗走到蝴蝶身边','转动三层星盘，让星光从左传到右','转动三座弯桥，接通回家的红线'][id])
  world.fog.color.set([0,0xf4dcff,0x394486,0xffb597][id])
  world.fog.near=id===1?49.7:52;world.fog.far=68
  keyLight.color.set(id===2?0xfff1dd:0xffdcc4)
  renderer.shadowMap.needsUpdate=true
  el.style.setProperty('--dusk',id===3?'1':'0')
  link.hidden=true
  delete link.dataset.action
  link.textContent=''
  el.querySelectorAll('.hit').forEach(b=>b.hidden=true)
  phase=0
  notice='';until=idle=time=hintAt=last=0
  drag=task=null;lastFoot=-1;zoom=0;yaw=0
  el.classList.remove('dragging','end','closeup')
  el.querySelectorAll('.aimed').forEach(b=>b.classList.remove('aimed'))
  trip.start(id,resume)
  if(id!==1)return
  const saved=read(1)
  if(resume&&[1,2,3,4].includes(saved))phase=saved
  if(phase===4)zoom=.905
  save(1,phase)
  pressed=phase>0?1:0;bridgeAngle=phase>1?PI/2:0
  dog.root.position.copy(vec(settled[phase]))
  fly.root.position.copy(flyHome)
  footmarks.forEach(m=>m.visible=false)
  if(!phase&&!reduce)action('intro',4.7)
 }
 function say(message,duration=2.35){
  notice=message;until=time+duration
 }
 function rotate(to){
  const distance=Math.abs(to-yaw)
  if(distance<1e-6){
   yaw=to;idle=time
   if(expected()==='plate'||expected()==='home')ripple(vec((phase?pairs.wing:pairs.snow)[0]))
   return
  }
  action('camera',Math.min(.57,distance)+distance*.34,{from:yaw,to})
 }
 function ripple(position){
  snow.burst(time,position)
 }
 function act(id){
  if(id==='exit'){leave();return}
  if(id==='hand'){
   toggleHand()
   buttons.hand.setAttribute('aria-pressed',String(handEnabled()))
   return
  }
  if(!choice.hidden){
   if(id==='continue')launch(resumeChapter)
   if(id==='restart'){
    // Later chapters normally resume their own puzzle even after finishing the previous one.
    save(2,null);save(3,null)
    launch(1,false)
   }
   return
  }
  if(id==='reset'){start(false);return}
  if(id==='chapters'){menu(picker.hidden);return}
  if(/^chapter[123]$/.test(id)){
   const dest=Number(id.at(-1))
   if(dest<=unlocked)start(true,dest)
   return
  }
  if(id==='next'||id==='return'){
   if(!el.classList.contains('end')||link.hidden)return
   const {next}=chapterEnding(chapter)
   if(next===null)leave()
   else start(true,next)
   return
  }
  if(chapter>1){trip.act(id,time);return}
  if(task?.name==='intro'){
   task=null;yaw=0;idle=time
   if(!id||id==='skip')return
  }
  if(busy())return
  if(phase===4){if(id==='door')act('next');return}
  if(id==='help'){id=expected()}
  if(id in sides){
   const goal=sides[id]*slot
   rotate(yaw===goal?0:goal)
   return
  }
  if(id==='door'){say('等我们相遇，门就会打开');return}
  if(id!==expected()){
   if(id==='handle'&&!phase){hintAt=time;say('小爪印可以解开桥锁');return}
   if(id)say(hints[expected()])
   return
  }
  if(id==='plate')action('snow',2.25)
  if(id==='handle')action('turn',1.26)
  if(id==='rightPad')action('bridge',2.93)
  if(id==='home')action('wing',1.72)
 }
 function animateTask(){
  if(!task)return
  const {name,at,duration,from,to}=task
  const f=clamp((time-at)/duration),k=smooth(f)
  if(name==='camera')yaw=from+(to-from)*k
  if(name==='intro')yaw=-.22*sin(PI*f)**2
  if(name==='turn')bridgeAngle=k*PI/2
  if(name==='ending'){
   zoom=smooth(f*4.4)*(1-.095*smooth((f-.63)/.37))
   yaw=slot*(1-smooth(f*2.85))
  }
  if(f<1)return
  task=null;idle=time
  if(name==='intro')yaw=0
  if(name==='camera'){
   yaw=to
   if([0,3].includes(phase)){
    const pair=phase?pairs.wing:pairs.snow
    if(joined(pair,yaw))ripple(vec(pair[0]))
   }
  }
  if(name==='snow'){phase=1;ripple(landmarks.plate)}
  if(name==='turn'){phase=2;ripple(landmarks.handle)}
  if(name==='bridge'){phase=3;ripple(landmarks.rightPad)}
  if(name==='wing'){
   phase=4;unlock(2);action('ending',9)
   ripple(vec(pads.home))
  }
  if(name==='ending'){zoom=.905;yaw=0}
  if(['snow','turn','bridge','wing'].includes(name))save(1,phase)
 }
 function characters(dt){
  const story=task?.name
  const f=task?clamp((time-task.at)/task.duration):0
  const travel=['snow','bridge','wing'].includes(story)
  const d=dog.root.position
  if(!travel)d.copy(vec(settled[phase]))
  let steps=null
  if(travel){
   const fraction=f*.55+smooth(f)*.45
   d.set(...walk(story,fraction))
   steps=({snow:3.35,bridge:6.05,wing:1.8})[story]*fraction
   const index=Math.floor(steps/.48)
   if(index!==lastFoot){
    const mark=footmarks[index%footmarks.length]
    mark.visible=true;mark.position.copy(d);mark.position.y+=.052
    mark.position.z+=(index%2?.18:-.18);mark.userData.at=time;lastFoot=index
   }
  }
  for(const m of footmarks){
   if(m.visible){
    m.material.opacity=clamp(1-(time-m.userData.at)/1.7)*.72
    if(!m.material.opacity)m.visible=false
   }
  }
  const end=phase===4,ending=story==='ending'
  const e=ending?f:1
  const sniff=end?smooth(e*6)-1.33*smooth((e-.43)*3):story==='intro'?.55*Math.sin(f*PI):0
  const sneeze=ending?Math.max(0,1-Math.abs(f-.31)*26):0
  if(story==='intro'){
   d.x+=.62*smooth(f*3)-.62*smooth((f-.64)*3)
   steps=d.x+7.72
  }
  dog.animate(time,steps,sniff+(phase===3?.56*(story==='wing'?1-f:1):0),sneeze,.57*yaw-.39,end?smooth((e-.43)*3):0)
  const player=fly.root
  player.scale.setScalar(end?1-.39*smooth(e*5):1)
  fly.animate(time,end,yaw,end?smooth(e*5)*(1-smooth((e-.28)*6)):0)
  // Leave room for the pup as the right stair and balcony come into alignment.
  const hover=phase===3?(story==='wing'?1-smooth(f):1):story==='bridge'?smooth((f-.6)*2.5):0
  landmarks.home.copy(flyHome).addScaledVector(hoverOffset,hover)
  flyTo.copy(landmarks.home);flyTo.y+=.14*sin(time*2.75)
  if(story==='intro'){
   const a=1-smooth(f*2.5)
   flyTo.y+=a*4.3;flyTo.x+=sin(f*PI*4)*a*1.31
  }else if(end){
   const atNose=dog.nose.getWorldPosition(V()),atScarf=dog.scarf.getWorldPosition(V())
   const lift=smooth((e-.28)*6),rest=smooth((e-.5)*5.5)
   const contact=fly.offset()
   flyTo.lerp(atNose.sub(contact),smooth(e*5))
   flyTo.lerp(atScarf.sub(contact),smooth((e-.355)*3.16))
   const loop=lift*(1-rest)
   flyTo.y+=1.26*loop
   flyTo.x+=loop*.46*cos(12*e)
   flyTo.z+=loop*.53*sin(12*e)
  }else if(time-idle>=35&&!task&&phase<4){
   const guide=landmarks[expected()]
   if(guide!==landmarks.home){
    const u=((time-idle-35)%12)/5
    const blend=sin(PI*clamp(u))**2
    flyTo.lerp(guide,blend);flyTo.y+=blend*.95
   }
  }
  player.position.copy(flyTo)
  pressed+=(Number(phase>=1)-pressed)*(1-Math.exp(-dt*9))
  castle.plate.position.y=1-.107*pressed
  castle.bridge.rotation.y=PI/2-bridgeAngle
  castle.handle.visible=phase<2
  castle.bell.rotation.z=story==='turn'||ending?.39*sin(time*5):.028*sin(time)
  castle.bellGlow.material.opacity=.24+pressed*.53
  castle.doorLight.material.opacity=end?.95:.32
  castle.destination.material.opacity=end?.08:.37+.2*sin(2.8*time)
  castle.icicles.scale.y=Math.max(.001,1-smooth(zoom*1.3))
  crossing.visible=crossingGlow.visible=phase===2&&story!=='bridge'
  crossing.position.y=landmarks.rightPad.y+.1*sin(time*3.1)
  crossingGlow.position.copy(crossing.position)
  for(const name of ['snow','wing']){
   const lit=joined(pairs[name],yaw)
   for(const {half,symbol} of castle.signs[name]){
    half.material.color.set(lit?0xffb616:0xce7625)
    symbol.visible=(name==='snow'?phase===0:phase===3)&&name!==story
    if(!symbol.visible)continue
    symbol.rotation.set(-tilt,yaw,0,'YXZ')
    symbol.material.color.set(lit?0xfff6c1:0xffce67)
    symbol.material.opacity=lit?1:.9+.1*sin(3*time)
    symbol.scale.setScalar((lit?1.22:1)*Math.max(1,Math.min(1.4,25/scale)))
   }
  }
  const dest=hintAt&&time-hintAt<2?'plate':expected()
  beacon.position.copy(landmarks[dest]);beacon.position.y+=.17
  beacon.material.opacity=busy()?.08:.48+.26*sin(time*3.8)
  snow.update(time,player.position,zoom)
 }
 function camera(){
  const w=innerWidth,h=innerHeight
  castle.outer.visible=w/h>1.1
  const end=phase===4
  const height=Math.max(24.9,22.95*h/w)
  const close=Math.max(4.86,5.17*h/w)
  const span=height+(close-height)*zoom
  world.fog.near=49.7-zoom*1.2
  world.fog.far=66-zoom*9.5
  const a=tilt*(1-zoom*.54),s=sin(yaw),c=cos(yaw)
  cam.top=span/2;cam.bottom=-cam.top
  cam.right=span*w/h/2;cam.left=-cam.right
  scale=h/span
  cam.updateProjectionMatrix()
  viewAt.set(0,2.11,-.35)
  if(end)viewAt.lerp(V(7.52,3.31,2),smooth(zoom/.9))
  eye.set(s*cos(a),sin(a),c*cos(a)).multiplyScalar(48)
  cam.position.copy(viewAt).add(eye)
  cam.lookAt(viewAt);cam.updateMatrixWorld()
  el.style.setProperty('--dusk',end?String(.47+zoom*.52):'0')
  keyLight.color.set(end?0xffdabd:0xffebd6)
 }
 function layout(){
  const intro=task?.name==='intro',done=phase===4&&!task
  const next=expected(),waiting=time-idle
  const tutorial=!busy()&&!done&&waiting>=15
  for(const [id,at] of Object.entries(landmarks)){
   const btn=buttons[id],v=at.clone().project(cam)
   const enabled=!task||intro
   btn.hidden=!enabled||(done&&id!=='door')||(id==='rightPad'&&phase!==2)
   const px=(v.x+1)*.5*innerWidth,py=(1-v.y)*.5*innerHeight
   if(px<0||py<0||px>innerWidth||py>innerHeight)btn.hidden=true
   const size=Math.max(48,scale*(id==='home'?2.2:id==='door'?1.9:1.56))
   btn.style.cssText='left:'+px+'px;top:'+py+'px;width:'+size+'px;height:'+size+'px;z-index:'+(next===id?2:1)
   btn.classList.toggle('suggest',tutorial&&id===next)
  }
  const line=done?hints.door:intro?'轻触跳过':busy()?'':time<until?notice:tutorial?clues[next]:hints[next]
  if(line!==caption.textContent)caption.textContent=line
  el.classList.toggle('closeup',phase===4)
  footer(done,tutorial&&waiting>=60)
  el.dataset.step=String(phase);el.dataset.task=task?.name||(drag?'drag':'ready')
  el.dataset.view=String(Math.round(yaw/slot));el.dataset.next=next
 }
 function resize(){
  const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2750000/(innerWidth*innerHeight)))
  renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false)
 }
 function render(now){
  if(!playing)return
  const dt=last?Math.min(.4,Math.max(0,(now-last)/1000)):0
  last=now;time+=dt
  if(chapter===1){
   animateTask();dog.closeUp(zoom>.31,phase);characters(dt);camera();layout()
  }else trip.render(time)
  buttons.hand.setAttribute('aria-pressed',String(handEnabled()))
  renderer.render(world,cam)
  frame=requestAnimationFrame(render)
 }
 function hit(x,y,margin=0){
  const actual=document.elementFromPoint(x,y)?.closest('button')
  if(!choice.hidden)return actual&&el.contains(actual)?actual:null
  // On small screens neighbouring touch targets can overlap. Choose the
  // closest centre, independent of DOM order.
  if(actual&&el.contains(actual)&&(chapter===1||!actual.classList.contains('hit')))return actual
  let best=null,d=Infinity
  for(const btn of el.querySelectorAll('button:not([hidden])')){
   const r=btn.getBoundingClientRect(),dist=Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)
   if(r.width&&dist<d&&dist<Math.max(r.width,r.height)/2+margin){d=dist;best=btn}
  }
  return best
 }
 function point(x,y,pinch){
  const target=hit(x,y,16)
  for(const b of el.querySelectorAll('button'))b.classList.toggle('aimed',b===target)
  if(pinch&&target)act(target.dataset.action)
  return !!target
 }
 el.onpointerdown=e=>{
  if(!choice.hidden||!e.isPrimary||e.button!==0||e.target.closest('.enc-top,.enc-link'))return
  if(!picker.hidden){menu(false);return}
  if(task?.name==='intro'){act('skip');return}
  if(task)return
  const id=hit(e.clientX,e.clientY)?.dataset.action
  drag={id,x:e.clientX,y:e.clientY,yaw,moved:false,pointer:e.pointerId}
  el.setPointerCapture(e.pointerId)
  if(chapter===2&&id?.startsWith('dial')){
   const r=buttons[id].getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2
   drag.dial={cx,cy,offset:0,angle:Math.atan2(cy-e.clientY,e.clientX-cx),
    swipe:Math.hypot(cy-e.clientY,e.clientX-cx)<r.width*.23,unit:Math.max(16,r.width*.22)}
  }
 }
 el.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.pointer||phase===4)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>7)drag.moved=true
  if(!drag.moved)return
  if(chapter>1){
   if(drag.dial){
    const d=drag.dial
    if(d.swipe)d.offset=-dx/d.unit
    else{
     const angle=Math.atan2(d.cy-e.clientY,e.clientX-d.cx),delta=angle-d.angle
     d.offset+=Math.atan2(sin(delta),cos(delta))/step
     d.angle=angle
    }
    trip.dialMove(drag.id,d.offset,time)
   }
   return
  }
  el.classList.add('dragging')
  if(drag.id==='handle'&&phase===1)return
  yaw=Math.min(slot,Math.max(-slot,drag.yaw-dx*slot/Math.min(230,innerWidth*.32)))
 }
 function drop(e,cancel=false){
  if(!drag||e.pointerId!==drag.pointer)return
  const saved=drag;drag=null;el.classList.remove('dragging')
  if(saved.dial&&saved.moved){
   trip.dialMove(saved.id,saved.dial.offset,time,true,cancel)
   return
  }
  if(cancel){yaw=saved.yaw;return}
  if(chapter>1){if(!saved.moved)act(saved.id);return}
  if(!saved.moved||saved.id==='handle'&&phase===1){act(saved.id);return}
  rotate(Math.round(yaw/slot)*slot)
 }
 el.onpointerup=e=>drop(e)
 el.onpointercancel=e=>drop(e,true)
 el.onlostpointercapture=e=>drop(e,true)
 el.onclick=e=>{
  const b=e.target.closest('button')
  if(b&&(!b.classList.contains('hit')||e.detail===0))act(b.dataset.action)
  else if(e.target===caption&&task?.name==='intro')act('skip')
 }
 function keydown(e){
  if(e.repeat||!playing)return
  const key=e.key
  if(key==='Escape'){if(!picker.hidden)menu(false);else leave();return}
  if(!choice.hidden)return
  if(chapter===2&&e.target.dataset?.action?.startsWith('dial')&&['ArrowLeft','ArrowRight'].includes(key)){
   e.preventDefault()
   trip.dialMove(e.target.dataset.action,key==='ArrowLeft'?1:-1,time,true)
   return
  }
  if(chapter!==1)return
  if(key==='ArrowLeft'||key==='ArrowRight'){
   e.preventDefault();act(key==='ArrowLeft'?'left':'right')
  }else if((key==='Enter'||key===' ')&&!e.target.closest('button')){
   e.preventDefault()
   if(task?.name==='intro')act('skip')
   else if(expected() in sides)say('按左右方向键，转动钟楼')
   else act(expected())
  }
 }
 function launch(id,resume=true){
  choice.hidden=true
  el.classList.remove('choosing','at-hearth')
  resize();start(resume,id)
  canvas.focus({preventScroll:true});render(performance.now())
 }
 return {
  open(fromHome=false){
   if(playing)return
   const preview=['localhost','127.0.0.1'].includes(location.hostname)&&Number(new URLSearchParams(location.search).get('encounter'))
   const saved=read('chapter')
   playing=true;document.body.append(el)
   addEventListener('resize',resize);document.addEventListener('keydown',keydown)
   if([1,2,3].includes(preview))return launch(preview)
   if(![1,2,3].includes(saved)||saved>unlocked)return launch(1)
   // Wait for a choice before starting a scene or writing to the save.
   resumeChapter=saved
   menu(false);drag=null
   el.classList.add('choosing')
   el.classList.toggle('at-hearth',fromHome&&!reduce)
   el.setAttribute('aria-label','归途 · 选择旅程')
   el.dataset.task='choice'
   delete el.dataset.chapter
   choice.hidden=false
   find('#enc-saved').textContent=chapters[saved]
   buttons.hand.setAttribute('aria-pressed',String(handEnabled()))
   buttons.continue.focus({preventScroll:true})
  },
  close(){
   playing=false;cancelAnimationFrame(frame)
   removeEventListener('resize',resize);document.removeEventListener('keydown',keydown)
   el.querySelectorAll('.aimed').forEach(b=>b.classList.remove('aimed'))
   el.remove()
  },point
 }
}
