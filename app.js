// 修改这里的三项即可定制情书
const letter={
 to:'我的宝贝，',
 body:`今年的圣诞树，我想亲手为你种一棵。没有松针，也不用浇水，每一颗亮起来的小星星，都是我想见你的一个瞬间。

我最喜欢的，还是和你一起走在回家的路上，聊着明天吃什么，走得很慢很慢。

圣诞快乐。明年的第一场雪，也想和你一起看。`,
 from:'爱你的我'
}
const dialog=$('dialog'),hint=$('#hint'),cameraBtn=$('#camera')
$('h2').textContent=letter.to;$('p').textContent=letter.body;$('address').textContent=letter.from
function skip(){opened=Math.min(opened,performance.now()-6500)}
function scatter(on){
 if(openingLetter)return
 skip();target=Number(on)
 $('#scatter span').textContent=on?'聚成圣树':'散成星海'
}
let timer
function reveal(){
 if(openingLetter)return
 scatter(false);openingLetter=true
 timer=setTimeout(()=>dialog.showModal(),2100)
}
dialog.onclose=()=>{openingLetter=false}
$('dialog button').onclick=()=>dialog.close()
$('#love').onclick=reveal
$('#scatter').onclick=()=>scatter(!target)
$('#replay').onclick=()=>{
 clearTimeout(timer);openingLetter=false;scatter(false);rotation=0
 uniforms.spread.value=uniforms.heart.value=0
 opened=performance.now()
}
let drag
canvas.onpointerdown=e=>{
 if(openingLetter||!e.isPrimary)return
 canvas.setPointerCapture(e.pointerId)
 drag={start:e.clientX,y:e.clientY,angle:rotation,moved:false}
}
canvas.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const dx=e.clientX-drag.start
 if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true
 if(drag.moved){skip();rotation=drag.angle+dx*.012}
}
canvas.onpointerup=e=>{
 if(!e.isPrimary)return
 if(drag&&!drag.moved)scatter(!target)
 drag=null
}
canvas.onpointercancel=()=>drag=null

// Quiet, synthesized music-box accompaniment.
let audio,loop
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
$('#music').onclick=()=>{
 if(audio){clearInterval(loop);audio.close();audio=null}
 else{audio=new AudioContext();musicBox();loop=setInterval(musicBox,16640)}
 $('#music').setAttribute('aria-pressed',String(!!audio))
}

const video=document.createElement('video')
video.muted=true;video.playsInline=true
let active=false,session=0,tracker,priorX,pose='',since=0,latched=false,lastSeen=0
const instructions='张掌散开 · 握拳聚拢 · 捏指读信 · 半握左右转动'
function gesture(hand,now){
 if(!hand){
  priorX=null
  if(now-lastSeen>200){pose='';latched=false}
  return
 }
 lastSeen=now
 const dist=(a,b)=>Math.hypot(hand[a].x-hand[b].x,hand[a].y-hand[b].y)
 const palm=dist(0,9)
 const extended=[8,12,16,20].filter(i=>dist(0,i)>dist(0,i-2)+palm*.24).length
 const next=dist(4,8)<palm*.32&&extended>=1?'pinch':extended===4?'open':extended===0?'closed':'rotate'
 if(next!==pose){pose=next;since=now;latched=false;priorX=null}
 if(now-since<300||openingLetter)return
 if(!latched){
  if(next==='pinch')reveal()
  if(next==='open')scatter(true)
  if(next==='closed')scatter(false)
  latched=true
 }
 if(!target&&next==='rotate'&&priorX!=null)rotation+=(priorX-hand[9].x)*6
 priorX=hand[9].x
}
function stop(message='轻触变幻 · 拖动旋转'){
 active=false;session++
 video.srcObject?.getTracks().forEach(track=>track.stop())
 video.srcObject=null
 tracker?.close();tracker=null
 cameraBtn.setAttribute('aria-pressed','false')
 $('#camera span').textContent='开启手势';hint.textContent=message
 pose='';priorX=null;latched=false
}
function failure(err){
 console.warn(err)
 stop(err.name==='NotAllowedError'?'未授权摄像头，仍可轻触或拖动体验':'手势暂不可用，请用按钮或触屏体验')
}
cameraBtn.onclick=async()=>{
 if(active)return stop()
 if(!navigator.mediaDevices?.getUserMedia||location.protocol==='file:')
  return stop('手势需要 HTTPS 或 localhost，仍可触摸互动')
 const id=++session;active=true
 cameraBtn.setAttribute('aria-pressed','true')
 $('#camera span').textContent='关闭手势'
 hint.textContent='仅在本机识别手势，不上传画面'
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:640,height:480},audio:false})
  if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0].onended=()=>{if(id===session)stop()}
  await video.play()
  if(id!==session)return
  hint.textContent='正在加载手势识别…'
  const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks('./vendor')
  const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'./vendor/hand_landmarker.task'},runningMode:'VIDEO',numHands:1})
  if(id!==session){model.close();return}
  tracker=model;hint.textContent=instructions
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
