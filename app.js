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
 memories.aim(null)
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
 drag={start:e.clientX,last:e.clientX,y:e.clientY,angle:rotation,moved:false,star:memories.hit(e.clientX,e.clientY)}
}
canvas.onpointermove=e=>{
 if(e.pointerType==='mouse')memories.hover(e.clientX,e.clientY)
 if(!drag||!e.isPrimary)return
 const dx=e.clientX-drag.start
 if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true
 if(drag.moved){
  if(target)solar.rotate((e.clientX-drag.last)*4/innerWidth)
  else rotation=drag.angle+dx*.012
  drag.last=e.clientX
 }
}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 if(drag&&!drag.moved&&uniforms.spread.value===target){
  if(drag.star>=0)memories.open(drag.star)
  else if(!memories.sun(e.clientX,e.clientY))scatter(!target)
 }
 drag=null
}
canvas.onpointercancel=()=>drag=null
canvas.onpointerleave=()=>memories.hover(-100,-100)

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
let active=false,session=0,tracker,priorX,pose='',since=0,latched=false,lastSeen=0
const instructions='试着向星星张开手掌'
let swipeStart=null,swipeUntil=0
function gesture(hand,now){
 if(memories.busy()&&document.body.dataset.memory!=='album'){swipeStart=null;return}
 if(!hand){
  memories.aim(null)
  priorX=null;swipeStart=null
  if(now-lastSeen>200){pose='';latched=false}
  return
 }
 lastSeen=now
 const dist=(a,b)=>Math.hypot(hand[a].x-hand[b].x,hand[a].y-hand[b].y)
 const palm=dist(0,9)
 const extended=[8,12,16,20].filter(i=>dist(0,i)>dist(0,i-2)+palm*.24).length
 const next=dist(4,8)<palm*.32&&extended>=1?'pinch':extended===4?'open':extended===0?'closed':'rotate'
 const aimed=memories.aim(hand,next)
 if(next!==pose){pose=next;since=now;latched=false;priorX=null}
 // A deliberate horizontal swipe changes one photo. Reset before accepting another.
 if(memories.busy()&&next==='open'){
  if(now<swipeUntil)return
  const x=hand[9].x
  if(!swipeStart||now-swipeStart.time>670)swipeStart={x,time:now}
  if(Math.abs(x-swipeStart.x)>.22){
   memories.turn(Math.sign(x-swipeStart.x))
   swipeStart=null;swipeUntil=now+700
  }
  return
 }
 swipeStart=null
 if(now-since<300||openingLetter)return
 if(memories.busy()){
  if(next==='closed'&&!latched){latched=true;memories.close()}
  return
 }
 if(!latched){
  if(next==='pinch'){
   if(aimed>=0)memories.open(aimed)
   else if(!target)reveal()
  }
  if(next==='open')scatter(true)
  if(next==='closed')scatter(false)
  latched=true
 }
 if(next==='rotate'&&priorX!=null&&aimed<0){
  const delta=(priorX-hand[9].x)*6
  if(target)solar.rotate(delta)
  else rotation+=delta
 }
 priorX=hand[9].x
}
function stop(message=target?'轻触行星探索，轻触星空返回':touchHint){
 memories.aim(null)
 active=false;session++
 video.srcObject?.getTracks().forEach(track=>track.stop())
 video.srcObject=null
 tracker?.close();tracker=null
 cameraBtn.setAttribute('aria-pressed','false')
 cameraBtn.textContent='手势体验';tell(message)
 pose='';priorX=null;latched=false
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
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false})
  if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0].onended=()=>{if(id===session)stop()}
  await video.play()
  if(id!==session)return
  tell('正在加载手势识别…',0)
  const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks('./vendor')
  const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vendor/hand_landmarker.task'},runningMode:'VIDEO',numHands:1})
  if(id!==session){model.close();return}
  tracker=model;tell(target?'指向行星后轻捏，握拳返回圣诞树':instructions,6000)
  let frame=-1
  function sample(){
   if(id!==session)return
   try{
    if(video.readyState>=2&&video.currentTime!==frame){
     frame=video.currentTime
     const t=performance.now()
     gesture(tracker.detectForVideo(video,t).landmarks[0],t)
    }
    setTimeout(sample,70)
   }catch(err){failure(err)}
  }
  sample()
 }catch(err){if(id===session)failure(err)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)stop()})
addEventListener('pagehide',()=>stop())
requestAnimationFrame(render)
