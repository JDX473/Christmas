// 修改这里的三项即可定制情书
const letter=window.giftBook?.letter||{
 to:'我的宝贝，',
 body:`今年的圣诞树，我想亲手为你种一棵。没有松针，也不用浇水，每一颗亮起来的小星星，都是我想见你的一个瞬间。

我最喜欢的，还是和你一起走在回家的路上，聊着明天吃什么，走得很慢很慢。

圣诞快乐。明年的第一场雪，也想和你一起看。`,
 from:'爱你的我'
}
const dialog=$('dialog'),hint=$('#hint'),cameraBtn=$('#camera')
$('h2').textContent=letter.to;$('p').textContent=letter.body;$('address').textContent=letter.from
const menu=$('details'),offer=$('#offer'),music=$('#music')
const touchHint='轻触圣诞树，打开属于我们的宇宙'
let stage='waiting',hintTimeout,drag,asked=false
function tell(text='',ms=4300){
 clearTimeout(hintTimeout)
 hint.textContent=text
 hint.classList.toggle('show',!!text)
 if(ms)hintTimeout=setTimeout(()=>hint.classList.remove('show'),ms)
}
function setStage(next){
 treeHome.clear()
 document.body.dataset.stage=stage=next
 menu.hidden=next!=='explore'
 menu.open=false
 offer.hidden=next!=='invite'
}
function advanceStory(age){
 memories.tick(age)
 if(stage==='opening'&&age>=9.5){
  if(asked)setStage('explore')
  else{
   asked=true
   setStage('invite')
  }
 }else if(stage==='invite'&&age>21&&!offer.matches(':focus-within, :hover')){
  setStage('explore')
  tell(touchHint)
 }
}
function begin(now=performance.now()){
 memories.reset()
 if(active)stop()
 drag=null;rotation=0
 uniforms.spread.value=uniforms.heart.value=0
 changeWorld(false)
 opened=check=now;frames=0
 setStage('opening')
 canvas.tabIndex=0
 $('#invitation').inert=true
 tell()
 updateParticles()
}
$('#replay').onclick=()=>{
 if(active)stop()
 treeHome.reset()
 opened=null
 memories.reset()
 setStage('waiting')
 gift.reset()
 $('header').style.opacity=0
 canvas.tabIndex=-1
 $('#invitation').inert=false
 $('#start').focus({preventScroll:true})
 tell()
}
$('#decline').onclick=()=>{setStage('explore');tell(touchHint)}
$('#accept').onclick=()=>{setStage('explore');cameraBtn.click()}
document.addEventListener('pointerdown',e=>{
 if(!menu.contains(e.target))menu.open=false
})
document.addEventListener('keydown',e=>{
 if(stage==='encounter')return
 if(e.key==='Escape'&&menu.open)menu.open=false
 else if(e.key==='Escape'&&target&&!memories.busy())scatter(false)
 if(e.target===canvas&&(e.key==='Enter'||e.key===' ')&&stage==='explore'){
  e.preventDefault()
  scatter(!target)
 }
})
function scatter(on){
 if(openingLetter||memories.busy()||Number(on)===target)return
 changeWorld(on)
 memories.focus(-1)
 tell()
 if(!on&&active)tell(instructions)
}
function reveal(){
 if(openingLetter||memories.busy())return
 tell();menu.open=false;menu.hidden=true
 changeWorld(false);openingLetter=true
 setTimeout(()=>dialog.showModal(),2100)
}
dialog.onclose=()=>{openingLetter=false;menu.hidden=false}
$('dialog button').onclick=()=>dialog.close()
$('#love').onclick=reveal

canvas.onpointerdown=e=>{
 if(openingLetter||memories.busy()||!e.isPrimary||opened===null||stage==='opening')return
 if(stage==='invite')setStage('explore')
 tell()
 canvas.setPointerCapture(e.pointerId)
 drag={start:e.clientX,last:e.clientX,y:e.clientY,angle:rotation,moved:false,
  home:treeHome.aim(e.clientX,e.clientY),star:memories.hit(e.clientX,e.clientY)}
}
canvas.onpointermove=e=>{
 if(e.pointerType==='mouse'){
  memories.hover(e.clientX,e.clientY)
  if(!drag)treeHome.aim(e.clientX,e.clientY)
 }
 if(!drag||!e.isPrimary)return
 const dx=e.clientX-drag.start
 if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true
 if(drag.moved){
  treeHome.clear()
  if(target)solar.rotate((e.clientX-drag.last)*4/innerWidth)
  else rotation=drag.angle+dx*.012
  drag.last=e.clientX
 }
}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 if(drag&&!drag.moved&&uniforms.spread.value===target){
  if(drag.home)enterEncounter(true)
  else if(drag.star>=0)memories.open(drag.star)
  else if(!memories.sun(e.clientX,e.clientY))scatter(!target)
 }
 drag=null
 if(e.pointerType!=='mouse')treeHome.clear()
}
canvas.onpointercancel=()=>{drag=null;treeHome.clear()}
canvas.onpointerleave=()=>{memories.hover(-100,-100);treeHome.clear()}

// 音乐入口隐藏时不创建播放器，也不请求音频文件。
if(!music.hidden)setupMusic()
function setupMusic(){
 const soundtrack=new Audio()
 for(const file of [window.giftBook?.vocal,'2135.mp3'].filter(Boolean)){
  const source=document.createElement('source')
  source.src=file
  source.type='audio/mpeg'
  soundtrack.append(source)
 }
 soundtrack.loop=true
 soundtrack.volume=.46
 let musicChosen=false
 $('#start').addEventListener('click',()=>{if(!musicChosen)music.click()})
 music.onclick=async()=>{
  musicChosen=true
  if(!soundtrack.paused){soundtrack.pause();return}
  try{await soundtrack.play()}
  catch(err){
   if(err.name!=='AbortError')tell('音乐暂时无法播放，轻触音符重试')
  }
 }
 function musicState(){
  music.setAttribute('aria-pressed',String(!soundtrack.paused))
  const vocal=soundtrack.currentSrc.endsWith('/2135-vocal.mp3')
  music.title=(soundtrack.paused?'播放':'暂停')+'《那晚，21:35》'+(vocal?' · 绮萱 / DiffSinger AI 合成演唱':' · 纯音乐')
 }
 soundtrack.onloadedmetadata=soundtrack.onplay=soundtrack.onpause=musicState
 musicState()
}

const video=document.createElement('video')
video.muted=true;video.playsInline=true
let active=false,session=0,tracker
const instructions='张掌展开星空 · 比 V 左右转动 · 捏合拆信'
const planetHelp='食指移动猫爪 · 捏合选中行星 · 握拳返回'
const controls=new HandControls(),paw=$('#fingertip')
let hovered=null,lostTimer,mouseUntil=0,slowFrames=0
function highlight(control){
 if(hovered===control)return
 hovered?.classList.remove('paw-target')
 hovered=control
 hovered?.classList.add('paw-target')
}
function hidePaw(){
 clearTimeout(lostTimer);lostTimer=null
 paw.hidden=true
 paw.classList.remove('at-home')
 treeHome.clear()
 document.body.classList.remove('paw-active')
 highlight(null)
 if(stage==='encounter')encounter?.point(-200,-200,false)
 memories.focus(-1)
}
function manualInput(){
 if(!active)return
 mouseUntil=performance.now()+650
 if(!paw.hidden)hidePaw()
 controls.reset()
}
document.addEventListener('pointermove',manualInput)
document.addEventListener('pointerdown',manualInput)
function controlAt(x,y){
 const control=document.elementFromPoint(x,y)?.closest('button,summary')
 if(control?.matches(':enabled,summary')&&!control.closest('[inert]'))return control
 // 摄像头定位没有鼠标精细。在可见按钮边缘留一点容差，多个按钮只取最近的一个。
 const group=dialog.open?dialog:!$('#album').hidden?$('#album'):
  !$('#finale').hidden?$('#finale'):menu
 let near=null,best=Infinity
 const targets=group===menu&&!menu.open?'summary':'button:enabled,summary'
 for(const button of group.querySelectorAll(targets)){
  const r=button.getBoundingClientRect()
  if(!r.width||!r.height)continue
  const margin=button===hovered?20:12
  const dx=x-r.left-r.width/2,dy=y-r.top-r.height/2
  if(Math.abs(dx)>r.width/2+margin||Math.abs(dy)>r.height/2+margin)continue
  const dist=Math.hypot(dx,dy)
  if(dist<best){best=dist;near=button}
 }
 return near
}
function gesture(hand,now){
 if(!active||now<mouseUntil)return
 const mode=document.body.dataset.memory
 const album=mode==='album'
 const aspect=video.videoWidth&&video.videoHeight?video.videoWidth/video.videoHeight:4/3
 // 转场期间仍跟踪手型，避免持续握拳一次退回两层。
 const state=controls.sample(hand,now,aspect,album)
 if((stage!=='explore'&&stage!=='encounter')||mode==='flight'||mode==='return'||openingLetter&&!dialog.open){
  if(!paw.hidden)hidePaw()
  return
 }
 if(!state){
  if(!paw.hidden&&!lostTimer)lostTimer=setTimeout(hidePaw,275)
  return
 }
 clearTimeout(lostTimer);lostTimer=null
 const {pose,progress,fire,turn,rotation:delta}=state
 const edge=Math.min(32,Math.max(23,innerHeight*.033))
 const x=Math.max(edge,Math.min(innerWidth-edge,state.x*innerWidth))
 const y=Math.max(edge,Math.min(innerHeight-edge,state.y*innerHeight))
 // 原生对话框位于浏览器顶层，猫爪跟随当前可操作的页面。
 const layer=dialog.open?dialog:document.body
 if(paw.parentNode!==layer)layer.append(paw)
 paw.hidden=false
 document.body.classList.add('paw-active')
 paw.dataset.pose=pose
 paw.style.transform='translate3d('+x+'px,'+y+'px,0)'
 paw.style.setProperty('--hold',progress)
 const pointing=pose==='point'||pose==='pinch'
 if(stage==='encounter'){
  const aiming=encounter?.point(pointing?x:-200,pointing?y:-200,pose==='pinch'&&fire)
  paw.classList.toggle('aiming',!!aiming)
  return
 }
 const control=pointing?controlAt(x,y):null
 highlight(control)
 const planet=pointing&&!control?memories.hit(x,y,23):-1
 const home=pointing&&!control&&!menu.open&&treeHome.aim(x,y,true)
 if(!pointing||control||menu.open)treeHome.clear()
 paw.classList.toggle('at-home',home)
 memories.focus(planet)
 paw.classList.toggle('aiming',!!control||planet>=0||home)
 if(fire&&pose==='pinch'&&control){
  control.click()
  return
 }
 if(dialog.open){
  if(fire&&pose==='closed')dialog.close()
  return
 }
 if(menu.open){
  if(fire)menu.open=false
  return
 }
 if(album){
  if(turn)memories.turn(turn)
  if(fire&&pose==='closed')memories.close()
  return
 }
 if(memories.busy())return
 if(fire){
  if(pose==='pinch'){
   if(home)enterEncounter(true)
   else if(planet>=0)memories.open(planet)
   else if(!target)reveal()
   else memories.sun(x,y)
  }
  if(pose==='open')scatter(true)
  if(pose==='closed')scatter(false)
 }
 if(delta){
  if(target)solar.rotate(delta)
  else rotation+=delta
 }
}
function stop(message=target?'轻触行星探索，轻触星空返回':touchHint){
 hidePaw();controls.reset();mouseUntil=0
 active=false;session++
 slowFrames=0;setHandScale(1)
 video.srcObject?.getTracks().forEach(track=>track.stop())
 video.srcObject=null
 tracker?.close();tracker=null
 cameraBtn.setAttribute('aria-pressed','false')
 cameraBtn.textContent='手势体验';tell(stage==='encounter'&&arguments.length===0?'已关闭手势':message)
}
function failure(err){
 console.warn(err)
 stop(err.name==='NotAllowedError'?'未授权摄像头，仍可轻触或拖动体验':'手势暂不可用，仍可轻触或拖动体验')
}
cameraBtn.onclick=async()=>{
 menu.open=false
 if(active)return stop()
 if(!navigator.mediaDevices?.getUserMedia||location.protocol==='file:')
  return stop('手势需要 HTTPS 或 localhost，仍可触摸互动')
 const id=++session;active=true
 cameraBtn.setAttribute('aria-pressed','true')
 cameraBtn.textContent='关闭手势'
 tell('仅在本机识别手势，不上传画面',0)
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480,frameRate:{ideal:30,max:30}},audio:false})
  if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0].onended=()=>{if(id===session)stop()}
  await video.play()
  if(id!==session)return
  tell('正在加载手势识别…',0)
  tracker=startHandCamera(video,
   (hand,time)=>{
    if(id!==session)return
    // 连续多帧延迟过高才降低背景分辨率。猫爪和照片始终保持原始清晰度。
    slowFrames=performance.now()-time>110?slowFrames+1:0
    if(slowFrames===4)setHandScale(.78)
    if(slowFrames===9)setHandScale(.62)
    gesture(hand,time)
   },
   ()=>{if(id===session)tell(stage==='encounter'?'食指移动猫爪，捏合点选星钉和机关':target?planetHelp:instructions,6000)},
   err=>{if(id===session)failure(err)})
 }catch(err){if(id===session)failure(err)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()})
addEventListener('pagehide',()=>stop())
let encounter,entering=false
function leaveEncounter(){
 encounter?.close()
 treeHome.reset()
 hidePaw();tell()
 if(opened===null){asked=true;begin(performance.now()-15000)}
 setStage('explore')
 last=performance.now()
 canvas.focus({preventScroll:true})
 requestAnimationFrame(render)
}
async function enterEncounter(fromHome=false){
 if(entering||memories.busy()||openingLetter||stage==='encounter')return
 entering=true;drag=null
 hidePaw();menu.open=false;tell(fromHome?'':'正在准备归途…',0)
 setStage(fromHome?'approach':'encounter')
 const arrival=fromHome?treeHome.enter():null
 $('#invitation').inert=true
 try{
  const {createEncounter}=await import('./encounter/game.js?v=chapter-2')
  encounter??=await createEncounter({leave:leaveEncounter,toggleHand:()=>cameraBtn.click(),handEnabled:()=>active})
  if(arrival){await arrival;setStage('encounter')}
  tell()
  encounter.open(fromHome)
 }catch(err){
  if(arrival)await arrival
  console.error(err)
  leaveEncounter();tell('归途加载失败，请刷新后再试')
 }finally{entering=false}
}
$('#meet').onclick=()=>enterEncounter()
if(new URLSearchParams(location.search).has('encounter'))enterEncounter()
else requestAnimationFrame(render)
if(['localhost','127.0.0.1'].includes(location.hostname)&&location.search==='?hands'){
 import('./tests/hand-check.js')
}
