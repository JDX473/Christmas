// 同一个入口可以在独立线程和不支持 OffscreenCanvas 的浏览器里加载模型。
async function loadHandModel(){
 const {FilesetResolver,HandLandmarker}=await import('./vendor/vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks('./vendor')
 return HandLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:'./vendor/hand_landmarker.task'},
  runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.52,
  minHandPresenceConfidence:.48,minTrackingConfidence:.45
 })
}

if(typeof document==='undefined'){
 let detector
 self.onmessage=async({data:{frame,time}})=>{
  try{
   if(!frame){
    detector=await loadHandModel()
    self.postMessage({ready:true})
   }else{
    const start=performance.now()
    const result=detector.detectForVideo(frame,time)
    const cost=performance.now()-start
    self.postMessage({time,hand:result.landmarks[0],cost})
   }
  }catch(error){
   self.postMessage({error:String(error)})
  }finally{frame?.close()}
 }
}

// 只保留最新的摄像头帧。上一帧返回前不再提交，避免延迟逐帧累积。
function startHandCamera(video,onHand,onReady,onError){
 let worker,reader,model,timer,closed=false,loading=false
 const camera={mode:'loading',close(){
  closed=true
  clearTimeout(timer)
  worker?.terminate()
  reader?.cancel().catch(()=>{})
  model?.close()
 }}
 let lastVideoTime=-1
 function schedule(){
  if(closed)return
  if(video.readyState<2||lastVideoTime===video.currentTime){
   timer=setTimeout(schedule,10)
   return
  }
  lastVideoTime=video.currentTime
  const time=performance.now()
  if(worker){
   createImageBitmap(video).then(frame=>{
    if(closed||!worker)frame.close()
    else send(frame,time)
   }).catch(fallback)
  }else{
   try{
    onHand(model.detectForVideo(video,time).landmarks[0],time)
    if(!closed)timer=setTimeout(schedule,Math.max(0,33-(performance.now()-time)))
   }catch(error){onError(error)}
  }
 }
 function send(frame,time){
  try{worker.postMessage({frame,time},[frame])}
  catch(error){frame.close();fallback(error)}
 }
 async function nextFrame(){
  if(closed)return
  if(!reader)return schedule()
  try{
   const {value,done}=await reader.read()
   if(closed||!worker||done){value?.close();return}
   send(value,performance.now())
  }catch(error){fallback(error)}
 }
 async function fallback(error){
  if(closed||loading)return
  loading=true
  if(error)console.warn('手势识别切换至兼容模式',error)
  clearTimeout(timer)
  worker?.terminate();worker=null
  reader?.cancel().catch(()=>{});reader=null
  try{
   const loaded=await loadHandModel()
   if(closed){loaded.close();return}
   model=loaded
   camera.mode='main'
   onReady()
   schedule()
  }catch(err){if(!closed)onError(err)}
 }
 if(window.Worker&&window.OffscreenCanvas&&window.createImageBitmap){
  try{
   worker=new Worker('./hand-camera.js?v=2')
   worker.onerror=event=>{event.preventDefault();fallback(event.message)}
   worker.onmessage=({data})=>{
    if(closed||!worker)return
    if(data.error)return fallback(data.error)
    if(data.ready){
     clearTimeout(timer)
     camera.mode='worker'
     if(window.MediaStreamTrackProcessor){
      try{
       const track=video.srcObject.getVideoTracks()[0]
       reader=new MediaStreamTrackProcessor({track,maxBufferSize:1}).readable.getReader()
      }catch{/* 浏览器支持的轨道类型有限，改用视频元素。 */}
     }
     onReady()
    }else{
     camera.cost=data.cost
     onHand(data.hand,data.time)
    }
    nextFrame()
   }
   worker.postMessage({})
   timer=setTimeout(()=>fallback('模型初始化超时'),15000)
  }catch(error){fallback(error)}
 }else fallback()
 return camera
}
