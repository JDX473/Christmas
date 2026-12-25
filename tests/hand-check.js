// 本地试手势的快捷入口。仅绘制当前帧的骨架，不保存摄像头数据。
begin(performance.now()-15000)
asked=true
setStage('explore')
const panel=document.createElement('section')
panel.style.cssText='position:fixed;z-index:12;top:8px;left:50%;translate:-50% 0;display:flex;align-items:center;gap:8px;border:1px solid #ffe5ac55;border-radius:20px;padding:6px 12px;color:#ffe5bd;font:13px/1.5 system-ui;background:#071129dc;white-space:nowrap;pointer-events:none'
const skeleton=document.createElement('canvas')
skeleton.width=128
skeleton.height=96
skeleton.style.cssText='position:static;width:64px;height:48px'
const ctx=skeleton.getContext('2d')
const caption=document.createElement('span')
const toggle=document.createElement('button')
toggle.style.cssText='pointer-events:auto;padding:5px 8px'
toggle.onclick=()=>cameraBtn.click()
panel.append(skeleton,caption,toggle)
document.body.append(panel)

const names={point:'食指',open:'张掌',closed:'握拳',pinch:'捏合',rotate:'比 V',idle:'手型不明确'}
const detect=window.gesture
let start=0,count=0,rate='…',seen=false
function update(){
 toggle.textContent=active?'关闭':'开启手势测试'
 skeleton.hidden=!active
 if(!active){
  caption.textContent='仅本机'
  start=count=0;rate='…'
 }else if(!tracker||tracker.mode==='loading')caption.textContent='准备中…'
 else caption.innerText=(seen?names[controls.pose]||'识别中':'未看到手')+'\n'+rate+' 帧/秒'
}
window.gesture=(hand,time)=>{
 detect(hand,time)
 seen=!!hand
 if(!start)start=time
 if(time-start>1000){
  rate=(count*1000/(time-start)).toFixed(1)
  start=time
  count=0
 }
 count++
 ctx.clearRect(0,0,128,96)
 if(hand){
  ctx.strokeStyle='#ffdf9e'
  ctx.lineWidth=2
  for(const path of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]]){
   ctx.beginPath()
   for(const i of path)ctx.lineTo((1-hand[i].x)*128,hand[i].y*96)
   ctx.stroke()
  }
  ctx.fillStyle='#ff8fa5'
  for(const i of [4,8]){
   ctx.beginPath()
   ctx.arc((1-hand[i].x)*128,hand[i].y*96,4,0,2*Math.PI)
   ctx.fill()
  }
 }
 update()
}
new MutationObserver(update).observe(cameraBtn,{attributes:true,attributeFilter:['aria-pressed']})
update()
