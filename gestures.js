// 控制器使用镜像后的屏幕方向。向左挥动和触屏左滑都是下一张。
class AlbumSwipe {
 constructor(){
  this.path=[]
  this.cooldown=0
  this.rest=null
 }
 sample(x,y,time,palm){
  // 翻页后需等手停稳，避免收手时翻回原页。
  if(this.cooldown){
   if(!this.rest||Math.hypot(x-this.rest.x,y-this.rest.y)>.045)this.rest={x,y,time}
   if(time<this.cooldown||time-this.rest.time<145)return 0
   this.cooldown=0
   this.rest=null
  }
  const path=this.path
  path.push({x,y,time})
  while(time-path[0].time>540)path.shift()
  const threshold=Math.max(.112,Math.min(.175,palm*.68))
  for(let i=0;i<path.length-1;i++){
   const from=path[i],dx=x-from.x,age=time-from.time
   // 在低帧率下，连续两帧的大幅位移也可以是一次挥手。
   const sparse=i===path.length-2
   if(sparse&&(age<150||age>430||Math.abs(dx)<threshold*1.42))continue
   if(age<75||Math.abs(dx)<threshold||Math.abs(dx)>.58)continue
   if(Math.abs(dx)<Math.abs(y-from.y)*1.55)continue
   let distance=0,vertical=0
   for(let j=i+1;j<path.length;j++){
    distance+=Math.abs(path[j].x-path[j-1].x)
    vertical=Math.max(vertical,Math.abs(path[j].y-from.y))
   }
   if(distance>Math.abs(dx)*1.45||vertical>Math.abs(dx)*.72)continue
   this.cooldown=time+480
   path.length=0
   return -Math.sign(dx)
  }
  return 0
 }
}

class HandControls {
 constructor(){this.reset()}
 reset(){
  this.pose=this.candidate=this.held=''
  this.last=this.pointer=this.aim=null
  this.missing=false
  this.fingers=[]
  this.swipe=new AlbumSwipe()
 }
 classify(hand,aspect){
  const distance=(a,b)=>Math.hypot(hand[a].x-hand[b].x,(hand[a].y-hand[b].y)/aspect)
  const palm=Math.max(distance(0,9),distance(5,17)*.85)
  if(palm<.035)return null
  // 伸直和弯曲使用不同阈值，指尖在临界位置抖动时保持上次结果。
  this.fingers=[8,12,16,20].map((id,i)=>{
   const reach=(distance(0,id)-distance(0,id-2))/palm
   return reach>(this.fingers[i] ? .12 : .22)
  })
  const [index,middle,ring,pinky]=this.fingers
  const count=this.fingers.filter(Boolean).length
  const gap=distance(4,8)/palm
  const reach=distance(0,8)/palm
  // 握拳时拇指和食指也会靠近，须排除两指都收进掌心的情况。
  const pinch=gap<(this.pose==='pinch' ? .49 : .345)&&
   (count>0||reach>1.06&&distance(0,4)/palm>.92)
  const fist=count===0&&reach<1.14&&distance(0,4)/palm<1.48
  let pose='idle'
  if(pinch)pose='pinch'
  else if(count>=3)pose='open'
  else if(fist)pose='closed'
  else if(index&&middle&&!ring&&!pinky)pose='rotate'
  else if(index)pose='point'
  return {pose,gap,palm}
 }
 sample(hand,now,aspect,album){
  // 两帧之间渲染较慢不等于手已离开画面。
  const gapMs=this.last==null?0:now-this.last
  if(gapMs>2000||(this.missing&&gapMs>230))this.reset()
  const result=hand&&this.classify(hand,aspect)
  if(!result){
   this.missing=true
   this.swipe.path.length=0
   this.priorX=null
   return null
  }
  const {pose:raw,gap,palm}=result
  const dt=this.last==null?0:gapMs
  if(this.missing)this.since+=dt
  this.last=now
  this.missing=false
  const prev=this.pose
  if(raw!==this.candidate){
   this.candidate=raw
   this.pending=now
   this.samples=0
  }
  this.samples++
  // 捏合立即锁定，其他切换先排除单帧误判。保持期间不重复触发。
  if(raw!==prev&&(!prev||raw==='pinch'||now-this.pending>=45)){
   this.pose=raw
   this.since=this.pending
   this.priorX=null
  }
  const pose=this.pose,age=now-this.since
  if(raw===pose&&pose!==this.held&&age>=110)this.held=''
  const hold=pose==='pinch'?165:300
  const fire=raw===pose&&this.samples>=2&&age>=hold&&pose!==this.held&&
   ['open','closed','pinch'].includes(pose)
  if(fire)this.held=pose

  const palmX=1-(hand[5].x+hand[9].x+hand[17].x)/3
  const palmY=(hand[5].y+hand[9].y+hand[17].y)/3
  // 只需在取景框中间移动就能指到屏幕四角。
  const map=v=>Math.min(.99,Math.max(.01,(v-.5)*1.36+.5))
  const tip=pose==='point'||pose==='pinch'
  const x=map(tip?1-hand[8].x:palmX),y=map(tip?hand[8].y:palmY)
  const hasAim=this.aim&&now-this.aim.time<Math.max(345,dt*1.6)
  if(!this.pointer)this.pointer={x,y}
  else if(pose==='pinch'&&prev!=='pinch'){
   if(hasAim)this.pointer={x:this.aim.x,y:this.aim.y}
   else if(prev!=='point')this.pointer={x,y}
  }else if(pose!=='pinch'&&pose===raw&&!(tip&&gap<.56&&hasAim)){
   const p=this.pointer
   const d=Math.hypot(p.x-x,p.y-y)
   // 快速移动时追上指尖，停住时压低微小抖动。只在这一层做平滑。
   const tau=15+95/(1+(d/.026)**2)
   const alpha=1-Math.exp(-dt/tau)
   if(d>.0045){p.x+=(x-p.x)*alpha;p.y+=(y-p.y)*alpha}
  }
  if(pose==='point'&&raw===pose&&gap>=.56)this.aim={...this.pointer,time:now}
  if(!tip&&age>120)this.aim=null

  let turn=0,rotation=0
  if(album&&raw==='open')turn=this.swipe.sample(palmX,palmY/aspect,now,palm)
  else if(!album||pose!=='open'||raw==='pinch')this.swipe.path.length=0
  if(pose==='rotate'&&raw===pose){
   if(age>=180&&this.priorX!=null)rotation=(palmX-this.priorX)*6
   this.priorX=palmX
  }
  return {...this.pointer,pose,fire,turn,rotation,progress:Math.min(1,age/hold)}
 }
}
