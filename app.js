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
const touchHint='轻触星河，或左右拖动圣诞树'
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
function begin(){
 memories.reset()
 if(active)stop()
 drag=null;target=rotation=0
 uniforms.spread.value=uniforms.heart.value=0
 opened=check=performance.now();frames=0
 setStage('opening')
 $('#invitation').inert=true
 tell()
 updateParticles()
}
$('#start').onclick=()=>{
 begin()
 if(!musicChosen&&!audio&&window.AudioContext)music.click()
}
$('#replay').onclick=begin
$('#decline').onclick=()=>{setStage('explore');tell(touchHint)}
$('#accept').onclick=()=>{setStage('explore');cameraBtn.click()}
document.addEventListener('pointerdown',e=>{
 if(!menu.contains(e.target))menu.open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open)menu.open=false
})
function scatter(on){
 if(openingLetter||memories.busy())return
 target=Number(on)
 if(active)tell(on?'轻轻握拳，让星星回到树上':'拇指和食指轻捏，看看星光里藏着什么')
}
function reveal(){
 if(openingLetter||memories.busy())return
 tell();menu.open=false;menu.hidden=true
 target=0;openingLetter=true
 setTimeout(()=>dialog.showModal(),2100)
}
dialog.onclose=()=>{openingLetter=false;menu.hidden=false}
$('dialog button').onclick=()=>dialog.close()
$('#love').onclick=reveal

canvas.onpointerdown=e=>{
 if(openingLetter||memories.busy()||!e.isPrimary||stage==='waiting'||stage==='opening')return
 if(stage==='invite')setStage('explore')
 tell()
 canvas.setPointerCapture(e.pointerId)
 drag={start:e.clientX,y:e.clientY,angle:rotation,moved:false,star:memories.hit(e.clientX,e.clientY)}
}
canvas.onpointermove=e=>{
 if(e.pointerType==='mouse')memories.hover(e.clientX,e.clientY)
 if(!drag||!e.isPrimary)return
 const dx=e.clientX-drag.start
 if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true
 if(drag.moved){rotation=drag.angle+dx*.012}
}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 if(drag&&!drag.moved){
  if(drag.star>=0)memories.open(drag.star)
  else scatter(!target)
 }
 drag=null
}
canvas.onpointercancel=()=>drag=null

// Quiet, synthesized music-box accompaniment.
let audio,loop,musicChosen=false
function musicBox(){
 const notes=[7,12,12,14,12,11,9,null,9,14,14,16,14,12,11,null,7,16,16,17,16,14,12,9,7,7,9,14,11,12,null,null]
 notes.forEach((n,i)=>{
  if(n===null)return
  const t=audio.currentTime+i*.52
  for(const harmonic of [1,2,3]){
   const o=audio.createOscillator(),g=audio.createGain()
   o.frequency.value=261.63*2**(n/12)*harmonic
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.065/harmonic**2,t+.016)
   g.gain.exponentialRampToValueAtTime(.00001,t+2)
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+2)
  }
 })
}
music.onclick=()=>{
 musicChosen=true
 if(audio){clearInterval(loop);audio.close();audio=null}
 else{audio=new AudioContext();musicBox();loop=setInterval(musicBox,16640)}
 $('#music').setAttribute('aria-pressed',String(!!audio))
}

const video=document.createElement('video')
video.muted=true;video.playsInline=true
let active=false,session=0,tracker,priorX,pose='',since=0,latched=false,lastSeen=0
const instructions='试着向星星张开手掌'
function gesture(hand,now){
 if(memories.busy())return
 if(!hand){
  memories.aim(null)
  priorX=null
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
 if(now-since<300||openingLetter)return
 if(!latched){
  if(next==='pinch'){
   if(aimed>=0)memories.open(aimed)
   else reveal()
  }
  if(next==='open')scatter(true)
  if(next==='closed')scatter(false)
  latched=true
 }
 if(!target&&next==='rotate'&&priorX!=null&&aimed<0)rotation+=(priorX-hand[9].x)*6
 priorX=hand[9].x
}
function stop(message=touchHint){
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
  tracker=model;tell(instructions,6000)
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
